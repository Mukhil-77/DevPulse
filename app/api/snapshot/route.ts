import { auth } from "@/auth";
import { getProfile } from "@/lib/github";
import { save } from "@/lib/db";

export async function POST() {
  let s: any = null;
  try { s = await auth(); } catch {}
  if (!s?.login) return new Response("Sign in first", { status: 401 });
  try { await save(await getProfile(s.login)); return Response.json({ ok: true }); }
  catch { return new Response("Could not save snapshot", { status: 500 }); }
}
