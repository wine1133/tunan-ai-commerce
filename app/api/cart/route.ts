import { apiError, getD1, json, requireUser } from "@/lib/auth";
import { ensureSeedData } from "@/lib/seed";

export const dynamic = "force-dynamic";

async function cartFor(userId: string) {
  const result = await getD1()
    .prepare(
      `SELECT ci.id, ci.quantity, p.id AS productId, p.name, p.subtitle, p.price,
              p.original_price AS originalPrice, p.stock, p.image_url AS imageUrl,
              p.tags, p.rating
       FROM cart_items ci JOIN products p ON p.id = ci.product_id
       WHERE ci.user_id = ? ORDER BY ci.created_at DESC`,
    )
    .bind(userId)
    .all();
  return (result.results ?? []).map((row: Record<string, unknown>) => ({
    ...row,
    tags: JSON.parse(String(row.tags ?? "[]")),
  }));
}

export async function GET(request: Request) {
  await ensureSeedData();
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  return json({ ok: true, items: await cartFor(auth.id) });
}

export async function POST(request: Request) {
  await ensureSeedData();
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const body = (await request.json().catch(() => null)) as
    | { productId?: string; quantity?: number }
    | null;
  const productId = body?.productId;
  const quantity = Math.max(1, Math.min(20, Math.floor(body?.quantity ?? 1)));
  if (!productId) return apiError("缺少商品信息");

  const db = getD1();
  const product = await db
    .prepare("SELECT id, stock FROM products WHERE id = ? AND status = 'ACTIVE' LIMIT 1")
    .bind(productId)
    .first<{ id: string; stock: number }>();
  if (!product) return apiError("商品不存在或已下架", 404);

  const existing = await db
    .prepare("SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ? LIMIT 1")
    .bind(auth.id, productId)
    .first<{ id: string; quantity: number }>();

  if (existing) {
    const nextQuantity = Math.min(product.stock, existing.quantity + quantity);
    await db.prepare("UPDATE cart_items SET quantity = ? WHERE id = ?").bind(nextQuantity, existing.id).run();
  } else {
    await db
      .prepare("INSERT INTO cart_items (id, user_id, product_id, quantity) VALUES (?, ?, ?, ?)")
      .bind(crypto.randomUUID(), auth.id, productId, Math.min(quantity, product.stock))
      .run();
  }

  return json({ ok: true, items: await cartFor(auth.id) });
}
