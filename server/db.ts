import crypto from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type {
  DashboardSummary,
  ModelMetricsSummary,
  RecommendedCropName,
  SoilInput,
  SoilTestRecord,
} from '../src/types/crop.ts';

const DB_PATH = resolve(process.cwd(), 'server', 'data', 'smart-crop.db');
mkdirSync(dirname(DB_PATH), { recursive: true });

const db = new DatabaseSync(DB_PATH);

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'Agronomist',
    salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS soil_tests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL DEFAULT 'admin',
    date TEXT NOT NULL,
    nitrogen REAL NOT NULL,
    phosphorus REAL NOT NULL,
    potassium REAL NOT NULL,
    temperature REAL NOT NULL,
    humidity REAL NOT NULL,
    ph REAL NOT NULL,
    rainfall REAL NOT NULL,
    recommended_crop TEXT NOT NULL,
    reason TEXT NOT NULL,
    confidence REAL DEFAULT 95,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// Add missing columns safely if upgrading an existing SQLite file
function ensureColumn(table: string, col: string, definition: string): void {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
  if (!cols.some((c) => c.name === col)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${definition}`);
  }
}

ensureColumn('soil_tests', 'username', "TEXT NOT NULL DEFAULT 'admin'");
ensureColumn('soil_tests', 'confidence', 'REAL DEFAULT 95');

ensureColumn('users', 'email', 'TEXT');
ensureColumn('users', 'auth_provider', "TEXT NOT NULL DEFAULT 'local'");
ensureColumn('users', 'avatar_url', 'TEXT');
ensureColumn('users', 'google_sub', 'TEXT');

ensureColumn('sessions', 'email', 'TEXT');
ensureColumn('sessions', 'avatar_url', 'TEXT');
ensureColumn('sessions', 'auth_provider', "TEXT NOT NULL DEFAULT 'local'");

export function hashPassword(password: string, existingSalt?: string): {
  salt: string;
  hash: string;
} {
  const salt = existingSalt ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

// Seed default demo user with salted scrypt hash if users table is empty
function ensureDefaultDemoUser(): void {
  const row = db.prepare('SELECT COUNT(*) as cnt FROM users').get() as { cnt: number };
  if (row.cnt > 0) return;
  const { salt, hash } = hashPassword('admin123');
  db.prepare(
    `INSERT INTO users (username, full_name, role, salt, password_hash)
     VALUES (?, ?, ?, ?, ?)`
  ).run('admin', 'Demo Agronomist', 'Agronomy Specialist', salt, hash);
}

ensureDefaultDemoUser();

export interface DbUser {
  id: number;
  username: string;
  full_name: string;
  role: string;
  salt: string;
  password_hash: string;
  email: string | null;
  auth_provider: string;
  avatar_url: string | null;
}

export function findUserByUsername(username: string): DbUser | undefined {
  return db
    .prepare(
      `SELECT id, username, full_name, role, salt, password_hash, email, auth_provider, avatar_url
       FROM users WHERE LOWER(username) = LOWER(?)`
    )
    .get(username.trim()) as DbUser | undefined;
}

export function upsertGoogleUser(params: {
  email: string;
  fullName: string;
  avatarUrl?: string;
  googleSub: string;
}): {
  isNewUser: boolean;
  user: {
    username: string;
    fullName: string;
    role: string;
    email: string;
    avatarUrl?: string;
    authProvider: 'google';
  };
} {
  const cleanEmail = params.email.trim().toLowerCase();
  const cleanName = params.fullName.trim() || cleanEmail.split('@')[0];

  const existing = db
    .prepare(
      `SELECT id, username, full_name, role, email, avatar_url
       FROM users
       WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?)`
    )
    .get(cleanEmail, cleanEmail) as
    | { id: number; username: string; full_name: string; role: string }
    | undefined;

  if (existing) {
    db.prepare(
      `UPDATE users
       SET full_name = ?, email = ?, avatar_url = ?, google_sub = ?, auth_provider = 'google'
       WHERE id = ?`
    ).run(cleanName, cleanEmail, params.avatarUrl ?? null, params.googleSub, existing.id);

    return {
      isNewUser: false,
      user: {
        username: existing.username,
        fullName: cleanName,
        role: existing.role,
        email: cleanEmail,
        avatarUrl: params.avatarUrl,
        authProvider: 'google',
      },
    };
  }

  const { salt, hash } = hashPassword(crypto.randomBytes(24).toString('hex'));
  const role = 'Google Agronomist';
  db.prepare(
    `INSERT INTO users (username, full_name, role, salt, password_hash, email, auth_provider, avatar_url, google_sub)
     VALUES (?, ?, ?, ?, ?, ?, 'google', ?, ?)`
  ).run(
    cleanEmail,
    cleanName,
    role,
    salt,
    hash,
    cleanEmail,
    params.avatarUrl ?? null,
    params.googleSub
  );

  return {
    isNewUser: true,
    user: {
      username: cleanEmail,
      fullName: cleanName,
      role,
      email: cleanEmail,
      avatarUrl: params.avatarUrl,
      authProvider: 'google',
    },
  };
}

export function createUserAccount(
  username: string,
  fullName: string,
  password: string,
  role = 'Farmer / Agronomist'
): { ok: true; user: { username: string; fullName: string; role: string } } | { ok: false; error: string } {
  const cleanUsername = username.trim().toLowerCase();
  if (!/^[a-z0-9_.-]{3,30}$/.test(cleanUsername)) {
    return {
      ok: false,
      error: 'Username must be 3–30 characters (letters, numbers, _, ., -).',
    };
  }
  if (password.length < 6) {
    return { ok: false, error: 'Password must be at least 6 characters.' };
  }
  const existing = findUserByUsername(cleanUsername);
  if (existing) {
    return { ok: false, error: 'Username is already registered.' };
  }

  const { salt, hash } = hashPassword(password);
  const cleanName = fullName.trim() || cleanUsername;
  db.prepare(
    `INSERT INTO users (username, full_name, role, salt, password_hash)
     VALUES (?, ?, ?, ?, ?)`
  ).run(cleanUsername, cleanName, role, salt, hash);

  return { ok: true, user: { username: cleanUsername, fullName: cleanName, role } };
}

export interface DbSession {
  token: string;
  username: string;
  fullName: string;
  role: string;
  email?: string;
  avatarUrl?: string;
  authProvider: 'local' | 'google';
  createdAt: string;
}

export function createSession(user: {
  username: string;
  fullName: string;
  role: string;
  email?: string;
  avatarUrl?: string;
  authProvider?: 'local' | 'google';
}): DbSession {
  const token = crypto.randomBytes(24).toString('hex');
  const createdAt = new Date().toISOString();
  const authProvider = user.authProvider ?? 'local';
  db.prepare(
    `INSERT INTO sessions (token, username, full_name, role, email, avatar_url, auth_provider, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    token,
    user.username,
    user.fullName,
    user.role,
    user.email ?? null,
    user.avatarUrl ?? null,
    authProvider,
    createdAt
  );
  return {
    token,
    username: user.username,
    fullName: user.fullName,
    role: user.role,
    email: user.email,
    avatarUrl: user.avatarUrl,
    authProvider,
    createdAt,
  };
}

export function getSessionByToken(token: string): DbSession | undefined {
  const row = db
    .prepare(
      `SELECT token, username, full_name, role, email, avatar_url, auth_provider, created_at
       FROM sessions WHERE token = ?`
    )
    .get(token) as
    | {
        token: string;
        username: string;
        full_name: string;
        role: string;
        email: string | null;
        avatar_url: string | null;
        auth_provider: string | null;
        created_at: string;
      }
    | undefined;
  if (!row) return undefined;
  return {
    token: row.token,
    username: row.username,
    fullName: row.full_name,
    role: row.role,
    email: row.email ?? undefined,
    avatarUrl: row.avatar_url ?? undefined,
    authProvider: row.auth_provider === 'google' ? 'google' : 'local',
    createdAt: row.created_at,
  };
}

export function deleteSessionByToken(token: string): void {
  db.prepare('DELETE FROM sessions WHERE token = ?').run(token);
}

interface SoilTestRow {
  id: number;
  date: string;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  temperature: number;
  humidity: number;
  ph: number;
  rainfall: number;
  recommended_crop: string;
  reason: string;
  confidence: number | null;
}

function mapRow(row: SoilTestRow): SoilTestRecord {
  return {
    id: row.id,
    date: row.date,
    nitrogen: row.nitrogen,
    phosphorus: row.phosphorus,
    potassium: row.potassium,
    temperature: row.temperature,
    humidity: row.humidity,
    ph: row.ph,
    rainfall: row.rainfall,
    recommendedCrop: row.recommended_crop as RecommendedCropName,
    reason: row.reason,
    confidence: row.confidence ?? undefined,
  };
}

export function getDashboardSummary(
  username: string,
  modelMetrics: ModelMetricsSummary | null = null
): DashboardSummary {
  const rows = db
    .prepare(
      `SELECT id, date, nitrogen, phosphorus, potassium, temperature, humidity, ph, rainfall, recommended_crop, reason, confidence
       FROM soil_tests
       WHERE username = ?
       ORDER BY id DESC
       LIMIT 30`
    )
    .all(username) as unknown as SoilTestRow[];

  const agg = db
    .prepare(
      `SELECT COUNT(*) as totalRows, AVG(ph) as avgPh
       FROM soil_tests
       WHERE username = ?`
    )
    .get(username) as { totalRows: number; avgPh: number | null };

  const topRow = db
    .prepare(
      `SELECT recommended_crop, COUNT(*) as freq
       FROM soil_tests
       WHERE username = ? AND recommended_crop != 'Review Soil pH'
       GROUP BY recommended_crop
       ORDER BY freq DESC, MAX(id) DESC
       LIMIT 1`
    )
    .get(username) as { recommended_crop: string; freq: number } | undefined;

  return {
    totalAnalyses: agg.totalRows,
    averagePh: agg.avgPh !== null ? Number(agg.avgPh.toFixed(1)) : null,
    topCrop: topRow?.recommended_crop ?? null,
    status: 'Online',
    backendConnected: true,
    recentTests: rows.map(mapRow),
    modelMetrics,
  };
}

export function insertSoilTest(
  username: string,
  input: SoilInput,
  recommendedCrop: RecommendedCropName,
  reason: string,
  confidence: number
): SoilTestRecord {
  const today = new Date().toISOString().slice(0, 10);
  const stmt = db.prepare(`
    INSERT INTO soil_tests (
      username, date, nitrogen, phosphorus, potassium, temperature, humidity, ph, rainfall, recommended_crop, reason, confidence
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const info = stmt.run(
    username,
    today,
    input.nitrogen,
    input.phosphorus,
    input.potassium,
    input.temperature,
    input.humidity,
    input.ph,
    input.rainfall,
    recommendedCrop,
    reason,
    confidence
  );

  const created = db
    .prepare(
      `SELECT id, date, nitrogen, phosphorus, potassium, temperature, humidity, ph, rainfall, recommended_crop, reason, confidence
       FROM soil_tests WHERE id = ?`
    )
    .get(info.lastInsertRowid) as unknown as SoilTestRow;

  return mapRow(created);
}

export function deleteSoilTest(id: number, username: string): boolean {
  const result = db
    .prepare('DELETE FROM soil_tests WHERE id = ? AND username = ?')
    .run(id, username);
  return Number(result.changes) > 0;
}
