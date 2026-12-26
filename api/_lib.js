const crypto = require('node:crypto');
const { Pool } = require('pg');

const SESSION_COOKIE = 'jk_session';
const SESSION_MAX_AGE = 30 * 24 * 60 * 60;
const SUPPORTER_BILLBOARD_EMAIL = 'rfqy.adtyaa@gmail.com';

function getDatabaseSslOptions() {
  const ca = process.env.DATABASE_SSL_CA?.replace(/\\n/g, '\n').trim();
  if (!ca || !ca.includes('-----BEGIN CERTIFICATE-----') || !ca.includes('-----END CERTIFICATE-----')) {
    throw new Error('DATABASE_SSL_CA harus berisi sertifikat root Supabase dalam format PEM.');
  }
  return { ca, rejectUnauthorized: true };
}

function isTransientDbError(err) {
  const code = String(err?.code || '').toUpperCase();
  const msg = String(err?.message || '').toLowerCase();
  return ['ECONNRESET', 'ECONNABORTED', 'ETIMEDOUT', 'EPIPE', '57P01', '57P02', '57P03', '08000', '08001', '08003', '08006'].includes(code)
    || msg.includes('connection aborted')
    || msg.includes('connection terminated')
    || msg.includes('timeout expired')
    || msg.includes('socket hang up')
    || msg.includes('client has encountered a connection error');
}

function resetPool() {
  const existing = globalThis.__juraganKosPool;
  globalThis.__juraganKosPool = null;
  if (existing) {
    existing.end().catch(() => {});
  }
}

function getPool() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL belum dikonfigurasi.');
  if (!globalThis.__juraganKosPool) {
    const pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: getDatabaseSslOptions(),
      max: 1,
      idleTimeoutMillis: 15000,
      connectionTimeoutMillis: 12000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 10000,
      allowExitOnIdle: true
    });
    pool.on('error', (err) => {
      console.error('Postgres pool idle error:', err?.message || err);
      if (isTransientDbError(err) && globalThis.__juraganKosPool === pool) {
        resetPool();
      }
    });
    globalThis.__juraganKosPool = pool;
  }
  return globalThis.__juraganKosPool;
}

function requireSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET harus dikonfigurasi dengan minimal 32 karakter.');
  }
  return secret;
}

function sendJson(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.status(status).json(body);
}

function applyAppCors(req, res) {
  const origin = req.headers.origin;
  const allowedOrigins = new Set([
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
    'https://juragan-kos-hazel.vercel.app'
  ]);
  if (!origin || !allowedOrigins.has(origin)) return false;
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Vary', 'Origin');
  return true;
}

function parseBody(req) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
  const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body || '');
  if (!raw) return {};
  if (Buffer.byteLength(raw) > 2 * 1024 * 1024) {
    const error = new Error('Permintaan terlalu besar.');
    error.statusCode = 413;
    throw error;
  }
  try {
    return JSON.parse(raw);
  } catch {
    const error = new Error('Format JSON permintaan tidak valid.');
    error.statusCode = 400;
    throw error;
  }
}

function getClientIp(req) {
  const trustedIp = req.headers['x-real-ip'];
  const forwarded = req.headers['x-forwarded-for'];
  const ip = String(trustedIp || (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : '') || req.socket?.remoteAddress || '').trim();
  if (!ip || ip.length > 128) throw new Error('Alamat IP perangkat tidak dapat ditentukan.');
  return ip;
}

function hashGuestIp(ip) {
  return crypto.createHmac('sha256', requireSessionSecret()).update(ip).digest('hex');
}

function hashGuestToken(token) {
  return crypto.createHmac('sha256', requireSessionSecret()).update(`guest-device:${token}`).digest('hex');
}

function signSession(payload) {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', requireSessionSecret()).update(encoded).digest('base64url');
  return `${encoded}.${signature}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const [encoded, suppliedSignature] = token.split('.');
  if (!encoded || !suppliedSignature) return null;
  const expected = crypto.createHmac('sha256', requireSessionSecret()).update(encoded).digest();
  let supplied;
  try {
    supplied = Buffer.from(suppliedSignature, 'base64url');
  } catch {
    return null;
  }
  if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload.id || !['guest', 'google'].includes(payload.provider) || payload.exp <= Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

function getCookie(req, name) {
  const cookieHeader = req.headers.cookie || '';
  const prefix = `${name}=`;
  for (const part of cookieHeader.split(';')) {
    const item = part.trim();
    if (item.startsWith(prefix)) {
      try {
        return decodeURIComponent(item.slice(prefix.length));
      } catch {
        return null;
      }
    }
  }
  return null;
}

function setSessionCookie(req, res, payload) {
  const token = signSession(payload);
  const secure = req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';
  const sameSite = req.headers.origin === 'https://localhost' ? 'None' : 'Lax';
  const flags = [`${SESSION_COOKIE}=${encodeURIComponent(token)}`, 'Path=/', 'HttpOnly', `SameSite=${sameSite}`, `Max-Age=${SESSION_MAX_AGE}`];
  if (secure) flags.push('Secure');
  res.setHeader('Set-Cookie', flags.join('; '));
}

function clearSessionCookie(req, res) {
  const secure = req.headers['x-forwarded-proto'] === 'https' || process.env.NODE_ENV === 'production';
  const sameSite = req.headers.origin === 'https://localhost' ? 'None' : 'Lax';
  const flags = [`${SESSION_COOKIE}=`, 'Path=/', 'HttpOnly', `SameSite=${sameSite}`, 'Max-Age=0'];
  if (secure) flags.push('Secure');
  res.setHeader('Set-Cookie', flags.join('; '));
}

async function getRequestSession(req, dbClient = null) {
  const session = verifySessionToken(getCookie(req, SESSION_COOKIE));
  if (!session) return null;
  if (session.provider === 'guest' && session.ipHash && session.ipHash !== hashGuestIp(getClientIp(req))) return null;
  const executor = dbClient || getPool();
  const result = await executor.query(
    'SELECT player_id, provider, display_name, email, save FROM game_players WHERE player_id = $1',
    [session.id]
  );
  if (result.rowCount === 0) return null;
  return { ...session, player: result.rows[0] };
}

async function verifyGoogleCredential(credential) {
  if (!process.env.GOOGLE_CLIENT_ID) {
    const error = new Error('GOOGLE_CLIENT_ID belum dikonfigurasi.');
    error.statusCode = 503;
    throw error;
  }
  if (typeof credential !== 'string' || credential.length > 10000) {
    const error = new Error('Kredensial Google tidak valid.');
    error.statusCode = 401;
    throw error;
  }
  const url = new URL('https://oauth2.googleapis.com/tokeninfo');
  url.searchParams.set('id_token', credential);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  let response;
  try {
    response = await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
  const info = await response.json().catch(() => ({}));
  if (!response.ok
    || info.aud !== process.env.GOOGLE_CLIENT_ID
    || !['accounts.google.com', 'https://accounts.google.com'].includes(info.iss)
    || Number(info.exp) * 1000 <= Date.now()
    || !['true', true].includes(info.email_verified)
    || typeof info.sub !== 'string'
    || !info.sub) {
    const error = new Error('Kredensial Google tidak valid atau sudah kedaluwarsa.');
    error.statusCode = 401;
    throw error;
  }
  return {
    id: `google:${info.sub}`,
    provider: 'google',
    name: String(info.name || info.email || 'Akun Google').slice(0, 120),
    email: String(info.email || '').slice(0, 320)
  };
}

function publicPlayer(row, isNewAccount = false) {
  return {
    id: row.player_id,
    provider: row.provider,
    name: row.display_name,
    save: row.save,
    savedAt: row.save?.savedAt || null,
    supporterBillboardEligible: row.provider === 'google'
      && String(row.email || '').trim().toLowerCase() === SUPPORTER_BILLBOARD_EMAIL,
    isNewAccount
  };
}

module.exports = {
  clearSessionCookie,
  applyAppCors,
  getClientIp,
  getDatabaseSslOptions,
  getPool,
  getRequestSession,
  hashGuestIp,
  hashGuestToken,
  isTransientDbError,
  parseBody,
  publicPlayer,
  requireSessionSecret,
  resetPool,
  sendJson,
  setSessionCookie,
  SESSION_MAX_AGE,
  verifyGoogleCredential
};
