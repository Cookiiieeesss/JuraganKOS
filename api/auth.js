const {
  clearSessionCookie,
  applyAppCors,
  getClientIp,
  getPool,
  getRequestSession,
  hashGuestIp,
  hashGuestToken,
  parseBody,
  publicPlayer,
  requireSessionSecret,
  sendJson,
  setSessionCookie,
  SESSION_MAX_AGE,
  verifyGoogleCredential
} = require('./_lib');

function validateGuestSave(save) {
  if (!save || typeof save !== 'object' || Array.isArray(save) || !save.economy || typeof save.economy !== 'object') return null;
  if (Buffer.byteLength(JSON.stringify(save)) > 1024 * 1024) return null;
  return JSON.parse(JSON.stringify(save));
}

function appendAccountHistory(save, previousSave, previousName) {
  if (!save) return previousSave || null;
  if (!previousSave || typeof previousSave !== 'object') return save;
  const history = Array.isArray(save.accountHistory) ? save.accountHistory.slice(-9) : [];
  history.push({
    account: String(previousName || 'Akun sebelumnya').slice(0, 120),
    savedAt: previousSave.savedAt || null,
    kosName: String(previousSave.kosName || 'Juragan Kos').slice(0, 80),
    time: previousSave.time || null,
    pnlHistory: Array.isArray(previousSave.economy?.pnlHistory) ? previousSave.economy.pnlHistory.slice(0, 24) : [],
    transactions: Array.isArray(previousSave.economy?.transactions) ? previousSave.economy.transactions.slice(0, 60) : []
  });
  save.accountHistory = history;
  return save;
}

async function linkGuestAccount(req, res, googleIdentity, suppliedSave) {
  const guestSession = await getRequestSession(req);
  if (!guestSession || guestSession.provider !== 'guest') {
    return sendJson(res, 401, { error: 'Sesi Guest sudah habis. Masuk kembali sebagai Guest lalu tautkan Google.' });
  }
  const client = await getPool().connect();
  let transactionStarted = false;
  try {
    await client.query('BEGIN');
    transactionStarted = true;
    const guestResult = await client.query(
      'SELECT player_id, provider, display_name, save FROM game_players WHERE player_id = $1 FOR UPDATE',
      [guestSession.id]
    );
    if (guestResult.rowCount !== 1 || guestResult.rows[0].provider !== 'guest') {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return sendJson(res, 409, { error: 'Akun Guest tidak ditemukan untuk ditautkan.' });
    }
    const googleResult = await client.query(
      'SELECT player_id, provider, display_name, email, save, google_bonus_claimed FROM game_players WHERE player_id = $1 FOR UPDATE',
      [googleIdentity.id]
    );
    const guestSave = validateGuestSave(suppliedSave) || guestResult.rows[0].save || null;
    let linkedSave = appendAccountHistory(guestSave, googleResult.rows[0]?.save, googleResult.rows[0]?.display_name);
    const googleBonusGranted = Boolean(linkedSave?.economy && !googleResult.rows[0]?.google_bonus_claimed);
    if (googleBonusGranted) {
      const gold = Number(linkedSave.economy.gold);
      if (!Number.isFinite(gold) || gold < 0) throw new Error('Saldo emas Guest tidak valid untuk ditautkan.');
      linkedSave.economy.gold = gold + 5;
    }

    let playerRow;
    if (googleResult.rowCount === 1) {
      await client.query(
        `UPDATE game_players
         SET display_name = $2, email = $3, save = $4::jsonb,
             google_bonus_claimed = google_bonus_claimed OR $5, last_seen_at = NOW()
         WHERE player_id = $1`,
        [googleIdentity.id, googleIdentity.name, googleIdentity.email, linkedSave ? JSON.stringify(linkedSave) : null, googleBonusGranted]
      );
      await client.query('DELETE FROM game_players WHERE player_id = $1', [guestSession.id]);
      playerRow = { player_id: googleIdentity.id, provider: 'google', display_name: googleIdentity.name, email: googleIdentity.email, save: linkedSave };
    } else {
      await client.query(
        `UPDATE game_players
         SET player_id = $2, provider = 'google', display_name = $3, email = $4, save = $5::jsonb,
             google_bonus_claimed = $6, last_seen_at = NOW()
         WHERE player_id = $1`,
        [guestSession.id, googleIdentity.id, googleIdentity.name, googleIdentity.email, linkedSave ? JSON.stringify(linkedSave) : null, googleBonusGranted]
      );
      playerRow = { player_id: googleIdentity.id, provider: 'google', display_name: googleIdentity.name, email: googleIdentity.email, save: linkedSave };
    }
    await client.query('COMMIT');
    transactionStarted = false;
    setSessionCookie(req, res, { id: googleIdentity.id, provider: 'google', exp: Date.now() + SESSION_MAX_AGE * 1000 });
    return sendJson(res, 200, {
      player: { ...publicPlayer(playerRow, googleResult.rowCount !== 1), accountLinked: true, googleBonusGranted },
      googleBonusGranted
    });
  } catch (err) {
    if (transactionStarted) {
      try { await client.query('ROLLBACK'); } catch (rollbackError) { console.error('Rollback tautan akun gagal:', rollbackError); }
    }
    throw err;
  } finally {
    client.release();
  }
}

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
    let guestTokenHash = null;
    if (body.provider === 'guest') {
      if (typeof body.guestToken === 'string' && /^[a-zA-Z0-9-]{32,128}$/.test(body.guestToken)) {
        guestTokenHash = hashGuestToken(body.guestToken);
        identity = { id: `guest:${guestTokenHash}`, provider: 'guest', name: 'Guest', email: null };
      } else {
        ipHash = hashGuestIp(getClientIp(req));
        identity = { id: `guest:${ipHash}`, provider: 'guest', name: 'Guest', email: null };
      }
    } else if (body.provider === 'google') {
      identity = await verifyGoogleCredential(body.credential);
      if (body.linkGuestAccount === true) return linkGuestAccount(req, res, identity, body.guestSave);
    } else {
      return sendJson(res, 400, { error: 'Pilih Google atau Guest untuk masuk.' });
    }

    const pool = getPool();
    if (body.provider === 'guest' && guestTokenHash) {
      const legacyId = `guest:${hashGuestIp(getClientIp(req))}`;
      if (legacyId !== identity.id) {
        const current = await pool.query('SELECT player_id FROM game_players WHERE player_id = $1', [identity.id]);
        const legacy = await pool.query('SELECT player_id FROM game_players WHERE player_id = $1 AND provider = $2', [legacyId, 'guest']);
        if (current.rowCount === 0 && legacy.rowCount === 1) {
          await pool.query('UPDATE game_players SET player_id = $2, last_seen_at = NOW() WHERE player_id = $1', [legacyId, identity.id]);
        }
      }
    }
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
      ...(ipHash ? { ipHash } : {}),
      ...(guestTokenHash ? { guestTokenHash } : {})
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
