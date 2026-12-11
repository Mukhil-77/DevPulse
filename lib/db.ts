import { neon } from "@neondatabase/serverless";
import type { Profile } from "@/lib/github";

const sql = () => neon(process.env.DATABASE_URL!);

export async function ensure() {
  await sql()`CREATE TABLE IF NOT EXISTS snapshots (login text NOT NULL, day date NOT NULL, stars int, followers int, commits30 int, open_prs int, PRIMARY KEY (login, day))`;
}
export async function save(p: Profile) {
  await ensure();
  await sql()`INSERT INTO snapshots (login, day, stars, followers, commits30, open_prs)
    VALUES (${p.user.login.toLowerCase()}, current_date, ${p.totals.stars}, ${p.user.followers}, ${p.window.commits30}, ${p.health.open})
    ON CONFLICT (login, day) DO UPDATE SET stars = EXCLUDED.stars, followers = EXCLUDED.followers, commits30 = EXCLUDED.commits30, open_prs = EXCLUDED.open_prs`;
}
export async function history(login: string) {
  await ensure();
  return sql()`SELECT day::text AS day, stars, followers, commits30, open_prs FROM snapshots WHERE login = ${login.toLowerCase()} ORDER BY day LIMIT 365`;
}
export async function trackedLogins(): Promise<string[]> {
  await ensure();
  return (await sql()`SELECT DISTINCT login FROM snapshots LIMIT 25`).map((r: any) => r.login);
}
