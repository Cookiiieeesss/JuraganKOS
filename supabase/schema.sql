CREATE TABLE IF NOT EXISTS game_players (
  player_id TEXT PRIMARY KEY,
  provider TEXT NOT NULL CHECK (provider IN ('guest', 'google')),
  display_name TEXT NOT NULL,
  email TEXT,
  save JSONB,
  google_bonus_claimed BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS game_players_last_seen_at_idx
  ON game_players (last_seen_at DESC);
