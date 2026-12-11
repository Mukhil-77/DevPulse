import { aiSummary, getProfile, parseUser, ruleSummary } from "@/lib/github";

export async function GET(req: Request) {
  const input = new URL(req.url).searchParams.get("u") ?? "";
  const username = parseUser(input);
  if (!username) return Response.json({ error: "Enter a GitHub profile link like https://github.com/torvalds, or just a username." }, { status: 400 });
  try {
    const profile = await getProfile(username);
    const ai = await aiSummary(profile);
    return Response.json({ profile, summary: ai ?? ruleSummary(profile), summarySource: ai ? "ai" : "rules" });
  } catch (e: any) {
    if (e.message === "NOT_FOUND") return Response.json({ error: `No GitHub user named "${username}". Check the spelling and try again.` }, { status: 404 });
    if (e.message === "RATE_LIMIT") return Response.json({ error: "GitHub's request limit was reached. Wait a few minutes, or set GITHUB_TOKEN to raise the limit." }, { status: 429 });
    return Response.json({ error: "Could not reach GitHub. Try again." }, { status: 502 });
  }
}
