export type UserRole = 'student' | 'admin';
export type UserStatus = 'active' | 'suspended';
export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type Currency = 'ETB' | 'USD';
export type PurchaseStatus = 'Pending' | 'Approved' | 'Rejected';
export type PaymentMethod = 'chapa' | 'manual_telebirr' | 'manual_bank';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  phone?: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface LessonResource {
  id: string;
  title: string;
  url: string;
  type: 'pdf' | 'notes' | 'github' | 'link' | 'image';
  size?: string;
}

export interface Lesson {
  id: string;
  title: string;
  youtubeUrl: string;
  duration: string; // e.g. "28:15"
  notes: string;
  isFreePreview: boolean;
  resources: LessonResource[];
}

export interface Section {
  id: string;
  title: string;
  description?: string;
  lessons: Lesson[];
}

export interface Instructor {
  name: string;
  title: string;
  bio: string;
  avatarUrl: string;
  studentsCount?: number;
  coursesCount?: number;
}

export interface CourseReview {
  id: string;
  courseId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  level: CourseLevel;
  thumbnailUrl: string;
  priceETB: number;
  priceUSD: number;
  discountPercent: number;
  instructor: Instructor;
  outcomes: string[];
  prerequisites: string[];
  sections: Section[];
  rating: number;
  reviewsCount: number;
  enrolledCount: number;
  isPublished: boolean;
  isFeatured: boolean;
  tags?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  completedLessonIds: string[];
  enrolledAt: string;
  completedAt?: string;
  certificateId?: string;
}

export interface PurchaseRequest {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  courseId: string;
  courseTitle: string;
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
  currency: Currency;
  couponCode?: string;
  paymentMethod: PaymentMethod;
  txRef: string;
  chapaCheckoutUrl?: string;
  chapaVerified?: boolean;
  receiptUrl?: string;
  senderName?: string;
  proofNote?: string;
  status: PurchaseStatus;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  maxUses: number;
  usedCount: number;
  expiresAt?: string;
  active: boolean;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  company: string;
  content: string;
  rating: number;
  avatarInitials: string;
}

export interface Announcement {
  enabled: boolean;
  message: string;
  linkLabel?: string;
  linkUrl?: string;
  variant: 'indigo' | 'emerald' | 'amber';
}

export interface CMSSettings {
  siteName: string;
  siteTagline: string;
  logoText: string;
  logoUrl?: string;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  socialLinks: {
    youtube: string;
    telegram: string;
    github: string;
    linkedin: string;
    twitter: string;
  };
  featuredCourseIds: string[];
  announcement: Announcement;
  testimonials: Testimonial[];
}

export interface PaymentSettings {
  defaultCurrency: Currency;
  exchangeRateETBPerUSD: number;
  chapaMode: 'test' | 'live';
  chapaPublicKey: string;
  chapaSecretKeyPlaceholder: string;
  chapaWebhookSecretPlaceholder: string;
  autoApproveVerifiedChapa: boolean;
  manualInstructions: {
    telebirrNumber: string;
    telebirrName: string;
    cbeAccount: string;
    cbeName: string;
    awashAccount: string;
    awashName: string;
    instructionsNote: string;
  };
}

export interface ActivityLog {
  id: string;
  type: 'purchase' | 'approval' | 'rejection' | 'enrollment' | 'course' | 'user' | 'settings';
  message: string;
  actor: string;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  provider?: 'gemini' | 'local';
  timestamp: string;
}

export interface AppDatabase {
  users: (User & { passwordHash?: string; demoPassword?: string })[];
  courses: Course[];
  enrollments: Enrollment[];
  purchaseRequests: PurchaseRequest[];
  reviews: CourseReview[];
  coupons: Coupon[];
  cms: CMSSettings;
  payment: PaymentSettings;
  activityLogs: ActivityLog[];
}
