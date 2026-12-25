const { applyAppCors, getPool, getRequestSession, parseBody, sendJson } = require('./_lib');

module.exports = async function handler(req, res) {
  let client;
  let transactionStarted = false;
  try {
    applyAppCors(req, res);
    if (req.method === 'OPTIONS') return sendJson(res, 204, {});
    if (!['POST', 'DELETE'].includes(req.method)) {
      res.setHeader('Allow', 'POST, DELETE');
      return sendJson(res, 405, { error: 'Metode tidak didukung.' });
    }
    const session = await getRequestSession(req);
    if (!session) return sendJson(res, 401, { error: 'Sesi akun tidak ditemukan. Masuk kembali.' });
    client = await getPool().connect();

    if (req.method === 'DELETE') {
      await client.query('UPDATE game_players SET save = NULL, last_seen_at = NOW() WHERE player_id = $1', [session.id]);
      return sendJson(res, 200, { ok: true });
    }

    const submittedSave = parseBody(req);
    if (!submittedSave || typeof submittedSave !== 'object' || Array.isArray(submittedSave)
      || !submittedSave.economy || typeof submittedSave.economy !== 'object') {
      return sendJson(res, 400, { error: 'Format save tidak valid.' });
    }
    const serialized = JSON.stringify(submittedSave);
    if (Buffer.byteLength(serialized) > 1024 * 1024) {
      return sendJson(res, 413, { error: 'Data save terlalu besar.' });
    }

    await client.query('BEGIN');
    transactionStarted = true;
    const playerResult = await client.query(
      'SELECT provider, google_bonus_claimed FROM game_players WHERE player_id = $1 FOR UPDATE',
      [session.id]
    );
    if (playerResult.rowCount !== 1) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return sendJson(res, 401, { error: 'Akun player tidak ditemukan.' });
    }

    const save = JSON.parse(serialized);
    const gold = Number(save.economy.gold);
    if (!Number.isFinite(gold) || gold < 0) {
      await client.query('ROLLBACK');
      transactionStarted = false;
      return sendJson(res, 400, { error: 'Saldo emas pada save tidak valid.' });
    }
    const savedAtMs = Date.now();
    const offlineSinceMs = Date.parse(save.offlineSince || '');
    save.offlineSince = Number.isFinite(offlineSinceMs) && offlineSinceMs <= savedAtMs + 60_000
      ? new Date(offlineSinceMs).toISOString()
      : null;
    save.savedAt = new Date(savedAtMs).toISOString();
    const googleBonusGranted = playerResult.rows[0].provider === 'google'
      && !playerResult.rows[0].google_bonus_claimed;
    if (googleBonusGranted) save.economy.gold = gold + 5;

    await client.query(
      `UPDATE game_players
       SET save = $2::jsonb, google_bonus_claimed = google_bonus_claimed OR $3, last_seen_at = NOW()
       WHERE player_id = $1`,
      [session.id, JSON.stringify(save), googleBonusGranted]
    );
    await client.query('COMMIT');
    transactionStarted = false;
    return sendJson(res, 200, {
      save,
      savedAt: save.savedAt,
      googleBonusGranted
    });
  } catch (err) {
    if (transactionStarted && client) {
      try {
        await client.query('ROLLBACK');
      } catch (rollbackError) {
        console.error('Rollback save gagal:', rollbackError);
      }
    }
    console.error('Save API gagal:', err);
    return sendJson(res, 500, { error: err?.message || 'Save gagal disimpan ke database.' });
  } finally {
    client?.release();
  }
};
