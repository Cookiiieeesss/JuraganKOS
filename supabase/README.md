# Supabase setup

1. Run `schema.sql` in the Supabase SQL Editor.
2. Configure these Vercel environment variables for Production and Preview:
   - `DATABASE_URL`: the Supabase PostgreSQL session-pooler connection string.
   - `SESSION_SECRET`: a random secret of at least 32 characters.
   - `GOOGLE_CLIENT_ID`: the OAuth web client ID (not its client secret).
3. In Google Cloud Console, add `https://juragan-kos-hazel.vercel.app` and `http://localhost:1001` to the OAuth client's authorized JavaScript origins.
4. Redeploy the Vercel project after setting the variables.
5. For local development, put the same server-only values in an ignored `.env.local` file at the project root and run `.\dev.ps1` so the values are loaded into Vercel's local function runtime. On Windows, Vercel CLI's `EPERM` symlink error can be resolved by enabling Developer Mode in Settings → System → For developers, or by running the terminal as Administrator.

The database connection string and session secret are server-only. Never put either in the HTML, browser storage, or a public environment variable. Guest identities are derived from an HMAC of the request IP; raw IP addresses are not stored.

The signed-in Ranking screen reads each player's saved `kosName`, `economy.money`, `economy.gold`, and `economy.goldMarket.price`. It ranks saved games by cash plus gold valued at that save's in-game price; no additional database migration is needed.
