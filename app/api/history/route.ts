import { parseUser } from "@/lib/github";
import { history } from "@/lib/db";

export async function GET(req: Request) {
  const login = parseUser(new URL(req.url).searchParams.get("u") ?? "");
  if (!login) return Response.json({ rows: [] });
  try { return Response.json({ rows: await history(login) }); } catch { return Response.json({ rows: [] }); }
}
