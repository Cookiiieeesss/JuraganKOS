const { applyAppCors, getPool, getRequestSession, isTransientDbError, parseBody, resetPool, sendJson } = require('./_lib');

function getSaveProgressScore(save) {
  if (!save || typeof save !== 'object') return 0;
  const day = Math.max(1, Math.floor(Number(save.time?.day) || 1));
  const rooms = Array.isArray(save.rooms) ? save.rooms : [];
  const occupied = rooms.filter((r) => r?.tenant).length;
  const upgrades = rooms.reduce((sum, r) => (
    sum + (r?.upgrades ? Object.values(r.upgrades).reduce((a, v) => a + Math.max(0, Number(v) || 0), 0) : 0)
  ), 0);
  const boughtPlots = Array.isArray(save.kavlingPlots)
    ? save.kavlingPlots.filter((p) => p && p.status && p.status !== 'owned_npc').length
    : 0;
  const secLv = Math.max(0, Math.floor(Number(save.security?.securityLevel) || 0));
  const txCount = Array.isArray(save.economy?.transactions) ? save.economy.transactions.length : 0;
  const xp = Math.max(0, Number(save.progression?.xp) || 0);
  return Math.max(0, day - 1) * 20 + Math.max(0, rooms.length - 4) * 40 + occupied * 25 + upgrades * 12 + boughtPlots * 80 + secLv * 30 + Math.min(txCount, 40) * 2 + Math.floor(xp / 25);
}

function isSuspiciousOverwrite(incoming, existing) {
  if (!incoming || !existing || typeof incoming !== 'object' || typeof existing !== 'object') return false;
  const existingScore = getSaveProgressScore(existing);
  if (existingScore < 20) return false;
  const incomingDay = Math.max(1, Math.floor(Number(incoming.time?.day) || 1));
  const existingDay = Math.max(1, Math.floor(Number(existing.time?.day) || 1));
  const incomingRooms = Array.isArray(incoming.rooms) ? incoming.rooms : [];
  const existingRooms = Array.isArray(existing.rooms) ? existing.rooms : [];
  const incomingOccupied = incomingRooms.filter((r) => r?.tenant).length;
  const incomingPlots = Array.isArray(incoming.kavlingPlots)
    ? incoming.kavlingPlots.filter((p) => p && p.status && p.status !== 'owned_npc').length
    : 0;
  const incomingSecurity = Math.max(0, Math.floor(Number(incoming.security?.securityLevel) || 0));
  const incomingTx = Array.isArray(incoming.economy?.transactions) ? incoming.economy.transactions.length : 0;
  const looksFresh = incomingDay <= 1
    && incomingRooms.length <= 4
    && incomingOccupied === 0
    && incomingPlots === 0
    && incomingSecurity === 0
    && incomingTx <= 2;
  if (looksFresh) return true;
  if (existing.time?.gameRunId && incoming.time?.gameRunId && existing.time.gameRunId === incoming.time.gameRunId) {
    if (incomingDay + 2 < existingDay) return true;
    if (existingRooms.length >= 6 && incomingRooms.length <= 4) return true;
  }
  if (existingScore >= 100 && getSaveProgressScore(incoming) < existingScore * 0.25) return true;
  return false;
}

function createRecoverySnapshot(existing) {
  if (!existing || typeof existing !== 'object') return null;
  const copy = JSON.parse(JSON.stringify(existing));
  delete copy.recoveryBackup;
  if (Array.isArray(copy.chats)) {
    copy.chats = copy.chats.map((chat) => {
      if (!chat || typeof chat !== 'object') return chat;
      return {
        ...chat,
        avatar: typeof chat.avatar === 'string' && chat.avatar.length > 200 ? '' : chat.avatar,
        messages: Array.isArray(chat.messages) ? chat.messages.slice(-25) : []
      };
    });
  }
  if (Buffer.byteLength(JSON.stringify(copy)) > 512 * 1024) return null;
  return copy;
}

module.exports = async function handler(req, res) {
  applyAppCors(req, res);
  if (req.method === 'OPTIONS') return sendJson(res, 204, {});
  if (!['POST', 'DELETE'].includes(req.method)) {
    res.setHeader('Allow', 'POST, DELETE');
    return sendJson(res, 405, { error: 'Metode tidak didukung.' });
  }

  let submittedSave = null;
  let forceReplace = false;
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
    forceReplace = submittedSave.forceReplace === true;
    const sanitizedInput = { ...submittedSave };
    delete sanitizedInput.forceReplace;
    serialized = JSON.stringify(sanitizedInput);
    if (Buffer.byteLength(serialized) > 2 * 1024 * 1024) {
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
        'SELECT provider, google_bonus_claimed, save FROM game_players WHERE player_id = $1 FOR UPDATE',
        [session.id]
      );
      if (playerResult.rowCount !== 1) {
        await client.query('ROLLBACK');
        transactionStarted = false;
        return sendJson(res, 401, { error: 'Akun player tidak ditemukan.' });
      }

      const previousSave = playerResult.rows[0].save;
      const save = JSON.parse(serialized);
      const gold = Number(save.economy.gold);
      if (!Number.isFinite(gold) || gold < 0) {
        await client.query('ROLLBACK');
        transactionStarted = false;
        return sendJson(res, 400, { error: 'Saldo emas pada save tidak valid.' });
      }
      if (!forceReplace && isSuspiciousOverwrite(save, previousSave)) {
        await client.query('ROLLBACK');
        transactionStarted = false;
        return sendJson(res, 409, {
          error: 'Save ditahan karena progres terlihat mundur/kosong dibanding data akun sebelumnya.',
          preservedSave: previousSave
        });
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
      if (previousSave && typeof previousSave === 'object') {
        const snapshot = getSaveProgressScore(previousSave) >= getSaveProgressScore(save)
          ? createRecoverySnapshot(previousSave)
          : createRecoverySnapshot(previousSave) || previousSave.recoveryBackup || null;
        if (snapshot) save.recoveryBackup = snapshot;
      }

      await client.query(
        `UPDATE game_players
         SET save = $2::jsonb, google_bonus_claimed = google_bonus_claimed OR $3, last_seen_at = NOW()
         WHERE player_id = $1`,
        [session.id, JSON.stringify(save), googleBonusGranted]
      );
      await client.query('COMMIT');
      transactionStarted = false;
      const clientSave = { ...save };
      delete clientSave.recoveryBackup;
      return sendJson(res, 200, {
        save: clientSave,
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
