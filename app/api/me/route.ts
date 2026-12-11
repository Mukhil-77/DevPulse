import { auth } from "@/auth";
export async function GET() {
  let s: any = null;
  try { s = await auth(); } catch {}
  return Response.json({ login: s?.login ?? null });
}
