"use client";
import { useEffect, useMemo, useState } from "react";
import { Heat, Line, Stack } from "@/components/Charts";
const MK: Record<string, string> = { Stars: "stars", Followers: "followers", "Commits (30d)": "commits30", "Open PRs": "open_prs" };

const LC: Record<string, string> = { TypeScript: "#4a8bf5", JavaScript: "#f0c040", Go: "#2cc4ae", Rust: "#e0803a", Python: "#3b82c4", Shell: "#8a9a2b", Zig: "#c4487a", Java: "#c4487a", "C++": "#7b5cc4", C: "#7b5cc4", Ruby: "#cc3b32", Swift: "#e0803a" };
const col = (l: string | null) => (l && LC[l]) || "#9aa7b0";
const fmt = (n: number) => (n >= 1000 ? (n / 1000).toFixed(1).replace(".0", "") + "k" : String(n));
const ago = (iso: string) => { const h = (Date.now() - +new Date(iso)) / 36e5; return h < 1 ? "just now" : h < 24 ? Math.round(h) + "h ago" : h < 336 ? Math.round(h / 24) + "d ago" : h < 1440 ? Math.round(h / 168) + "w ago" : Math.round(h / 720) + "mo ago"; };
const VIEWS = [["overview", "Overview"], ["repositories", "Repositories"], ["pull-requests", "Pull requests"], ["patterns", "Activity patterns"], ["trends", "Trends"], ["insights", "AI insights"], ["preferences", "Preferences"]];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function Tabs({ v, opts, on }: { v: string; opts: string[]; on: (s: string) => void }) {
  return <div className="tabs" role="group">{opts.map((o) => <button key={o} aria-pressed={v === o} onClick={() => on(o)}>{o}</button>)}</div>;
}

export default function Page() {
  const [input, setInput] = useState(""), [d, setD] = useState<any>(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const [view, setView] = useState("overview"), [rq, setRq] = useState(""), [rl, setRl] = useState("All"), [rs, setRs] = useState("stars");
  const [prF, setPrF] = useState("All"), [prS, setPrS] = useState("updated"), [thm, setThm] = useState("Auto"), [q, setQ] = useState(""), [copied, setCopied] = useState(false);
  const [me, setMe] = useState<string | null>(null), [hist, setHist] = useState<any[]>([]), [metric, setMetric] = useState("Stars"), [saved, setSaved] = useState("");

  const go = (v: string) => { setView(v); history.replaceState(null, "", location.search + "#" + v); window.scrollTo(0, 0); };
  async function lookup(s: string) {
    if (!s.trim()) return;
    setBusy(true); setErr("");
    try {
      const res = await fetch("/api/profile?u=" + encodeURIComponent(s)); const j = await res.json();
      if (!res.ok) throw new Error(j.error);
      setD(j); setInput(j.profile.user.login); history.replaceState(null, "", "?u=" + j.profile.user.login + "#" + view);
    } catch (e: any) { setErr(e.message || "Something went wrong."); setD(null); }
    setBusy(false);
  }
  useEffect(() => {
    const u = new URLSearchParams(location.search).get("u"), h = location.hash.slice(1);
    if (VIEWS.some((v) => v[0] === h)) setView(h);
    try { setThm(localStorage.getItem("dp-theme") || "Auto"); } catch {}
    fetch("/api/me").then((r) => r.json()).then((j) => setMe(j.login)).catch(() => {});
    if (u) { setInput(u); lookup(u); }
  }, []);
  useEffect(() => {
    const r = document.documentElement; thm === "Auto" ? r.removeAttribute("data-theme") : r.setAttribute("data-theme", thm.toLowerCase());
    try { localStorage.setItem("dp-theme", thm); } catch {}
  }, [thm]);

  const p = d?.profile;
  const loadHist = () => p && fetch("/api/history?u=" + p.user.login).then((r) => r.json()).then((j) => setHist(j.rows ?? [])).catch(() => {});
  useEffect(() => { if (view === "trends") loadHist(); }, [view, p?.user.login]);
  const hits = useMemo(() => {
    const s = q.trim().toLowerCase(); if (!s || !p) return [];
    return [
      ...VIEWS.filter((v) => v[1].toLowerCase().includes(s)).map((v) => ({ t: v[1], k: "Page", f: () => go(v[0]) })),
      ...p.repos.filter((r: any) => (r.name + r.topics.join(" ")).toLowerCase().includes(s)).map((r: any) => ({ t: r.name, k: "Repository", f: () => { setRq(r.name); setRl("All"); go("repositories"); } })),
      ...p.prs.filter((x: any) => (`#${x.n} ${x.title}`).toLowerCase().includes(s)).map((x: any) => ({ t: `#${x.n} ${x.title}`, k: "Pull request", f: () => { setPrF("All"); go("pull-requests"); } })),
    ].slice(0, 8);
  }, [q, p]);

  const repos = p ? p.repos.filter((r: any) => (rl === "All" || r.lang === rl) && (!rq || (r.name + (r.desc ?? "") + r.topics.join(" ")).toLowerCase().includes(rq.toLowerCase())))
    .sort((a: any, b: any) => rs === "stars" ? b.stars - a.stars : rs === "forks" ? b.forks - a.forks : rs === "recent" ? +new Date(b.updated) - +new Date(a.updated) : a.name.localeCompare(b.name)) : [];
  const prs = p ? p.prs.filter((x: any) => prF === "All" || x.state === prF).sort((a: any, b: any) => prS === "updated" ? +new Date(b.updated) - +new Date(a.updated) : prS === "comments" ? b.comments - a.comments : b.n - a.n) : [];
  const repoCard = (r: any) => (
    <article className="card repo" key={r.name}>
      <h4><a href={r.url} target="_blank" rel="noreferrer">{r.name}</a></h4>
      <p>{r.desc ?? "No description."}</p>
      <div className="tags">{r.topics.slice(0, 4).map((t: string) => <span className="tag" key={t}>{t}</span>)}</div>
      <div className="meta">{r.lang && <span><i style={{ background: col(r.lang) }} />{r.lang}</span>}<span>★ {fmt(r.stars)}</span><span>⑂ {r.forks}</span><span>Updated {ago(r.updated)}</span></div>
    </article>
  );
  const langTotal = p ? p.langs.reduce((a: number, l: any) => a + l.value, 0) || 1 : 1;
  const C = 2 * Math.PI * 60;
  const wk = p?.weekday;

  return (
    <div className="app">
      <aside>
        <div className="brand"><svg width="26" height="14" viewBox="0 0 26 14" aria-hidden="true"><polyline points="0,8 7,8 10,1 14,13 17,8 26,8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" /></svg><span>DevPulse</span></div>
        <nav aria-label="Main">{VIEWS.map((v) => <button key={v[0]} className="nav" aria-current={view === v[0] ? "page" : undefined} onClick={() => go(v[0])}>{v[1]}{p && v[0] === "repositories" && <b>{p.repos.length}</b>}{p && v[0] === "pull-requests" && <b>{p.health.open}</b>}</button>)}</nav>
        {p && <><p className="sec">Top repositories</p>{p.repos.slice().sort((a: any, b: any) => b.stars - a.stars).slice(0, 3).map((r: any) => <div className="pin" key={r.name}><span><i style={{ background: col(r.lang) }} />{r.name}</span><span>★ {fmt(r.stars)}</span></div>)}<div className="me"><strong>@{p.user.login}</strong>{p.user.name ?? "GitHub user"}</div></>}
      </aside>
      <div>
        <header>
          {p && <div className="srch"><label htmlFor="q" style={{ position: "absolute", left: -9999 }}>Search</label><input id="q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search repositories, pull requests, pages…" autoComplete="off" />
            {q && <div className="dd">{hits.length ? hits.map((h, i) => <button key={i} onClick={() => { h.f(); setQ(""); }}>{h.t}<small>{h.k}</small></button>) : <p className="sub" style={{ padding: ".6rem" }}>No results.</p>}</div>}</div>}
          <form className="ctrl" style={{ flex: 1, maxWidth: 380 }} onSubmit={(e) => { e.preventDefault(); lookup(input); }}>
            <label htmlFor="lu" style={{ position: "absolute", left: -9999 }}>GitHub profile link or username</label>
            <input className="field" id="lu" value={input} onChange={(e) => setInput(e.target.value)} placeholder="https://github.com/username" autoFocus />
            <button className="btn" disabled={busy}>{busy ? "Loading…" : "Analyze"}</button>
          </form>
          {me ? <a className="btn ghost" href="/api/auth/signout">Sign out @{me}</a> : <a className="btn ghost" href="/api/auth/signin?callbackUrl=/">Sign in</a>}
        </header>
        <main>
          {err && <p role="alert" className="note bad">{err}</p>}
          {!p && !busy && <section className="empty"><h1>Paste a GitHub profile. See the developer behind it.</h1><p>Repositories, pull requests, activity patterns and a written summary from public GitHub data. No sign-in needed.</p>
            <p className="try">Try {["torvalds", "gaearon", "tj"].map((u) => <button key={u} onClick={() => { setInput(u); lookup(u); }}>{u}</button>)}</p></section>}
          {busy && !p && <p className="sub">Reading GitHub…</p>}

          {p && view === "overview" && <>
            <div className="ph"><div><h1>{p.user.name ?? p.user.login}</h1><p>{p.user.bio ?? `@${p.user.login}`}{p.user.location ? ` · ${p.user.location}` : ""} · {fmt(p.user.followers)} followers · on GitHub since {new Date(p.user.since).getFullYear()}</p></div></div>
            <div className="stats">
              <div className="stat"><span>{p.heat.source === "year" ? "Contributions, past year" : "Activity, last 26 weeks"}</span><strong>{fmt(p.heat.total)}</strong></div>
              <div className="stat"><span>Commits, 30 days</span><strong>{fmt(p.window.commits30)}</strong><small>{p.window.activeDays} active days</small></div>
              <div className="stat"><span>Open pull requests</span><strong>{p.health.open}</strong><small className={p.health.stale.length ? "w" : "up"}>{p.health.stale.length} stale</small></div>
              <div className="stat"><span>Stars earned</span><strong>{fmt(p.totals.stars)}</strong><small>{fmt(p.totals.forks)} forks</small></div>
            </div>
            <div className="g2">
              <section className="card"><h3>{fmt(p.heat.total)} {p.heat.source === "year" ? "contributions in the past year" : "events in the last 26 weeks"}</h3><p className="sub">{p.heat.source === "year" ? "Hover a square for the count." : "From GitHub’s public events feed, which only reaches back about 300 events. Add GITHUB_TOKEN for the full year."}</p><Heat days={p.heat.days} /></section>
              <section className="card"><h3>Language footprint</h3><p className="sub">{p.repos.length} original repositories</p>
                <div className="lb">{p.langs.map((l: any) => <div key={l.name} style={{ width: `${(l.value / langTotal) * 100}%`, background: col(l.name) }} />)}</div>
                {p.langs.slice(0, 7).map((l: any) => <div className="ll" key={l.name}><i style={{ background: col(l.name) }} />{l.name}<span>{l.value} · {Math.round((l.value / langTotal) * 100)}%</span></div>)}</section>
            </div>
            <div className="ph"><h3>Top repositories</h3><a href="#repositories" onClick={(e) => { e.preventDefault(); go("repositories"); }}>All repositories</a></div>
            <div className="g3">{p.repos.slice().sort((a: any, b: any) => b.stars - a.stars).slice(0, 3).map(repoCard)}</div>
            <section className="card"><h3>Most active repositories</h3><p className="sub">Commits in the last 30 days</p>{p.activeRepos.length ? p.activeRepos.map((r: any) => <div className="ll" key={r.name}><a href={`https://github.com/${r.name}`} target="_blank" rel="noreferrer">{r.name}</a><span>{r.commits} commits</span></div>) : <p className="sub">No recent public pushes.</p>}</section>
          </>}

          {p && view === "repositories" && <>
            <div className="ph"><div><h1>Repositories</h1><p>{repos.length} of {p.repos.length} shown</p></div></div>
            <div className="ctrl"><input className="field" aria-label="Filter" placeholder="Filter by name, topic or description" value={rq} onChange={(e) => setRq(e.target.value)} />
              <select className="field" aria-label="Language" value={rl} onChange={(e) => setRl(e.target.value)}><option>All</option>{p.langs.map((l: any) => <option key={l.name}>{l.name}</option>)}</select>
              <select className="field" aria-label="Sort" value={rs} onChange={(e) => setRs(e.target.value)}><option value="stars">Most stars</option><option value="forks">Most forks</option><option value="recent">Recently pushed</option><option value="name">Name</option></select></div>
            {repos.length ? <div className="g3">{repos.map(repoCard)}</div> : <p className="sub">No repositories match.</p>}
          </>}

          {p && view === "pull-requests" && <>
            <div className="ph"><div><h1>Pull requests</h1><p>Authored by @{p.user.login}, most recent 40 across public repositories.</p></div></div>
            <div className="stats"><div className="stat"><span>Open</span><strong>{p.health.open}</strong></div><div className="stat"><span>Merged</span><strong>{p.prs.filter((x: any) => x.state === "Merged").length}</strong></div><div className="stat"><span>Avg time to merge</span><strong>{p.health.avgMergeHours == null ? "n/a" : p.health.avgMergeHours < 48 ? Math.round(p.health.avgMergeHours) + "h" : Math.round(p.health.avgMergeHours / 24) + "d"}</strong></div></div>
            <div className="g2">
              <section className="card"><div className="ph"><Tabs v={prF} opts={["All", "Open", "Merged", "Closed"]} on={setPrF} /><label>Sort <select className="field" style={{ width: "auto" }} value={prS} onChange={(e) => setPrS(e.target.value)}><option value="updated">Recently updated</option><option value="comments">Most comments</option><option value="number">Number</option></select></label></div>
                <div className="scroll"><table><thead><tr><th>#</th><th>Title</th><th>State</th><th>Comments</th><th>Updated</th></tr></thead><tbody>
                  {prs.map((x: any) => <tr key={x.repo + x.n}><td>#{x.n}</td><td><a href={x.url} target="_blank" rel="noreferrer">{x.title}</a><br /><small className="sub">{x.repo}</small></td><td><span className={"pill " + x.state}>{x.state}</span></td><td>{x.comments}</td><td>{ago(x.updated)}</td></tr>)}
                  {!prs.length && <tr><td colSpan={5} className="sub">No pull requests in this state.</td></tr>}</tbody></table></div></section>
              <section className="card"><h3>PR health</h3><p className="sub">Starts at 100. Each open PR with no update for 7+ days costs 12 points.</p>
                <div className="ring"><svg width="150" height="150" viewBox="0 0 150 150" role="img" aria-label={`Health score ${p.health.score} of 100`}><circle cx="75" cy="75" r="60" fill="none" stroke="var(--line)" strokeWidth="12" /><circle cx="75" cy="75" r="60" fill="none" stroke={p.health.score > 70 ? "var(--ok)" : "var(--warn)"} strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(C * p.health.score) / 100} ${C}`} transform="rotate(-90 75 75)" /></svg><div><strong>{p.health.score}</strong>of 100</div></div>
                <ul className="ck"><li>{p.health.open} open pull requests</li><li className={p.health.stale.length ? "w" : "up"}>{p.health.stale.length ? `● Stale: ${p.health.stale.join(", ")}` : "✓ Nothing stale"}</li></ul></section>
            </div>
          </>}

          {p && view === "patterns" && <>
            <div className="ph"><div><h1>Activity patterns</h1><p>Based on the latest public events (about 300). Weekdays use UTC.</p></div></div>
            <div className="g22">
              <section className="card"><h3>Commits by weekday</h3><p className="sub">Which days code gets pushed</p><Stack colors={["#5fc518"]} rows={DAYS.map((l, i) => ({ l, v: [wk.commits[i]] }))} /></section>
              <section className="card"><h3>Focus breakdown</h3><p className="sub">Events per weekday by type</p><Stack colors={["#5fc518", "#8b5cf6", "#3b82f6", "#fbbf24"]} rows={DAYS.map((l, i) => ({ l, v: [wk.commits[i], wk.prs[i], wk.reviews[i], wk.comments[i]] }))} />
                <div className="leg"><span><i style={{ background: "#5fc518" }} />Commits</span><span><i style={{ background: "#8b5cf6" }} />Pull requests</span><span><i style={{ background: "#3b82f6" }} />Reviews</span><span><i style={{ background: "#fbbf24" }} />Comments</span></div></section>
            </div>
            <section className="card"><h3>What they do on GitHub</h3><p className="sub">All events in the sample</p>{p.mix.map((m: any) => <div className="ll" key={m.name}>{m.name}<span>{m.value}</span></div>)}</section>
          </>}

          {p && view === "trends" && <>
            <div className="ph"><div><h1>Trends</h1><p>Daily snapshots of public numbers for @{p.user.login}.</p></div>
              {me && me.toLowerCase() === p.user.login.toLowerCase() && <button className="btn" onClick={async () => { setSaved("Saving…"); const r = await fetch("/api/snapshot", { method: "POST" }); setSaved(r.ok ? "Snapshot saved." : "Could not save. Check DATABASE_URL."); loadHist(); }}>Save snapshot now</button>}</div>
            {saved && <p className="note">{saved}</p>}
            {!me && <p className="note">Sign in as this GitHub user to start tracking. A daily job then records stars, followers, commits and open PRs. Signing in also shows your private repositories.</p>}
            <section className="card"><Tabs v={metric} opts={Object.keys(MK)} on={setMetric} />
              <div style={{ marginTop: "1rem" }}>{hist.length > 1 ? <Line pts={hist.map((h: any) => ({ x: h.day, y: h[MK[metric]] }))} /> : <p className="sub">A trend needs at least two daily snapshots. {hist.length} saved so far.</p>}</div></section>
          </>}

          {p && view === "insights" && <>
            <div className="ph"><div><h1>AI insights</h1><p>A plain-language read of public activity. It describes work, not performance.</p></div></div>
            <section className="card"><div className="out">{d.summary}</div>
              <p className="sub" style={{ marginTop: ".8rem" }}>{d.summarySource === "ai" ? "Written by an AI model from public GitHub data." : "Generated from simple rules. Set ANTHROPIC_API_KEY for AI summaries."} Private work does not appear.</p>
              <button className="btn ghost" onClick={() => { navigator.clipboard?.writeText(d.summary); setCopied(true); setTimeout(() => setCopied(false), 1200); }}>{copied ? "Copied" : "Copy"}</button></section>
          </>}

          {view === "preferences" && <>
            <div className="ph"><div><h1>Preferences</h1></div></div>
            <section className="card"><h3>Appearance</h3><p className="sub">Choose how DevPulse looks.</p><Tabs v={thm} opts={["Auto", "Light", "Dark"]} on={setThm} /></section>
            <section className="card"><h3>Data sources</h3><p className="sub">Public GitHub REST API. With GITHUB_TOKEN set on the server, the heatmap covers the full past year and rate limits rise to 5,000 requests per hour.</p></section>
          </>}
        </main>
      </div>
    </div>
  );
}
