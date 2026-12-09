import { env } from "cloudflare:workers";

export type SessionUser = {
  id: string;
  username: string;
  displayName: string;
  email: string | null;
  role: "USER" | "ADMIN";
  avatarUrl: string | null;
};

export const SESSION_COOKIE = "tunan_session";
const SESSION_DAYS = 14;

export function getD1(): D1Database {
  if (!env.DB) {
    throw new Error("D1 binding DB is unavailable");
  }
  return env.DB;
}

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

export async function sha256(value: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}

export async function hashPassword(password: string, salt = crypto.randomUUID()): Promise<string> {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: new TextEncoder().encode(salt),
      iterations: 100_000,
      hash: "SHA-256",
    },
    keyMaterial,
    256,
  );
  return `${salt}$${toHex(bits)}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [salt] = stored.split("$");
  if (!salt) return false;
  const candidate = await hashPassword(password, salt);
  return candidate === stored;
}

export function parseCookies(request: Request): Record<string, string> {
  const header = request.headers.get("cookie") ?? "";
  return Object.fromEntries(
    header
      .split(";")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => {
        const index = part.indexOf("=");
        return [part.slice(0, index), decodeURIComponent(part.slice(index + 1))];
      }),
  );
}

export async function createSession(userId: string): Promise<{ token: string; maxAge: number }> {
  const db = getD1();
  const token = toHex(crypto.getRandomValues(new Uint8Array(32)).buffer);
  const tokenHash = await sha256(token);
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  const expiresAt = Math.floor(Date.now() / 1000) + maxAge;
  await db
    .prepare("INSERT INTO sessions (id, user_id, token_hash, expires_at) VALUES (?, ?, ?, ?)")
    .bind(crypto.randomUUID(), userId, tokenHash, expiresAt)
    .run();
  return { token, maxAge };
}

export function sessionCookie(token: string, maxAge: number, secure = true): string {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax;${secure ? " Secure;" : ""} Max-Age=${maxAge}`;
}

export function clearSessionCookie(secure = true): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax;${secure ? " Secure;" : ""} Max-Age=0`;
}

export async function getSessionUser(request: Request): Promise<SessionUser | null> {
  const token = parseCookies(request)[SESSION_COOKIE];
  if (!token) return null;
  const tokenHash = await sha256(token);
  const now = Math.floor(Date.now() / 1000);
  const db = getD1();
  const row = await db
    .prepare(
      `SELECT u.id, u.username, u.display_name AS displayName, u.email, u.role, u.avatar_url AS avatarUrl
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ? LIMIT 1`,
    )
    .bind(tokenHash, now)
    .first<SessionUser>();
  return row ?? null;
}

export async function destroySession(request: Request): Promise<void> {
  const token = parseCookies(request)[SESSION_COOKIE];
  if (!token) return;
  const tokenHash = await sha256(token);
  await getD1().prepare("DELETE FROM sessions WHERE token_hash = ?").bind(tokenHash).run();
}

export function json(data: unknown, init: ResponseInit = {}): Response {
  const headers = new Headers(init.headers);
  headers.set("content-type", "application/json; charset=utf-8");
  return new Response(JSON.stringify(data), { ...init, headers });
}

export function apiError(message: string, status = 400): Response {
  return json({ ok: false, message }, { status });
}

export async function requireUser(request: Request): Promise<SessionUser | Response> {
  const user = await getSessionUser(request);
  return user ?? apiError("请先登录后再继续", 401);
}

export async function requireAdmin(request: Request): Promise<SessionUser | Response> {
  const user = await getSessionUser(request);
  if (!user) return apiError("请先登录管理员账号", 401);
  if (user.role !== "ADMIN") return apiError("当前账号没有运营后台权限", 403);
  return user;
}



