import { apiError, createSession, getD1, hashPassword, json, sessionCookie } from "@/lib/auth";
import { ensureSeedData } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  await ensureSeedData();
  const body = (await request.json().catch(() => null)) as
    | { username?: string; displayName?: string; password?: string }
    | null;
  const username = body?.username?.trim();
  const displayName = body?.displayName?.trim() || username;
  const password = body?.password ?? "";
  if (!username || username.length < 3 || username.length > 24) {
    return apiError("账号需为 3-24 个字符");
  }
  if (!/^[a-zA-Z0-9_\u4e00-\u9fa5]+$/.test(username)) {
    return apiError("账号仅支持中文、字母、数字和下划线");
  }
  if (password.length < 6) return apiError("密码至少需要 6 位");

  const db = getD1();
  const exists = await db.prepare("SELECT id FROM users WHERE username = ? LIMIT 1").bind(username).first();
  if (exists) return apiError("这个账号已经被使用", 409);

  const id = crypto.randomUUID();
  await db
    .prepare(
      "INSERT INTO users (id, username, display_name, password_hash, role) VALUES (?, ?, ?, ?, 'USER')",
    )
    .bind(id, username, displayName, await hashPassword(password))
    .run();

  const session = await createSession(id);
  return json(
    {
      ok: true,
      user: { id, username, displayName, email: null, role: "USER", avatarUrl: null },
    },
    { headers: { "Set-Cookie": sessionCookie(session.token, session.maxAge, new URL(request.url).protocol === "https:") } },
  );
}

