import { apiError, getD1, json, requireUser } from "@/lib/auth";
import { ensureSeedData } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  await ensureSeedData();
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const body = (await request.json().catch(() => null)) as
    | { productId?: string; rating?: number; content?: string }
    | null;
  const productId = body?.productId;
  const rating = Math.max(1, Math.min(5, Math.floor(body?.rating ?? 5)));
  const content = body?.content?.trim();
  if (!productId || !content || content.length < 4) return apiError("请写下至少 4 个字的真实体验");
  if (content.length > 300) return apiError("评价最多 300 个字");

  const db = getD1();
  const product = await db.prepare("SELECT id FROM products WHERE id = ? LIMIT 1").bind(productId).first();
  if (!product) return apiError("商品不存在", 404);
  await db
    .prepare(
      "INSERT INTO reviews (id, product_id, user_id, user_name, rating, content, tags, status) VALUES (?, ?, ?, ?, ?, ?, '[]', 'APPROVED')",
    )
    .bind(crypto.randomUUID(), productId, auth.id, auth.displayName, rating, content)
    .run();
  await db
    .prepare(
      `UPDATE products SET
         review_count = (SELECT COUNT(*) FROM reviews WHERE product_id = products.id AND status = 'APPROVED'),
         rating = (SELECT ROUND(AVG(rating), 1) FROM reviews WHERE product_id = products.id AND status = 'APPROVED')
       WHERE id = ?`,
    )
    .bind(productId)
    .run();
  return json({ ok: true });
}
