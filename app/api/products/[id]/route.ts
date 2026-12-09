import { apiError, getD1, json } from "@/lib/auth";
import { ensureSeedData } from "@/lib/seed";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  await ensureSeedData();
  const { id } = await context.params;
  const db = getD1();
  const product = await db
    .prepare(
      `SELECT p.*, c.name AS categoryName, c.slug AS categorySlug,
              pr.title AS promotionTitle, pr.badge AS promotionBadge, pr.discount_text AS promotionDiscount
       FROM products p JOIN categories c ON c.id = p.category_id
       LEFT JOIN promotions pr ON pr.product_id = p.id AND pr.is_active = 1
       WHERE p.id = ? LIMIT 1`,
    )
    .bind(id)
    .first<Record<string, unknown>>();
  if (!product) return apiError("商品不存在", 404);

  const [reviewResult, knowledgeResult] = await Promise.all([
    db
      .prepare(
        `SELECT id, user_name AS userName, rating, content, tags, created_at AS createdAt
         FROM reviews WHERE product_id = ? AND status = 'APPROVED'
         ORDER BY created_at DESC LIMIT 8`,
      )
      .bind(id)
      .all(),
    db
      .prepare("SELECT id, kind, title, content FROM knowledge WHERE product_id = ? LIMIT 8")
      .bind(id)
      .all(),
  ]);

  return json({
    ok: true,
    product: {
      ...product,
      categoryId: product.category_id,
      originalPrice: product.original_price,
      reviewCount: product.review_count,
      salesCount: product.sales_count,
      imageUrl: product.image_url,
      tags: JSON.parse(String(product.tags ?? "[]")),
      specs: JSON.parse(String(product.specs ?? "{}")),
    },
    reviews: (reviewResult.results ?? []).map((row: Record<string, unknown>) => ({
      ...row,
      tags: JSON.parse(String(row.tags ?? "[]")),
    })),
    knowledge: knowledgeResult.results ?? [],
  });
}
