import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DEFAULT_PORTAL_CONFIG } from './src/defaultConfig.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '.data');
const STATE_FILE = path.resolve(DATA_DIR, 'portal-state.json');

interface AdminCredential {
  username: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

interface PortalResponseEntry {
  id: string;
  guestName: string;
  date: string;
  backupDate: string;
  time: string;
  vibeTitle: string;
  dressLabel: string;
  foods: string[];
  customFood: string;
  extras: string[];
  song: string;
  note: string;
  createdAt: string;
  status: 'unread' | 'read' | 'archived';
}

interface PersistedState {
  config: Record<string, unknown>;
  responses: PortalResponseEntry[];
  adminCredential: AdminCredential | null;
}

const MAX_RESPONSES = 300;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const sessions = new Map<string, { username: string; expiresAt: number }>();

const loginAttempts = new Map<string, { count: number; resetAt: number }>();
const MAX_LOGIN_ATTEMPTS = 10;
const LOGIN_WINDOW_MS = 10 * 60 * 1000;

function cleanStr(value: unknown, maxLen: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.trim().slice(0, maxLen);
}

function cleanStrArray(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item === 'string') {
      const trimmed = item.trim().slice(0, maxLen);
      if (trimmed) out.push(trimmed);
    }
    if (out.length >= maxItems) break;
  }
  return out;
}

function makeSlug(raw: unknown, prefix: string, idx: number): string {
  const s = cleanStr(raw, 40, '').replace(/[^a-zA-Z0-9_-]/g, '');
  return s || `${prefix}_${idx}_${crypto.randomBytes(2).toString('hex')}`;
}

function sanitizeConfig(raw: unknown): Record<string, unknown> {
  const base = DEFAULT_PORTAL_CONFIG;
  if (!raw || typeof raw !== 'object') {
    return structuredClone(base);
  }
  const input = raw as Record<string, unknown>;

  const timesRaw = Array.isArray(input.times) ? input.times : base.times;
  const times = timesRaw.slice(0, 10).map((t, i) => {
    const obj = (t && typeof t === 'object' ? t : {}) as Record<string, unknown>;
    const rawTime = cleanStr(obj.time, 5, '20:00');
    const safeTime = /^\d{2}:\d{2}$/.test(rawTime) ? rawTime : '20:00';
    return {
      id: makeSlug(obj.id, 'time', i),
      label: cleanStr(obj.label, 30, 'Evening'),
      time: safeTime,
      icon: cleanStr(obj.icon, 20, 'clock')
    };
  }).filter(t => t.label.length > 0);

  const validImageKeys = new Set(['rooftop', 'bistro', 'drive', 'cafe']);
  const vibesRaw = Array.isArray(input.vibes) ? input.vibes : base.vibes;
  const vibes = vibesRaw.slice(0, 8).map((v, i) => {
    const obj = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
    const imgKey = cleanStr(obj.imageKey, 20, 'bistro');
    return {
      id: makeSlug(obj.id, 'vibe', i),
      title: cleanStr(obj.title, 40, 'Evening Out'),
      subtitle: cleanStr(obj.subtitle, 60, ''),
      imageKey: validImageKeys.has(imgKey) ? imgKey : 'bistro',
      enabled: obj.enabled !== false
    };
  }).filter(v => v.title.length > 0);

  const outfitsRaw = Array.isArray(input.outfits) ? input.outfits : base.outfits;
  const outfits = outfitsRaw.slice(0, 8).map((o, i) => {
    const obj = (o && typeof o === 'object' ? o : {}) as Record<string, unknown>;
    return {
      id: makeSlug(obj.id, 'outfit', i),
      label: cleanStr(obj.label, 30, 'Classic'),
      icon: cleanStr(obj.icon, 20, 'sparkles')
    };
  }).filter(o => o.label.length > 0);

  const foodsRaw = Array.isArray(input.foods) ? input.foods : base.foods;
  const foods = foodsRaw.slice(0, 30).map((f, i) => {
    const obj = (f && typeof f === 'object' ? f : {}) as Record<string, unknown>;
    return {
      id: makeSlug(obj.id, 'food', i),
      name: cleanStr(obj.name, 36, 'Dish'),
      icon: cleanStr(obj.icon, 20, 'utensils')
    };
  }).filter(f => f.name.length > 0);

  const extrasRaw = Array.isArray(input.extras) ? input.extras : base.extras;
  const extras = extrasRaw.slice(0, 20).map((e, i) => {
    const obj = (e && typeof e === 'object' ? e : {}) as Record<string, unknown>;
    return {
      id: makeSlug(obj.id, 'extra', i),
      label: cleanStr(obj.label, 36, 'Extra'),
      icon: cleanStr(obj.icon, 20, 'gift')
    };
  }).filter(e => e.label.length > 0);

  return {
    brandName: cleanStr(input.brandName, 36, base.brandName),
    heroTitle: cleanStr(input.heroTitle, 70, base.heroTitle),
    heroSubtitle: cleanStr(input.heroSubtitle, 120, base.heroSubtitle),
    heroButton: cleanStr(input.heroButton, 28, base.heroButton),
    finalTitle: cleanStr(input.finalTitle, 50, base.finalTitle),
    finalSubtitle: cleanStr(input.finalSubtitle, 120, base.finalSubtitle),
    showBackupDate: input.showBackupDate === true,
    showDressStep: input.showDressStep !== false,
    showExtrasStep: input.showExtrasStep !== false,
    showSongField: input.showSongField !== false,
    showNoteField: input.showNoteField !== false,
    autoAdvance: input.autoAdvance !== false,
    times: times.length > 0 ? times : base.times,
    vibes: vibes.length > 0 ? vibes : base.vibes,
    outfits: outfits.length > 0 ? outfits : base.outfits,
    foods: foods.length > 0 ? foods : base.foods,
    extras: extras.length > 0 ? extras : base.extras
  };
}

function loadState(): PersistedState {
  try {
    if (fs.existsSync(STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(STATE_FILE, 'utf-8')) as Partial<PersistedState>;
      return {
        config: sanitizeConfig(parsed.config),
        responses: Array.isArray(parsed.responses) ? parsed.responses.slice(0, MAX_RESPONSES) : [],
        adminCredential: parsed.adminCredential || null
      };
    }
  } catch {
    // Fall back to fresh default state
  }
  return {
    config: structuredClone(DEFAULT_PORTAL_CONFIG),
    responses: [],
    adminCredential: null
  };
}

function persistState(state: PersistedState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const target = path.resolve(DATA_DIR, 'portal-state.json');
    if (!target.startsWith(DATA_DIR + path.sep)) return;
    fs.writeFileSync(target, JSON.stringify(state, null, 2), 'utf-8');
  } catch {
    // Keep in-memory state working even on read-only paths
  }
}

const state: PersistedState = loadState();

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function safeEqualString(a: string, b: string): boolean {
  const aBuf = Buffer.from(a, 'utf-8');
  const bBuf = Buffer.from(b, 'utf-8');
  if (aBuf.length !== bBuf.length) return false;
  return crypto.timingSafeEqual(aBuf, bBuf);
}

function hasEnvAdmin(): boolean {
  return Boolean(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD);
}

function verifyAdminCredentials(username: string, password: string): boolean {
  const envUser = process.env.ADMIN_USERNAME;
  const envPass = process.env.ADMIN_PASSWORD;
  if (envUser && envPass) {
    return safeEqualString(username, envUser) && safeEqualString(password, envPass);
  }
  if (!state.adminCredential) return false;
  const userOk = safeEqualString(username, state.adminCredential.username);
  const { hash } = hashPassword(password, state.adminCredential.salt);
  const passOk = crypto.timingSafeEqual(
    Buffer.from(hash, 'hex'),
    Buffer.from(state.adminCredential.passwordHash, 'hex')
  );
  return userOk && passOk;
}

function issueSession(username: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessions.set(token, {
    username,
    expiresAt: Date.now() + SESSION_TTL_MS
  });
  return token;
}

function getAuthenticatedAdmin(req: express.Request): { username: string; token: string } | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;
  const record = sessions.get(token);
  if (!record) return null;
  if (Date.now() > record.expiresAt) {
    sessions.delete(token);
    return null;
  }
  return { username: record.username, token };
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): void {
  const auth = getAuthenticatedAdmin(req);
  if (!auth) {
    res.status(401).json({ error: 'Please sign in first.' });
    return;
  }
  next();
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    return true;
  }
  return entry.count < MAX_LOGIN_ATTEMPTS;
}

function recordFailedLogin(ip: string): void {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

function clearLoginAttempts(ip: string): void {
  loginAttempts.delete(ip);
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '100kb' }));

  // Public portal config
  app.get('/api/config', (_req, res) => {
    res.json({ config: state.config });
  });

  // Public guest submission
  app.post('/api/responses', (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const dateStr = cleanStr(body.date, 20, '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      res.status(400).json({ error: 'Please choose a valid date.' });
      return;
    }

    const backupRaw = cleanStr(body.backupDate, 20, '');
    const backupDate = /^\d{4}-\d{2}-\d{2}$/.test(backupRaw) ? backupRaw : '';
    const timeRaw = cleanStr(body.time, 10, '20:30');
    const time = /^\d{2}:\d{2}$/.test(timeRaw) ? timeRaw : '20:30';

    const entry: PortalResponseEntry = {
      id: `dm-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
      guestName: cleanStr(body.guestName, 60, 'My Special Person'),
      date: dateStr,
      backupDate,
      time,
      vibeTitle: cleanStr(body.vibeTitle, 50, 'Evening Out'),
      dressLabel: cleanStr(body.dressLabel, 40, 'Surprise Me'),
      foods: cleanStrArray(body.foods, 25, 40),
      customFood: cleanStr(body.customFood, 80, ''),
      extras: cleanStrArray(body.extras, 20, 40),
      song: cleanStr(body.song, 100, ''),
      note: cleanStr(body.note, 500, ''),
      createdAt: new Date().toISOString(),
      status: 'unread'
    };

    state.responses = [entry, ...state.responses].slice(0, MAX_RESPONSES);
    persistState(state);
    res.status(201).json({ entry });
  });

  // Admin auth status
  app.get('/api/admin/status', (req, res) => {
    const envConfigured = hasEnvAdmin();
    const isClaimed = envConfigured || Boolean(state.adminCredential);
    const session = getAuthenticatedAdmin(req);
    res.json({
      needsSetup: !isClaimed,
      authenticated: Boolean(session),
      username: session?.username || null,
      managedByEnv: envConfigured
    });
  });

  // One-time admin setup (only when env vars are unset and no admin exists yet)
  app.post('/api/admin/setup', (req, res) => {
    if (hasEnvAdmin() || state.adminCredential) {
      res.status(409).json({ error: 'Admin account is already set up.' });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const username = cleanStr(body.username, 64, '');
    const password = typeof body.password === 'string' ? body.password : '';

    if (username.length < 3) {
      res.status(400).json({ error: 'Username must be at least 3 characters.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const { salt, hash } = hashPassword(password);
    state.adminCredential = {
      username,
      salt,
      passwordHash: hash,
      createdAt: new Date().toISOString()
    };
    persistState(state);

    const token = issueSession(username);
    res.status(201).json({ token, username });
  });

  // Admin login
  app.post('/api/admin/login', (req, res) => {
    const ip = req.ip || 'local';
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a few minutes.' });
      return;
    }

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const username = cleanStr(body.username, 64, '');
    const password = typeof body.password === 'string' ? body.password : '';

    if (!verifyAdminCredentials(username, password)) {
      recordFailedLogin(ip);
      res.status(401).json({ error: 'Wrong username or password.' });
      return;
    }

    clearLoginAttempts(ip);
    const token = issueSession(username);
    res.json({ token, username });
  });

  // Admin logout
  app.post('/api/admin/logout', (req, res) => {
    const auth = getAuthenticatedAdmin(req);
    if (auth) {
      sessions.delete(auth.token);
    }
    res.json({ ok: true });
  });

  // Protected admin config update
  app.put('/api/admin/config', requireAdmin, (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const nextConfig = sanitizeConfig(body.config ?? body);
    state.config = nextConfig;
    persistState(state);
    res.json({ config: state.config });
  });

  // Protected admin reset config
  app.post('/api/admin/config/reset', requireAdmin, (_req, res) => {
    state.config = structuredClone(DEFAULT_PORTAL_CONFIG);
    persistState(state);
    res.json({ config: state.config });
  });

  // Protected admin list responses
  app.get('/api/admin/responses', requireAdmin, (_req, res) => {
    res.json({ responses: state.responses });
  });

  // Protected admin update response status
  app.patch('/api/admin/responses/:id', requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80, '');
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const status = cleanStr(body.status, 20, '');
    if (status !== 'unread' && status !== 'read' && status !== 'archived') {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const target = state.responses.find(r => r.id === id);
    if (!target) {
      res.status(404).json({ error: 'Response not found.' });
      return;
    }
    target.status = status;
    persistState(state);
    res.json({ entry: target });
  });

  // Protected admin delete single response
  app.delete('/api/admin/responses/:id', requireAdmin, (req, res) => {
    const id = cleanStr(req.params.id, 80, '');
    const before = state.responses.length;
    state.responses = state.responses.filter(r => r.id !== id);
    if (state.responses.length === before) {
      res.status(404).json({ error: 'Response not found.' });
      return;
    }
    persistState(state);
    res.json({ ok: true });
  });

  // Protected admin clear all responses
  app.delete('/api/admin/responses', requireAdmin, (_req, res) => {
    state.responses = [];
    persistState(state);
    res.json({ ok: true });
  });

  const isProd = process.env.NODE_ENV === 'production' || process.argv.includes('--prod');
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, allowedHosts: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Date Match server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
