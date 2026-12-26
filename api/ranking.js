const { applyAppCors, getPool, getRequestSession, sendJson } = require('./_lib');

const MAX_SAFE_SCORE = 9007199254740991;
const STARTING_CASH = 25000000;

function readSafeInteger(value, field) {
  const number = Number(value);
  if (!Number.isSafeInteger(number)) throw new Error(`Nilai ${field} ranking tidak valid.`);
  return number;
}

module.exports = async function handler(req, res) {
  try {
    applyAppCors(req, res);
    if (req.method === 'OPTIONS') return sendJson(res, 204, {});
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return sendJson(res, 405, { error: 'Metode tidak didukung.' });
    }
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

    const session = await getRequestSession(req);
    if (!session) return sendJson(res, 401, { error: 'Sesi akun tidak ditemukan. Masuk kembali.' });
    if (session.provider !== 'google') {
      return sendJson(res, 403, { error: 'Ranking hanya tersedia untuk akun Google.' });
    }

    const result = await getPool().query(
      `WITH player_assets AS (
         SELECT
           player_id,
           COALESCE(NULLIF(BTRIM(save->>'kosName'), ''), 'KOS TANPA NAMA') AS kos_name,
           CASE
             WHEN jsonb_typeof(save->'economy'->'money') = 'number'
               AND save->'economy'->>'money' ~ '^-?[0-9]{1,16}$'
             THEN GREATEST(
               -${MAX_SAFE_SCORE}::bigint,
               LEAST((save->'economy'->>'money')::bigint, ${MAX_SAFE_SCORE}::bigint)
             )
             ELSE 0
           END AS money,
           CASE
             WHEN jsonb_typeof(save->'economy'->'gold') = 'number'
               AND save->'economy'->>'gold' ~ '^[0-9]{1,16}$'
             THEN LEAST((save->'economy'->>'gold')::bigint, ${MAX_SAFE_SCORE}::bigint)
             ELSE 0
           END AS gold,
           CASE
             WHEN jsonb_typeof(save->'economy'->'goldMarket'->'price') = 'number'
               AND save->'economy'->'goldMarket'->>'price' ~ '^[0-9]{6,7}$'
             THEN CASE
               WHEN (save->'economy'->'goldMarket'->>'price')::bigint BETWEEN 900000 AND 3000000
               THEN (save->'economy'->'goldMarket'->>'price')::bigint
               ELSE 1500000
             END
             ELSE 1500000
           END AS gold_price
         FROM game_players
         WHERE save IS NOT NULL
           AND jsonb_typeof(save) = 'object'
           AND jsonb_typeof(save->'economy') = 'object'
       ),
       scored_players AS (
         SELECT
           player_id,
           kos_name,
           money,
           gold,
           gold_price,
           LEAST(
             GREATEST(money::numeric + gold::numeric * gold_price::numeric - ${STARTING_CASH}::numeric, 0),
             ${MAX_SAFE_SCORE}::numeric
           ) AS total_wealth
         FROM player_assets
       ),
       ranked_players AS (
         SELECT
           scored_players.*,
           ROW_NUMBER() OVER (
             ORDER BY total_wealth DESC,
               LOWER(kos_name) ASC,
               player_id ASC
           ) AS player_rank
         FROM scored_players
       )
       SELECT player_id, kos_name, money, gold, gold_price, player_rank, total_wealth
       FROM ranked_players
       WHERE player_rank <= 50
       ORDER BY player_rank ASC
       LIMIT 50`,
      []
    );

    const players = result.rows.map((row) => ({
      rank: readSafeInteger(row.player_rank, 'peringkat'),
      kosName: String(row.kos_name || 'KOS TANPA NAMA').slice(0, 60),
      money: readSafeInteger(row.money, 'kas'),
      gold: readSafeInteger(row.gold, 'emas'),
      goldPrice: readSafeInteger(row.gold_price, 'harga emas'),
      totalWealth: readSafeInteger(row.total_wealth, 'total kekayaan'),
      isMe: row.player_id === session.id
    }));

    return sendJson(res, 200, { players });
  } catch (err) {
    console.error('Ranking API gagal:', err);
    return sendJson(res, err?.statusCode || 500, {
      error: err?.message || 'Ranking gagal dimuat.'
    });
  }
};
