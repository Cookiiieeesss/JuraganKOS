const {
  clearSessionCookie,
  applyAppCors,
  getClientIp,
  getPool,
  getRequestSession,
  hashGuestIp,
  parseBody,
  publicPlayer,
  requireSessionSecret,
  sendJson,
  setSessionCookie,
  SESSION_MAX_AGE,
  verifyGoogleCredential
} = require('./_lib');

module.exports = async function handler(req, res) {
  try {
    applyAppCors(req, res);
    if (req.method === 'OPTIONS') return sendJson(res, 204, {});
    const mode = new URL(req.url, 'http://localhost').searchParams.get('mode');
    if (req.method === 'GET' && mode === 'config') {
      const authConfigured = Boolean(process.env.DATABASE_URL && process.env.SESSION_SECRET?.length >= 32);
      return sendJson(res, 200, {
        authConfigured,
        googleClientId: process.env.GOOGLE_CLIENT_ID || null,
        error: authConfigured ? null : 'Server akun belum dikonfigurasi.'
      });
    }

    requireSessionSecret();
    if (req.method === 'DELETE') {
      clearSessionCookie(req, res);
      return sendJson(res, 200, { ok: true });
    }

    if (req.method === 'GET' && (mode === 'me' || !mode)) {
      const session = await getRequestSession(req);
      if (!session) return sendJson(res, 401, { error: 'Sesi akun tidak ditemukan.' });
      return sendJson(res, 200, { player: publicPlayer(session.player) });
    }

    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST, DELETE');
      return sendJson(res, 405, { error: 'Metode tidak didukung.' });
    }

    const body = parseBody(req);
    let identity;
    let ipHash = null;
    if (body.provider === 'guest') {
      ipHash = hashGuestIp(getClientIp(req));
      identity = { id: `guest:${ipHash}`, provider: 'guest', name: 'Guest', email: null };
    } else if (body.provider === 'google') {
      identity = await verifyGoogleCredential(body.credential);
    } else {
      return sendJson(res, 400, { error: 'Pilih Google atau Guest untuk masuk.' });
    }

    const pool = getPool();
    const inserted = await pool.query(
      `INSERT INTO game_players (player_id, provider, display_name, email, google_bonus_claimed)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (player_id) DO NOTHING
       RETURNING player_id`,
      [identity.id, identity.provider, identity.name, identity.email, identity.provider !== 'google']
    );
    const isNewAccount = inserted.rowCount === 1;
    const result = await pool.query(
      `UPDATE game_players
       SET display_name = $2, email = $3, last_seen_at = NOW()
       WHERE player_id = $1
       RETURNING player_id, provider, display_name, email, save`,
      [identity.id, identity.name, identity.email]
    );
    if (result.rowCount !== 1) throw new Error('Profil player gagal dimuat setelah login.');

    const sessionPayload = {
      id: identity.id,
      provider: identity.provider,
      exp: Date.now() + SESSION_MAX_AGE * 1000,
      ...(ipHash ? { ipHash } : {})
    };
    setSessionCookie(req, res, sessionPayload);
    return sendJson(res, 200, { player: publicPlayer(result.rows[0], isNewAccount) });
  } catch (err) {
    console.error('Auth API gagal:', err);
    const isConfigError = /belum dikonfigurasi|minimal 32 karakter/.test(err?.message || '');
    return sendJson(res, err?.statusCode || (isConfigError ? 503 : 500), {
      error: err?.message || 'Permintaan akun gagal diproses.'
    });
  }
};
