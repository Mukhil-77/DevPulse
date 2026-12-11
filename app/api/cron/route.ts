import { getProfile } from "@/lib/github";
import { save, trackedLogins } from "@/lib/db";

// Vercel Cron calls this daily (see vercel.json) with "Authorization: Bearer $CRON_SECRET".
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new Response("Unauthorized", { status: 401 });
  let ok = 0;
  for (const l of await trackedLogins()) { try { await save(await getProfile(l)); ok++; } catch {} }
  return Response.json({ refreshed: ok });
}
