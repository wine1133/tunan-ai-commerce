import { clearSessionCookie, destroySession, json } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  await destroySession(request);
  return json({ ok: true }, { headers: { "Set-Cookie": clearSessionCookie(new URL(request.url).protocol === "https:") } });
}

