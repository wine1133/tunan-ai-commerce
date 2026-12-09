import { json, getD1 } from "@/lib/auth";
import { ensureSeedData } from "@/lib/seed";

export const dynamic = "force-dynamic";

type ProductRow = {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  categoryId: string;
  categoryName: string;
  price: number;
  originalPrice: number | null;
  stock: number;
  rating: number;
  reviewCount: number;
  salesCount: number;
  imageUrl: string;
  tags: string;
  specs: string;
  promotionTitle: string | null;
  promotionBadge: string | null;
  promotionDiscount: string | null;
};

export async function GET() {
  try {
  await ensureSeedData();
  const db = getD1();
  const [categoriesResult, productsResult, stats] = await Promise.all([
    db
      .prepare("SELECT id, name, slug, icon, description FROM categories ORDER BY sort_order ASC")
      .all(),
    db
      .prepare(
        `SELECT p.id, p.name, p.subtitle, p.description, p.category_id AS categoryId,
                c.name AS categoryName, p.price, p.original_price AS originalPrice,
                p.stock, p.rating, p.review_count AS reviewCount, p.sales_count AS salesCount,
                p.image_url AS imageUrl, p.tags, p.specs,
                pr.title AS promotionTitle, pr.badge AS promotionBadge, pr.discount_text AS promotionDiscount
         FROM products p
         JOIN categories c ON c.id = p.category_id
         LEFT JOIN promotions pr ON pr.product_id = p.id AND pr.is_active = 1
         WHERE p.status = 'ACTIVE'
         ORDER BY p.sales_count DESC`,
      )
      .all<ProductRow>(),
    db
      .prepare(
        `SELECT
           (SELECT COUNT(*) FROM products WHERE status = 'ACTIVE') AS productCount,
           (SELECT COUNT(*) FROM reviews WHERE status = 'APPROVED') AS reviewCount,
           (SELECT COUNT(*) FROM ai_runs) AS aiRunCount,
           (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE status != 'CANCELLED') AS gmv`,
      )
      .first(),
  ]);

  const products = (productsResult.results ?? []).map((row) => ({
    ...row,
    tags: JSON.parse(row.tags || "[]"),
    specs: JSON.parse(row.specs || "{}"),
  }));

  return json({
    ok: true,
    categories: categoriesResult.results ?? [],
    products,
    stats,
    heroPickIds: ["p-headphone", "p-serum", "p-backpack"],
  });
  } catch (error) {
    console.error('catalog_failed', error);
    return json({ ok: false, message: error instanceof Error ? error.message : String(error) }, { status: 500 });
  }
}


