const TOKEN = process.env.GITHUB_TOKEN;
const hdr = (t?: string): Record<string, string> => ({ Accept: "application/vnd.github+json", ...(t ? { Authorization: `Bearer ${t}` } : {}) });

export function parseUser(input: string): string | null {
  const s = input.trim();
  const m = s.match(/github\.com\/([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))/i) ?? s.match(/^@?([A-Za-z0-9](?:[A-Za-z0-9-]{0,38}))$/);
  return m ? m[1] : null;
}

async function gh(path: string, tok?: string) {
  const res = await fetch("https://api.github.com" + path, { headers: hdr(tok), next: { revalidate: 600 } });
  if (res.status === 404) throw new Error("NOT_FOUND");
  if (res.status === 403 || res.status === 429) throw new Error("RATE_LIMIT");
  if (!res.ok) throw new Error("GitHub returned " + res.status);
  return res.json();
}

const day = (d: Date) => d.toISOString().slice(0, 10);
const wd = (iso: string) => (new Date(iso).getUTCDay() + 6) % 7; // Mon=0

async function heatmap(login: string, events: any[], tok?: string) {
  if (tok) {
    try {
      const res = await fetch("https://api.github.com/graphql", {
        method: "POST", cache: "no-store", headers: { ...hdr(tok), "Content-Type": "application/json" },
        body: JSON.stringify({ query: "query($l:String!){user(login:$l){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}}}", variables: { l: login } }),
      });
      const c = (await res.json()).data?.user?.contributionsCollection?.contributionCalendar;
      if (c) return { source: "year", total: c.totalContributions, days: c.weeks.flatMap((w: any) => w.contributionDays.map((d: any) => ({ date: d.date, count: d.contributionCount }))) };
    } catch {}
  }
  const m = new Map<string, number>();
  for (let i = 181; i >= 0; i--) m.set(day(new Date(Date.now() - i * 864e5)), 0);
  for (const e of events) { const d = e.created_at.slice(0, 10); if (m.has(d)) m.set(d, m.get(d)! + (e.type === "PushEvent" ? e.payload?.size ?? 1 : 1)); }
  const days = [...m].map(([date, count]) => ({ date, count }));
  return { source: "recent", total: days.reduce((a, d) => a + d.count, 0), days };
}

export async function getProfile(login: string, token: string | undefined = TOKEN, self = false) {
  const g = (p: string) => gh(p, token);
  const [u, repos, prSearch, e1, e2, e3] = await Promise.all([
    g(`/users/${login}`),
    g(self ? "/user/repos?per_page=100&sort=pushed&affiliation=owner" : `/users/${login}/repos?per_page=100&sort=pushed`),
    g(`/search/issues?q=author:${login}+type:pr&sort=updated&order=desc&per_page=40`).catch(() => ({ items: [] })),
    g(`/users/${login}/events${self ? "" : "/public"}?per_page=100&page=1`),
    g(`/users/${login}/events${self ? "" : "/public"}?per_page=100&page=2`).catch(() => []),
    g(`/users/${login}/events${self ? "" : "/public"}?per_page=100&page=3`).catch(() => []),
  ]);
  const events: any[] = [...e1, ...e2, ...e3];
  const own = (repos as any[]).filter((r) => !r.fork);

  const repoList = own.map((r) => ({ name: r.name, url: r.html_url, lang: r.language, stars: r.stargazers_count, forks: r.forks_count, desc: r.description, topics: r.topics ?? [], updated: r.pushed_at }));
  const lc = new Map<string, number>();
  own.forEach((r) => r.language && lc.set(r.language, (lc.get(r.language) ?? 0) + 1));
  const langs = [...lc].sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ name, value }));

  const prs = (prSearch.items as any[]).map((p) => ({
    n: p.number, title: p.title, url: p.html_url, repo: p.repository_url.split("/repos/")[1],
    state: p.pull_request?.merged_at ? "Merged" : p.state === "open" ? "Open" : "Closed",
    created: p.created_at, updated: p.updated_at, merged: p.pull_request?.merged_at ?? null, comments: p.comments,
  }));
  const open = prs.filter((p) => p.state === "Open");
  const stale = open.filter((p) => Date.now() - +new Date(p.updated) > 7 * 864e5);
  const merged = prs.filter((p) => p.merged);
  const avgMerge = merged.length ? merged.reduce((a, p) => a + (+new Date(p.merged!) - +new Date(p.created)), 0) / merged.length / 36e5 : null;
  const health = { score: Math.max(0, 100 - stale.length * 12 - (open.length > 10 ? 10 : 0)), open: open.length, stale: stale.map((p) => `#${p.n}`), avgMergeHours: avgMerge };

  const mk = () => Array(7).fill(0);
  const wk = { commits: mk(), prs: mk(), reviews: mk(), comments: mk() };
  const mix = new Map<string, number>(), rc = new Map<string, number>();
  let commits30 = 0, prsOpened = 0;
  const cutoff = Date.now() - 30 * 864e5;
  const active = new Set<string>();
  for (const e of events) {
    const k = e.type === "PushEvent" ? "commits" : e.type === "PullRequestEvent" ? "prs" : e.type === "PullRequestReviewEvent" ? "reviews" : /Comment/.test(e.type) ? "comments" : null;
    const n = e.type === "PushEvent" ? e.payload?.size ?? 1 : 1;
    if (k) (wk as any)[k][wd(e.created_at)] += n;
    mix.set(k ?? "other", (mix.get(k ?? "other") ?? 0) + n);
    if (+new Date(e.created_at) >= cutoff) {
      active.add(e.created_at.slice(0, 10));
      if (e.type === "PushEvent") { commits30 += n; rc.set(e.repo.name, (rc.get(e.repo.name) ?? 0) + n); }
      if (e.type === "PullRequestEvent" && e.payload?.action === "opened") prsOpened++;
    }
  }
  return {
    user: { login: u.login, name: u.name, avatar: u.avatar_url, url: u.html_url, bio: u.bio, location: u.location, company: u.company, followers: u.followers, following: u.following, since: u.created_at, publicRepos: u.public_repos },
    repos: repoList, prs, health, langs, weekday: wk,
    mix: [...mix].sort((a, b) => b[1] - a[1]).map(([name, value]) => ({ name, value })),
    activeRepos: [...rc].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, commits]) => ({ name, commits })),
    heat: await heatmap(login, events, token),
    window: { commits30, activeDays: active.size, prsOpened },
    totals: { stars: own.reduce((a, r) => a + r.stargazers_count, 0), forks: own.reduce((a, r) => a + r.forks_count, 0) },
  };
}
export type Profile = Awaited<ReturnType<typeof getProfile>>;

export function ruleSummary(p: Profile) {
  const top = p.activeRepos[0], lang = p.langs[0]?.name, who = p.user.name ?? p.user.login;
  return [
    p.window.commits30 ? `In the last 30 days ${who} made ${p.window.commits30} public commits on ${p.window.activeDays} active days${top ? `, mostly in ${top.name}` : ""}.` : `No public commits were found for ${p.user.login} in the last 30 days.`,
    lang ? `${lang} is the most-used language across ${p.repos.length} original repositories, which have ${p.totals.stars} stars in total.` : "",
    p.health.open ? `${p.health.open} pull requests are open${p.health.stale.length ? `, and ${p.health.stale.join(", ")} ${p.health.stale.length > 1 ? "have" : "has"} had no update for over a week` : ""}.` : "",
  ].filter(Boolean).join(" ");
}

export async function aiSummary(p: Profile): Promise<string | null> {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST", headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-6", max_tokens: 400,
        system: "Summarize this developer's public GitHub activity in 3-5 plain sentences using only the JSON provided. Describe activity and interests. Do not rate or judge the person. End with one thing worth a closer look.",
        messages: [{ role: "user", content: JSON.stringify({ user: p.user.login, window: p.window, langs: p.langs.slice(0, 5), activeRepos: p.activeRepos, health: p.health, weekday: p.weekday, topRepos: p.repos.slice(0, 5).map((r) => ({ n: r.name, s: r.stars })) }) }],
      }),
    });
    return (await res.json()).content?.find((b: any) => b.type === "text")?.text ?? null;
  } catch { return null; }
}
