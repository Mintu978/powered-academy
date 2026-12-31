import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { createInitialDatabase } from '../shared/seedData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DB_PATH = path.join(__dirname, 'data', 'db.json');

let cachedDb = null;

function ensureDbDir() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
}

export function loadDb() {
  if (cachedDb) return cachedDb;
  ensureDbDir();
  if (!fs.existsSync(DB_PATH)) {
    const seed = createInitialDatabase();
    // Hash demo passwords securely on initial seed
    seed.users = seed.users.map((u) => {
      const { demoPassword, ...rest } = u;
      return {
        ...rest,
        passwordHash: bcrypt.hashSync(demoPassword || 'password123', 10),
      };
    });
    cachedDb = seed;
    saveDb(cachedDb);
    return cachedDb;
  }
  const raw = fs.readFileSync(DB_PATH, 'utf-8');
  cachedDb = JSON.parse(raw);
  return cachedDb;
}

export function saveDb(db = cachedDb) {
  ensureDbDir();
  const tmpPath = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DB_PATH);
  cachedDb = db;
}

export function addActivity(db, type, message, actor = 'System') {
  db.activityLogs.unshift({
    id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    type,
    message,
    actor,
    createdAt: new Date().toISOString(),
  });
  if (db.activityLogs.length > 100) {
    db.activityLogs = db.activityLogs.slice(0, 100);
  }
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, demoPassword, ...safe } = user;
  return safe;
}
