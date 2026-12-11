# DevPulse

Paste a GitHub profile link and explore the developer in a multi-view dashboard: overview with contribution heatmap and
language footprint, repositories (filter/sort), pull requests with a health score, activity patterns by weekday,
an AI/rule-based summary, and theme preferences. Next.js 14 (App Router). No sign-in, no database.

    npm install
    cp .env.example .env.local   # optional keys
    npm run dev                  # http://localhost:3000/?u=torvalds

Deploy: push to GitHub, import in Vercel, add the same env vars.

Notes
- Public data only. Without GITHUB_TOKEN: 60 requests/hour per IP (a lookup uses 6) and the heatmap uses the last ~300 public events.
- With GITHUB_TOKEN (no scopes needed): full-year contribution heatmap via GraphQL, higher limits.
- Team analytics, history snapshots and webhooks need sign-in and a database; they are not included.

## Sign-in and trends (optional)
1. Create a GitHub OAuth app. Callback URL: `http://localhost:3000/api/auth/callback/github` (and your Vercel URL when deployed).
2. Create a free Neon Postgres database and set `DATABASE_URL`.
3. Set `AUTH_SECRET`, `AUTH_GITHUB_ID`, `AUTH_GITHUB_SECRET`, `CRON_SECRET` (see `.env.example`).
4. Sign in, open your own profile, go to Trends and press "Save snapshot now". `vercel.json` then refreshes every tracked profile daily.

Signing in as yourself also lists your private repositories (the OAuth scope is `read:user repo`). Snapshots store only public numbers.
