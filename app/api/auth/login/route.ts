import { apiError, createSession, getSessionUser, json, sessionCookie } from "@/lib/auth";
import { ensureSeedData } from "@/lib/seed";

export const dynamic = "force-dynamic";

type LoginRow = {
  id: string;
  username: string;
  displayName: string;
  email: string | null;
  passwordHash: string;
  role: "USER" | "ADMIN";
  avatarUrl: string | null;
};

export async function POST(request: Request) {
  await ensureSeedData();
  const body = (await request.json().catch(() => null)) as { username?: string; password?: string } | null;
  const username = body?.username?.trim();
  const password = body?.password ?? "";
  if (!username || !password) return apiError("请输入账号和密码");

  const row = await (await import("@/lib/auth")).getD1()
    .prepare(
      `SELECT id, username, display_name AS displayName, email, password_hash AS passwordHash,
              role, avatar_url AS avatarUrl FROM users WHERE username = ? LIMIT 1`,
    )
    .bind(username)
    .first<LoginRow>();
  if (!row) return apiError("账号或密码不正确", 401);

  const { verifyPassword } = await import("@/lib/auth");
  if (!(await verifyPassword(password, row.passwordHash))) {
    return apiError("账号或密码不正确", 401);
  }

  const session = await createSession(row.id);
  const user = {
    id: row.id,
    username: row.username,
    displayName: row.displayName,
    email: row.email,
    role: row.role,
    avatarUrl: row.avatarUrl,
  };
  return json(
    { ok: true, user },
    { headers: { "Set-Cookie": sessionCookie(session.token, session.maxAge, new URL(request.url).protocol === "https:") } },
  );
}


