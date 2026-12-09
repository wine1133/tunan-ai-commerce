import { apiError, getD1, json, requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as
    | { stock?: number; price?: number; status?: string }
    | null;
  if (!body) return apiError("没有需要更新的字段");
  const db = getD1();
  const current = await db.prepare("SELECT id FROM products WHERE id = ? LIMIT 1").bind(id).first();
  if (!current) return apiError("商品不存在", 404);

  const fields: string[] = [];
  const values: unknown[] = [];
  if (Number.isInteger(body.stock) && Number(body.stock) >= 0) {
    fields.push("stock = ?");
    values.push(Math.floor(Number(body.stock)));
  }
  if (Number.isInteger(body.price) && Number(body.price) > 0) {
    fields.push("price = ?");
    values.push(Math.floor(Number(body.price)));
  }
  if (body.status && ["ACTIVE", "INACTIVE"].includes(body.status)) {
    fields.push("status = ?");
    values.push(body.status);
  }
  if (fields.length === 0) return apiError("没有可更新的有效字段");
  await db.prepare(`UPDATE products SET ${fields.join(", ")} WHERE id = ?`).bind(...values, id).run();
  return json({ ok: true });
}
