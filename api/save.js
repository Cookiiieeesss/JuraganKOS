const { applyAppCors, getPool, getRequestSession, isTransientDbError, parseBody, resetPool, sendJson } = require('./_lib');

module.exports = async function handler(req, res) {
  applyAppCors(req, res);
  if (req.method === 'OPTIONS') return sendJson(res, 204, {});
  if (!['POST', 'DELETE'].includes(req.method)) {
    res.setHeader('Allow', 'POST, DELETE');
    return sendJson(res, 405, { error: 'Metode tidak didukung.' });
  }

  let submittedSave = null;
  let serialized = '';
  if (req.method === 'POST') {
    try {
      submittedSave = parseBody(req);
    } catch (parseErr) {
      return sendJson(res, parseErr?.statusCode || 400, { error: parseErr?.message || 'Format save tidak valid.' });
    }
    if (!submittedSave || typeof submittedSave !== 'object' || Array.isArray(submittedSave)
      || !submittedSave.economy || typeof submittedSave.economy !== 'object') {
      return sendJson(res, 400, { error: 'Format save tidak valid.' });
    }
    serialized = JSON.stringify(submittedSave);
    if (Buffer.byteLength(serialized) > 1024 * 1024) {
      return sendJson(res, 413, { error: 'Data save terlalu besar.' });
    }
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    let client;
    let transactionStarted = false;
    let releaseWithError = false;
    try {
      client = await getPool().connect();
      const session = await getRequestSession(req, client);
      if (!session) return sendJson(res, 401, { error: 'Sesi akun tidak ditemukan. Masuk kembali.' });

      if (req.method === 'DELETE') {
        await client.query('UPDATE game_players SET save = NULL, last_seen_at = NOW() WHERE player_id = $1', [session.id]);
        return sendJson(res, 200, { ok: true });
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
      const transient = isTransientDbError(err);
      if (transient) {
        releaseWithError = true;
        if (attempt === 0) {
          console.warn('Koneksi database terputus saat save, mencoba ulang 1x...', err?.message || err);
          client?.release(true);
          client = null;
          resetPool();
          continue;
        }
      }
      console.error('Save API gagal:', err);
      return sendJson(res, transient ? 503 : 500, {
        error: transient
          ? 'Koneksi database sempat terputus. Silakan coba simpan lagi.'
          : (err?.message || 'Save gagal disimpan ke database.')
      });
    } finally {
      client?.release(releaseWithError || undefined);
    }
  }
};
