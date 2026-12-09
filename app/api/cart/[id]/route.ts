import { apiError, getD1, json, requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { quantity?: number } | null;
  const quantity = Math.floor(body?.quantity ?? 0);
  const db = getD1();
  if (quantity <= 0) {
    await db.prepare("DELETE FROM cart_items WHERE id = ? AND user_id = ?").bind(id, auth.id).run();
    return json({ ok: true });
  }
  const row = await db
    .prepare(
      `SELECT ci.id, p.stock FROM cart_items ci JOIN products p ON p.id = ci.product_id
       WHERE ci.id = ? AND ci.user_id = ? LIMIT 1`,
    )
    .bind(id, auth.id)
    .first<{ id: string; stock: number }>();
  if (!row) return apiError("购物车商品不存在", 404);
  await db
    .prepare("UPDATE cart_items SET quantity = ? WHERE id = ? AND user_id = ?")
    .bind(Math.min(quantity, row.stock), id, auth.id)
    .run();
  return json({ ok: true });
}

export async function DELETE(request: Request, context: Context) {
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
  await getD1().prepare("DELETE FROM cart_items WHERE id = ? AND user_id = ?").bind(id, auth.id).run();
  return json({ ok: true });
}
