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
