# Supabase setup

1. Run `schema.sql` in the Supabase SQL Editor.
2. Configure these Vercel environment variables for Production and Preview:
   - `DATABASE_URL`: the Supabase PostgreSQL session-pooler connection string.
   - `DATABASE_SSL_CA`: the Supabase root certificate in PEM format, downloaded from Database Settings. Keep it server-only.
   - `SESSION_SECRET`: a random secret of at least 32 characters.
   - `GOOGLE_CLIENT_ID`: the OAuth web client ID (not its client secret).
3. In Google Cloud Console, add `https://juragan-kos-hazel.vercel.app` and `http://localhost:1001` to the OAuth client's authorized JavaScript origins.
4. Redeploy the Vercel project after setting the variables.
5. Run `npm install` and `\.\dev.ps1` for local UI development on port 1001. The Vite server proxies `/api` calls to the production Vercel deployment, so account actions and game saves made locally are stored in the production database. Do not use it for test writes to production accounts.

The database connection string and session secret are server-only. Never put either in the HTML, browser storage, or a public environment variable. Guest identities are derived from an HMAC of the request IP; raw IP addresses are not stored.

The signed-in Ranking screen reads each player's saved `kosName`, `economy.money`, `economy.gold`, and `economy.goldMarket.price`. It ranks saved games by cash plus gold valued at that save's in-game price; no additional database migration is needed.
