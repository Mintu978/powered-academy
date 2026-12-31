import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import { loadDb, saveDb, addActivity, sanitizeUser } from './store.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const DIST_DIR = path.join(__dirname, '..', 'dist');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const app = express();
const PORT = Number(process.env.PORT || 4000);
const JWT_SECRET = process.env.JWT_SECRET || 'ai-powered-academy-dev-secret-change-me';
const APP_URL = process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173';
const ADMIN_EMAILS = new Set(
  (process.env.ADMIN_EMAILS || 'admin@aipowered.academy,randomuse978@gmail.com')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);

function isAdminEmail(email) {
  return Boolean(email && ADMIN_EMAILS.has(String(email).trim().toLowerCase()));
}

// Capture raw body for Chapa webhook HMAC signature verification
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(
  express.json({
    limit: '5mb',
    verify: (req, _res, buf) => {
      req.rawBody = buf?.toString('utf-8') || '';
    },
  })
);
app.use('/uploads', express.static(UPLOADS_DIR));

// Multer setup for manual payment receipt uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase().replace(/[^.a-z0-9]/g, '') || '.png';
    cb(null, `receipt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${ext}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'application/pdf'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only PNG, JPG, WEBP images or PDF receipts are allowed.'));
  },
});

function isRealChapaKey(key) {
  return Boolean(key && key.startsWith('CHASECK') && !key.includes('your-secret-key') && !key.includes('configured-via'));
}

function isRealGeminiKey(key) {
  return Boolean(key && key.length > 20 && !key.includes('your-gemini-api-key'));
}

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
}

function getAuthUser(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET);
    const db = loadDb();
    const user = db.users.find((u) => u.id === payload.sub) || null;
    if (user && isAdminEmail(user.email) && user.role !== 'admin') {
      user.role = 'admin';
      saveDb(db);
    }
    return user;
  } catch {
    return null;
  }
}

function requireAuth(req, res, next) {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Authentication required.' });
  if (user.status === 'suspended') {
    return res.status(403).json({ error: 'Your account has been suspended. Please contact support.' });
  }
  req.user = user;
  next();
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  next();
}

function countCourseLessons(course) {
  return (course.sections || []).reduce((acc, s) => acc + (s.lessons || []).length, 0);
}

function computePricing(course, currency, couponCode, db) {
  const base = currency === 'ETB' ? Number(course.priceETB || 0) : Number(course.priceUSD || 0);
  const courseDiscount = course.discountPercent > 0 ? base * (course.discountPercent / 100) : 0;
  let afterCourse = Math.max(0, base - courseDiscount);
  let couponDiscount = 0;
  let appliedCoupon = null;

  if (couponCode) {
    const normalized = String(couponCode).trim().toUpperCase();
    const cpn = db.coupons.find((c) => c.code.toUpperCase() === normalized && c.active);
    if (cpn) {
      const notExpired = !cpn.expiresAt || new Date(cpn.expiresAt).getTime() >= Date.now() - 86400000;
      const underLimit = cpn.usedCount < cpn.maxUses;
      if (notExpired && underLimit) {
        appliedCoupon = cpn;
        if (cpn.type === 'percent') {
          couponDiscount = afterCourse * (cpn.value / 100);
        } else {
          // Fixed coupon stored in ETB — convert if USD
          const fixedVal = currency === 'USD' ? cpn.value / (db.payment.exchangeRateETBPerUSD || 120) : cpn.value;
          couponDiscount = Math.min(afterCourse, fixedVal);
        }
      }
    }
  }

  const final = Math.max(0, afterCourse - couponDiscount);
  const round = (n) => (currency === 'ETB' ? Math.round(n) : Number(n.toFixed(2)));

  return {
    originalAmount: round(base),
    discountAmount: round(courseDiscount + couponDiscount),
    finalAmount: round(final),
    appliedCoupon,
  };
}

function ensureEnrollment(db, userId, courseId) {
  let enrollment = db.enrollments.find((e) => e.userId === userId && e.courseId === courseId);
  if (!enrollment) {
    enrollment = {
      id: `enr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId,
      courseId,
      completedLessonIds: [],
      enrolledAt: new Date().toISOString(),
    };
    db.enrollments.push(enrollment);
    const course = db.courses.find((c) => c.id === courseId);
    if (course) course.enrolledCount = (course.enrolledCount || 0) + 1;
  }
  return enrollment;
}

// =========================================================================
// Health & Public Bootstrap
// =========================================================================
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    chapaLiveConfigured: isRealChapaKey(process.env.CHAPA_SECRET_KEY),
    geminiConfigured: isRealGeminiKey(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/bootstrap', (req, res) => {
  const db = loadDb();
  const user = getAuthUser(req);
  const isAdmin = user?.role === 'admin';

  // Hide unpublished courses from non-admins
  const courses = isAdmin ? db.courses : db.courses.filter((c) => c.isPublished);
  const publicPayment = {
    defaultCurrency: db.payment.defaultCurrency,
    exchangeRateETBPerUSD: db.payment.exchangeRateETBPerUSD,
    chapaMode: db.payment.chapaMode,
    chapaPublicKey: db.payment.chapaPublicKey,
    autoApproveVerifiedChapa: db.payment.autoApproveVerifiedChapa,
    manualInstructions: db.payment.manualInstructions,
    chapaGatewayConfigured: isRealChapaKey(process.env.CHAPA_SECRET_KEY),
    geminiConfigured: isRealGeminiKey(process.env.GEMINI_API_KEY),
  };

  res.json({
    courses,
    reviews: db.reviews,
    cms: db.cms,
    payment: isAdmin ? { ...db.payment, ...publicPayment } : publicPayment,
    user: sanitizeUser(user),
    enrollments: user ? (isAdmin ? db.enrollments : db.enrollments.filter((e) => e.userId === user.id)) : [],
    purchaseRequests: user
      ? isAdmin
        ? db.purchaseRequests
        : db.purchaseRequests.filter((pr) => pr.userId === user.id)
      : [],
    ...(isAdmin
      ? {
          users: db.users.map(sanitizeUser),
          coupons: db.coupons,
          activityLogs: db.activityLogs,
        }
      : {}),
  });
});

// =========================================================================
// Auth Routes
// =========================================================================
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, phone } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email, and password are required.' });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }
  const db = loadDb();
  const normalizedEmail = String(email).trim().toLowerCase();
  if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
    return res.status(409).json({ error: 'An account with this email already exists.' });
  }
  const newUser = {
    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: String(name).trim(),
    email: normalizedEmail,
    phone: phone ? String(phone).trim() : '',
    role: isAdminEmail(normalizedEmail) ? 'admin' : 'student',
    status: 'active',
    avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(String(name).trim())}&background=E6842A&color=fff&size=200`,
    passwordHash: bcrypt.hashSync(String(password), 10),
    createdAt: new Date().toISOString(),
  };
  db.users.push(newUser);
  addActivity(
    db,
    'user',
    `New ${newUser.role} registered: ${newUser.name}`,
    newUser.name
  );
  saveDb(db);
  const token = signToken(newUser);
  res.status(201).json({ token, user: sanitizeUser(newUser) });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  const db = loadDb();
  const user = db.users.find((u) => u.email.toLowerCase() === String(email).trim().toLowerCase());
  if (!user || !bcrypt.compareSync(String(password), user.passwordHash || '')) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  if (user.status === 'suspended') {
    return res.status(403).json({ error: 'Your account is suspended. Contact academy admin.' });
  }
  if (isAdminEmail(user.email) && user.role !== 'admin') {
    user.role = 'admin';
    saveDb(db);
  }
  const token = signToken(user);
  res.json({ token, user: sanitizeUser(user) });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

// =========================================================================
// Public Courses & Reviews
// =========================================================================
app.get('/api/courses', (req, res) => {
  const db = loadDb();
  const user = getAuthUser(req);
  const list = user?.role === 'admin' ? db.courses : db.courses.filter((c) => c.isPublished);
  res.json({ courses: list });
});

app.get('/api/courses/:idOrSlug', (req, res) => {
  const db = loadDb();
  const user = getAuthUser(req);
  const target = req.params.idOrSlug;
  const course = db.courses.find((c) => c.id === target || c.slug === target);
  if (!course || (!course.isPublished && user?.role !== 'admin')) {
    return res.status(404).json({ error: 'Course not found.' });
  }
  res.json({ course, reviews: db.reviews.filter((r) => r.courseId === course.id) });
});

app.post('/api/reviews', requireAuth, (req, res) => {
  const { courseId, rating, comment } = req.body || {};
  if (!courseId || !rating || !comment) {
    return res.status(400).json({ error: 'Course, rating, and comment are required.' });
  }
  const db = loadDb();
  const course = db.courses.find((c) => c.id === courseId);
  if (!course) return res.status(404).json({ error: 'Course not found.' });

  const review = {
    id: `rev-${Date.now()}`,
    courseId,
    userId: req.user.id,
    userName: req.user.name,
    rating: Math.min(5, Math.max(1, Number(rating))),
    comment: String(comment).trim(),
    createdAt: new Date().toISOString(),
  };
  db.reviews.unshift(review);
  const courseReviews = db.reviews.filter((r) => r.courseId === courseId);
  course.reviewsCount = courseReviews.length;
  course.rating = Number((courseReviews.reduce((a, b) => a + b.rating, 0) / courseReviews.length).toFixed(1));
  saveDb(db);
  res.status(201).json({ review, course });
});

// =========================================================================
// Enrollments & Progress
// =========================================================================
app.post('/api/enrollments/free', requireAuth, (req, res) => {
  const { courseId } = req.body || {};
  const db = loadDb();
  const course = db.courses.find((c) => c.id === courseId);
  if (!course) return res.status(404).json({ error: 'Course not found.' });
  if (course.priceETB > 0 && course.priceUSD > 0) {
    return res.status(400).json({ error: 'This course requires payment checkout.' });
  }
  const enrollment = ensureEnrollment(db, req.user.id, courseId);
  addActivity(db, 'enrollment', `${req.user.name} enrolled in free course "${course.title}"`, req.user.name);
  saveDb(db);
  res.json({ enrollment });
});

app.post('/api/enrollments/progress', requireAuth, (req, res) => {
  const { courseId, lessonId, completed } = req.body || {};
  const db = loadDb();
  const enrollment = db.enrollments.find((e) => e.userId === req.user.id && e.courseId === courseId);
  if (!enrollment) return res.status(403).json({ error: 'You are not enrolled in this course.' });
  const course = db.courses.find((c) => c.id === courseId);
  if (!course) return res.status(404).json({ error: 'Course not found.' });

  const set = new Set(enrollment.completedLessonIds || []);
  if (completed) set.add(lessonId);
  else set.delete(lessonId);
  enrollment.completedLessonIds = Array.from(set);

  const totalLessons = countCourseLessons(course);
  if (totalLessons > 0 && enrollment.completedLessonIds.length >= totalLessons) {
    if (!enrollment.completedAt) enrollment.completedAt = new Date().toISOString();
    if (!enrollment.certificateId) {
      enrollment.certificateId = `CERT-APA-${new Date().getFullYear()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    }
  }
  saveDb(db);
  res.json({ enrollment });
});

// =========================================================================
// Coupons
// =========================================================================
app.post('/api/coupons/validate', (req, res) => {
  const { code, courseId, currency = 'ETB' } = req.body || {};
  const db = loadDb();
  const course = db.courses.find((c) => c.id === courseId);
  if (!course) return res.status(404).json({ error: 'Course not found.' });
  const cpn = db.coupons.find((c) => c.code.toUpperCase() === String(code || '').trim().toUpperCase());
  if (!cpn || !cpn.active) return res.status(404).json({ error: 'Invalid or inactive promo code.' });
  if (cpn.expiresAt && new Date(cpn.expiresAt).getTime() < Date.now() - 86400000) {
    return res.status(400).json({ error: 'This promo code has expired.' });
  }
  if (cpn.usedCount >= cpn.maxUses) {
    return res.status(400).json({ error: 'This promo code has reached its usage limit.' });
  }
  const pricing = computePricing(course, currency, cpn.code, db);
  res.json({ coupon: cpn, pricing });
});

// =========================================================================
// Chapa Payment Integration (Initiate, Verify, Webhook)
// =========================================================================
app.post('/api/payments/chapa/initiate', requireAuth, async (req, res) => {
  try {
    const { courseId, currency = 'ETB', couponCode, phone } = req.body || {};
    const db = loadDb();
    const course = db.courses.find((c) => c.id === courseId);
    if (!course) return res.status(404).json({ error: 'Course not found.' });

    const existingApproved = db.enrollments.find((e) => e.userId === req.user.id && e.courseId === courseId);
    if (existingApproved) return res.status(409).json({ error: 'You are already enrolled in this course.' });

    const pricing = computePricing(course, currency, couponCode, db);
    const txRef = `APA-CHAPA-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    const requestRecord = {
      id: `pr-${Date.now()}`,
      userId: req.user.id,
      userName: req.user.name,
      userEmail: req.user.email,
      courseId: course.id,
      courseTitle: course.title,
      originalAmount: pricing.originalAmount,
      discountAmount: pricing.discountAmount,
      finalAmount: pricing.finalAmount,
      currency,
      couponCode: pricing.appliedCoupon?.code || undefined,
      paymentMethod: 'chapa',
      txRef,
      chapaVerified: false,
      proofNote: `Chapa ${db.payment.chapaMode} checkout initiated`,
      status: 'Pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (pricing.appliedCoupon) {
      pricing.appliedCoupon.usedCount += 1;
    }

    const secretKey = process.env.CHAPA_SECRET_KEY;
    let mode = 'stub';
    let checkoutUrl = null;

    if (isRealChapaKey(secretKey)) {
      const [firstName, ...lastParts] = req.user.name.split(' ');
      const payload = {
        amount: String(pricing.finalAmount),
        currency,
        email: req.user.email,
        first_name: firstName || 'Student',
        last_name: lastParts.join(' ') || 'Learner',
        phone_number: phone || req.user.phone || '0911000000',
        tx_ref: txRef,
        callback_url: process.env.CHAPA_CALLBACK_URL || `${APP_URL}/api/payments/chapa/webhook`,
        return_url: `${process.env.CHAPA_RETURN_URL || `${APP_URL}/dashboard?payment=verify`}&tx_ref=${txRef}`,
        customization: {
          title: (db.cms.siteName || 'AI Powered Academy').slice(0, 16),
          description: course.title.slice(0, 100),
        },
      };

      const chapaRes = await fetch('https://api.chapa.co/v1/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });
      const data = await chapaRes.json();
      if (!chapaRes.ok || data.status !== 'success') {
        return res.status(502).json({ error: data.message || 'Chapa initialization failed.', details: data });
      }
      mode = 'live';
      checkoutUrl = data.data.checkout_url;
      requestRecord.chapaCheckoutUrl = checkoutUrl;
    }

    db.purchaseRequests.unshift(requestRecord);
    addActivity(
      db,
      'purchase',
      `${req.user.name} initiated Chapa checkout (${txRef}) for "${course.title}" (${pricing.finalAmount} ${currency})`,
      req.user.name
    );
    saveDb(db);

    res.status(201).json({
      mode,
      txRef,
      checkoutUrl,
      purchaseRequest: requestRecord,
    });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to initiate Chapa payment.' });
  }
});

app.post('/api/payments/chapa/verify/:txRef', requireAuth, async (req, res) => {
  try {
    const db = loadDb();
    const pr = db.purchaseRequests.find((r) => r.txRef === req.params.txRef);
    if (!pr) return res.status(404).json({ error: 'Transaction reference not found.' });
    if (pr.userId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to verify this transaction.' });
    }

    const secretKey = process.env.CHAPA_SECRET_KEY;
    let verified = false;
    let verificationNote = '';

    if (isRealChapaKey(secretKey)) {
      const verifyRes = await fetch(`https://api.chapa.co/v1/transaction/verify/${encodeURIComponent(pr.txRef)}`, {
        headers: { Authorization: `Bearer ${secretKey}` },
      });
      const data = await verifyRes.json();
      verified = verifyRes.ok && data.status === 'success' && data.data?.status === 'success';
      verificationNote = verified
        ? `Verified by Chapa API (${data.data?.reference || pr.txRef})`
        : `Chapa status: ${data.data?.status || data.message || 'unverified'}`;
    } else {
      // Sandbox stub confirmation
      verified = true;
      verificationNote = `Verified via Chapa ${db.payment.chapaMode} stub (${req.body?.channel || 'Telebirr/Card'})`;
    }

    pr.chapaVerified = verified;
    pr.proofNote = verificationNote;
    pr.updatedAt = new Date().toISOString();

    let enrollment = null;
    if (verified && db.payment.autoApproveVerifiedChapa && pr.status === 'Pending') {
      pr.status = 'Approved';
      pr.adminNote = 'Auto-approved after Chapa payment verification.';
      enrollment = ensureEnrollment(db, pr.userId, pr.courseId);
      addActivity(db, 'approval', `Auto-approved Chapa payment ${pr.txRef} for ${pr.userName}`, 'Chapa Gateway');
    } else if (verified) {
      addActivity(db, 'purchase', `Chapa payment ${pr.txRef} verified for ${pr.userName} (awaiting admin approval)`, req.user.name);
    }

    saveDb(db);
    res.json({ verified, purchaseRequest: pr, enrollment });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Chapa verification error.' });
  }
});

// Public Chapa webhook callback handler (with HMAC-SHA256 signature verification)
app.post('/api/payments/chapa/webhook', (req, res) => {
  const webhookSecret = process.env.CHAPA_WEBHOOK_SECRET;
  const sig = req.headers['chapa-signature'] || req.headers['x-chapa-signature'];

  if (webhookSecret && !webhookSecret.includes('your-webhook-secret')) {
    const expected = crypto.createHmac('sha256', webhookSecret).update(req.rawBody || '').digest('hex');
    if (sig !== expected) {
      return res.status(401).json({ error: 'Invalid webhook signature.' });
    }
  }

  const { tx_ref, status, reference } = req.body || {};
  if (!tx_ref) return res.status(400).json({ error: 'Missing tx_ref' });

  const db = loadDb();
  const pr = db.purchaseRequests.find((r) => r.txRef === tx_ref);
  if (!pr) return res.status(404).json({ error: 'Unknown tx_ref' });

  if (status === 'success') {
    pr.chapaVerified = true;
    pr.proofNote = `Webhook confirmed (${reference || tx_ref})`;
    pr.updatedAt = new Date().toISOString();
    if (db.payment.autoApproveVerifiedChapa && pr.status === 'Pending') {
      pr.status = 'Approved';
      pr.adminNote = 'Auto-approved via Chapa webhook.';
      ensureEnrollment(db, pr.userId, pr.courseId);
    }
    addActivity(db, 'approval', `Chapa webhook verified ${tx_ref}`, 'Chapa Webhook');
    saveDb(db);
  }

  res.json({ received: true });
});

// =========================================================================
// Manual / Receipt-Upload Payment Fallback
// =========================================================================
app.post('/api/payments/manual', requireAuth, upload.single('receipt'), (req, res) => {
  const { courseId, currency = 'ETB', couponCode, paymentMethod = 'manual_telebirr', txRef, senderName, proofNote } =
    req.body || {};
  if (!courseId || !txRef) {
    return res.status(400).json({ error: 'Course and transaction reference are required.' });
  }
  const db = loadDb();
  const course = db.courses.find((c) => c.id === courseId);
  if (!course) return res.status(404).json({ error: 'Course not found.' });

  const pricing = computePricing(course, currency, couponCode, db);
  if (pricing.appliedCoupon) pricing.appliedCoupon.usedCount += 1;

  const receiptUrl = req.file ? `/uploads/${req.file.filename}` : undefined;
  const pr = {
    id: `pr-${Date.now()}`,
    userId: req.user.id,
    userName: req.user.name,
    userEmail: req.user.email,
    courseId: course.id,
    courseTitle: course.title,
    originalAmount: pricing.originalAmount,
    discountAmount: pricing.discountAmount,
    finalAmount: pricing.finalAmount,
    currency,
    couponCode: pricing.appliedCoupon?.code || undefined,
    paymentMethod,
    txRef: String(txRef).trim(),
    receiptUrl,
    senderName: senderName ? String(senderName).trim() : req.user.name,
    proofNote: proofNote ? String(proofNote).trim() : 'Manual transfer receipt submitted',
    status: 'Pending',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  db.purchaseRequests.unshift(pr);
  addActivity(
    db,
    'purchase',
    `${req.user.name} submitted manual ${paymentMethod === 'manual_telebirr' ? 'Telebirr' : 'Bank'} receipt (${pr.txRef}) for "${course.title}"`,
    req.user.name
  );
  saveDb(db);
  res.status(201).json({ purchaseRequest: pr });
});

// =========================================================================
// AI-Powered Study Assistant (Gemini + Contextual Fallback)
// =========================================================================
function buildLocalStudyReply(prompt, courseTitle, lessonTitle, lessonNotes) {
  const q = prompt.toLowerCase();
  const cleanNotes = lessonNotes || 'This lesson builds practical full-stack AI engineering intuition step by step.';

  if (q.includes('quiz') || q.includes('test me') || q.includes('question')) {
    return [
      `### Quick Practice Quiz — *${lessonTitle}*`,
      '',
      `1. **Concept Check:** In the context of **${lessonTitle}**, what core problem does this approach solve?`,
      `   - *Hint:* Review how ${cleanNotes.slice(0, 120)}${cleanNotes.length > 120 ? '...' : ''}`,
      `2. **Architecture:** How does this lesson connect to the rest of **${courseTitle}**?`,
      `3. **Hands-On:** If you had to ship this feature for real users in Ethiopia (or globally), what edge case or error state would you handle first?`,
      '',
      `Reply with your answers (1–3) and I'll help you review them!`,
      '',
      `> *Tip: Add \`GEMINI_API_KEY\` to your server \`.env\` file to unlock live Gemini 2.5 Flash tutoring.*`,
    ].join('\n');
  }

  if (q.includes('summary') || q.includes('summarize') || q.includes('tl;dr')) {
    return [
      `### Lesson Summary: *${lessonTitle}*`,
      '',
      `- **Course Track:** ${courseTitle}`,
      `- **Core Focus:** ${cleanNotes}`,
      `- **Recommended Next Step:** Pause at key implementation checkpoints, replicate the structure in your own editor, and download any attached PDF/class notes before clicking **Mark as Complete**.`,
    ].join('\n');
  }

  if (q.includes('takeaway') || q.includes('key point')) {
    return [
      `### Key Takeaways`,
      '',
      `1. **Understand the "Why" First:** ${cleanNotes}`,
      `2. **Clean Separation of Concerns:** Keep API/AI logic modular so you can swap providers or models without rewriting UI components.`,
      `3. **Build, Test, Document:** Verify every feature with real inputs and review the lesson resources in the player panel.`,
    ].join('\n');
  }

  if (q.includes('beginner') || q.includes('simple') || q.includes('eli5')) {
    return [
      `### Explained Simply — *${lessonTitle}*`,
      '',
      `Think of **${lessonTitle}** like building a well-organized workshop:`,
      `- First, you define clearly what goes in and what comes out.`,
      `- Next, each piece (UI, backend route, database, or AI model) handles one focused job.`,
      `- From the lesson notes: *${cleanNotes}*`,
      '',
      `Want me to create a quick 3-question quiz to lock this in?`,
    ].join('\n');
  }

  return [
    `### Study Note on *${lessonTitle}*`,
    '',
    `Great question! Based on this lesson in **${courseTitle}**:`,
    '',
    `> ${cleanNotes}`,
    '',
    `Here's how to approach **"${prompt}"**:`,
    `- Break the idea into inputs → processing → outputs.`,
    `- Trace how the code/architecture in the video connects to the downloadable PDF or class notes attached to this module.`,
    `- Test one small change locally so you see how the behavior responds.`,
    '',
    `Ask for a **summary**, **key takeaways**, a **3-question quiz**, or a **beginner explanation** anytime!`,
  ].join('\n');
}

app.post('/api/ai/study-assistant', async (req, res) => {
  const { message, courseTitle = '', lessonTitle = '', lessonNotes = '', history = [] } = req.body || {};
  if (!message) return res.status(400).json({ error: 'Message is required.' });

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

  if (isRealGeminiKey(apiKey)) {
    try {
      const systemText = [
        `You are the AI Study Assistant inside AI Powered Academy, an e-learning platform.`,
        `Help the student master the current lesson concisely, clearly, and encouragingly.`,
        `Use crisp markdown bullets, short code snippets when helpful, and practical advice.`,
        `Current Course: ${courseTitle}`,
        `Current Lesson: ${lessonTitle}`,
        `Lesson Notes / Description: ${lessonNotes || 'N/A'}`,
      ].join('\n');

      const contents = [
        ...history.slice(-8).map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: String(m.content || '') }],
        })),
        { role: 'user', parts: [{ text: String(message) }] },
      ];

      const gRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemText }] },
            contents,
            generationConfig: { temperature: 0.6, maxOutputTokens: 900 },
          }),
        }
      );

      const data = await gRes.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (gRes.ok && text) {
        return res.json({ reply: text, provider: 'gemini', model });
      }
    } catch (err) {
      console.error('Gemini API error, falling back to local study coach:', err.message);
    }
  }

  return res.json({
    reply: buildLocalStudyReply(String(message), courseTitle, lessonTitle, lessonNotes),
    provider: 'local',
    model: 'local-study-coach',
  });
});

// =========================================================================
// Admin Routes (Protected)
// =========================================================================
app.post('/api/admin/purchase-requests/:id/approve', requireAuth, requireAdmin, (req, res) => {
  const db = loadDb();
  const pr = db.purchaseRequests.find((r) => r.id === req.params.id);
  if (!pr) return res.status(404).json({ error: 'Purchase request not found.' });
  pr.status = 'Approved';
  pr.adminNote = req.body?.note || pr.adminNote || 'Approved by admin.';
  pr.updatedAt = new Date().toISOString();
  const enrollment = ensureEnrollment(db, pr.userId, pr.courseId);
  addActivity(db, 'approval', `Approved ${pr.txRef} — unlocked "${pr.courseTitle}" for ${pr.userName}`, req.user.name);
  saveDb(db);
  res.json({ purchaseRequest: pr, enrollment });
});

app.post('/api/admin/purchase-requests/:id/reject', requireAuth, requireAdmin, (req, res) => {
  const db = loadDb();
  const pr = db.purchaseRequests.find((r) => r.id === req.params.id);
  if (!pr) return res.status(404).json({ error: 'Purchase request not found.' });
  pr.status = 'Rejected';
  pr.adminNote = req.body?.note || 'Payment could not be verified.';
  pr.updatedAt = new Date().toISOString();
  addActivity(db, 'rejection', `Rejected ${pr.txRef} for ${pr.userName}: ${pr.adminNote}`, req.user.name);
  saveDb(db);
  res.json({ purchaseRequest: pr });
});

// Courses CRUD
app.post('/api/admin/courses', requireAuth, requireAdmin, (req, res) => {
  const db = loadDb();
  const data = req.body || {};
  const id = data.id || `course-${Date.now()}`;
  const course = {
    ...data,
    id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    rating: data.rating ?? 5.0,
    reviewsCount: data.reviewsCount ?? 0,
    enrolledCount: data.enrolledCount ?? 0,
  };
  db.courses.unshift(course);
  addActivity(db, 'course', `Created course "${course.title}"`, req.user.name);
  saveDb(db);
  res.status(201).json({ course });
});

app.put('/api/admin/courses/:id', requireAuth, requireAdmin, (req, res) => {
  const db = loadDb();
  const idx = db.courses.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Course not found.' });
  db.courses[idx] = { ...db.courses[idx], ...req.body, id: req.params.id, updatedAt: new Date().toISOString() };
  addActivity(db, 'course', `Updated course "${db.courses[idx].title}"`, req.user.name);
  saveDb(db);
  res.json({ course: db.courses[idx] });
});

app.post('/api/admin/courses/:id/duplicate', requireAuth, requireAdmin, (req, res) => {
  const db = loadDb();
  const src = db.courses.find((c) => c.id === req.params.id);
  if (!src) return res.status(404).json({ error: 'Course not found.' });
  const copy = structuredClone(src);
  copy.id = `course-${Date.now()}`;
  copy.slug = `${src.slug}-copy-${Date.now().toString().slice(-4)}`;
  copy.title = `${src.title} (Copy)`;
  copy.isPublished = false;
  copy.isFeatured = false;
  copy.enrolledCount = 0;
  copy.createdAt = new Date().toISOString();
  copy.updatedAt = new Date().toISOString();
  db.courses.unshift(copy);
  addActivity(db, 'course', `Duplicated course "${src.title}"`, req.user.name);
  saveDb(db);
  res.status(201).json({ course: copy });
});

app.delete('/api/admin/courses/:id', requireAuth, requireAdmin, (req, res) => {
  const db = loadDb();
  const idx = db.courses.findIndex((c) => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Course not found.' });
  const [removed] = db.courses.splice(idx, 1);
  addActivity(db, 'course', `Deleted course "${removed.title}"`, req.user.name);
  saveDb(db);
  res.json({ deleted: true });
});

// Users management
app.put('/api/admin/users/:id', requireAuth, requireAdmin, (req, res) => {
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  if (req.body.role && ['student', 'admin'].includes(req.body.role)) user.role = req.body.role;
  if (req.body.status && ['active', 'suspended'].includes(req.body.status)) user.status = req.body.status;
  addActivity(db, 'user', `Updated user ${user.name} (${user.role}, ${user.status})`, req.user.name);
  saveDb(db);
  res.json({ user: sanitizeUser(user) });
});

app.post('/api/admin/users/:id/enroll', requireAuth, requireAdmin, (req, res) => {
  const { courseId } = req.body || {};
  const db = loadDb();
  const user = db.users.find((u) => u.id === req.params.id);
  const course = db.courses.find((c) => c.id === courseId);
  if (!user || !course) return res.status(404).json({ error: 'User or course not found.' });
  const enrollment = ensureEnrollment(db, user.id, course.id);
  addActivity(db, 'enrollment', `Manually enrolled ${user.name} in "${course.title}"`, req.user.name);
  saveDb(db);
  res.json({ enrollment });
});

app.delete('/api/admin/users/:id/enroll/:courseId', requireAuth, requireAdmin, (req, res) => {
  const db = loadDb();
  const before = db.enrollments.length;
  db.enrollments = db.enrollments.filter((e) => !(e.userId === req.params.id && e.courseId === req.params.courseId));
  if (db.enrollments.length < before) {
    const user = db.users.find((u) => u.id === req.params.id);
    const course = db.courses.find((c) => c.id === req.params.courseId);
    addActivity(db, 'enrollment', `Unenrolled ${user?.name || req.params.id} from "${course?.title || req.params.courseId}"`, req.user.name);
    saveDb(db);
  }
  res.json({ removed: before !== db.enrollments.length });
});

// CMS, Coupons & Payment Settings
app.put('/api/admin/cms', requireAuth, requireAdmin, (req, res) => {
  const db = loadDb();
  db.cms = { ...db.cms, ...req.body };
  addActivity(db, 'settings', 'Updated site CMS & content settings', req.user.name);
  saveDb(db);
  res.json({ cms: db.cms });
});

app.put('/api/admin/payment-settings', requireAuth, requireAdmin, (req, res) => {
  const db = loadDb();
  db.payment = { ...db.payment, ...req.body };
  addActivity(db, 'settings', `Updated payment settings (Chapa mode: ${db.payment.chapaMode})`, req.user.name);
  saveDb(db);
  res.json({ payment: db.payment });
});

app.post('/api/admin/coupons', requireAuth, requireAdmin, (req, res) => {
  const db = loadDb();
  const cpn = {
    id: `cpn-${Date.now()}`,
    code: String(req.body.code || '').trim().toUpperCase(),
    type: req.body.type === 'fixed' ? 'fixed' : 'percent',
    value: Number(req.body.value || 10),
    maxUses: Number(req.body.maxUses || 100),
    usedCount: 0,
    expiresAt: req.body.expiresAt || undefined,
    active: req.body.active !== false,
  };
  if (!cpn.code) return res.status(400).json({ error: 'Coupon code is required.' });
  if (db.coupons.some((c) => c.code === cpn.code)) return res.status(409).json({ error: 'Coupon code already exists.' });
  db.coupons.unshift(cpn);
  addActivity(db, 'settings', `Created promo code ${cpn.code}`, req.user.name);
  saveDb(db);
  res.status(201).json({ coupon: cpn });
});

app.put('/api/admin/coupons/:id', requireAuth, requireAdmin, (req, res) => {
  const db = loadDb();
  const cpn = db.coupons.find((c) => c.id === req.params.id);
  if (!cpn) return res.status(404).json({ error: 'Coupon not found.' });
  Object.assign(cpn, req.body);
  saveDb(db);
  res.json({ coupon: cpn });
});

app.delete('/api/admin/coupons/:id', requireAuth, requireAdmin, (req, res) => {
  const db = loadDb();
  db.coupons = db.coupons.filter((c) => c.id !== req.params.id);
  saveDb(db);
  res.json({ deleted: true });
});

// Serve built frontend in production
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

// Initialize DB & start
loadDb();
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 AI Powered Academy API running at ${APP_URL} (port ${PORT})`);
  console.log(`   Chapa Gateway: ${isRealChapaKey(process.env.CHAPA_SECRET_KEY) ? 'LIVE/REAL KEY' : 'TEST STUB MODE'}`);
  console.log(`   Gemini AI:     ${isRealGeminiKey(process.env.GEMINI_API_KEY) ? 'LIVE GEMINI API' : 'LOCAL STUDY COACH FALLBACK'}`);
});
