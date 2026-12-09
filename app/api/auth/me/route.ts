import { getSessionUser, json } from "@/lib/auth";
import { ensureSeedData } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await ensureSeedData();
  const user = await getSessionUser(request);
  return json({ ok: true, user });
}
