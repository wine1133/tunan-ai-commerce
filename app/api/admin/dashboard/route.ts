import { getD1, json, requireAdmin } from "@/lib/auth";
import { ensureSeedData } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await ensureSeedData();
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;
  const db = getD1();
  const [summary, orders, products, aiRuns, categories, categoryOptions] = await Promise.all([
    db
      .prepare(
        `SELECT
           (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE status != 'CANCELLED') AS gmv,
           (SELECT COUNT(*) FROM orders) AS orderCount,
           (SELECT COUNT(*) FROM users) AS userCount,
           (SELECT COUNT(*) FROM ai_runs) AS aiRunCount,
           (SELECT COUNT(*) FROM ai_recommendations) AS recommendationCount,
           (SELECT COUNT(*) FROM orders WHERE status IN ('PAID', 'SHIPPED')) AS activeOrderCount`,
      )
      .first(),
    db
      .prepare(
        `SELECT id, order_no AS orderNo, status, total_amount AS totalAmount, receiver,
                created_at AS createdAt FROM orders ORDER BY created_at DESC LIMIT 8`,
      )
      .all(),
    db
      .prepare(
        `SELECT p.id, p.name, p.subtitle, p.description, p.category_id AS categoryId,
                p.price, p.original_price AS originalPrice, p.stock, p.sales_count AS salesCount,
                p.rating, p.review_count AS reviewCount, p.status,
                c.name AS categoryName, p.image_url AS imageUrl, p.tags, p.specs
         FROM products p JOIN categories c ON c.id = p.category_id
         ORDER BY p.stock ASC`,
      )
      .all(),
    db
      .prepare(
        `SELECT r.id, r.query, r.intent, r.summary, r.duration_ms AS durationMs, r.created_at AS createdAt,
                COUNT(rec.id) AS recommendationCount
         FROM ai_runs r LEFT JOIN ai_recommendations rec ON rec.run_id = r.id
         GROUP BY r.id ORDER BY r.created_at DESC LIMIT 6`,
      )
      .all(),
    db
      .prepare(
        `SELECT c.name, COUNT(oi.id) AS itemCount, COALESCE(SUM(oi.price * oi.quantity), 0) AS revenue
         FROM categories c
         LEFT JOIN products p ON p.category_id = c.id
         LEFT JOIN order_items oi ON oi.product_id = p.id
         GROUP BY c.id ORDER BY revenue DESC`,
      )
      .all(),
    db.prepare("SELECT id, name FROM categories ORDER BY sort_order ASC").all(),
  ]);
  return json({
    ok: true,
    summary,
    orders: orders.results ?? [],
    products: products.results ?? [],
    aiRuns: aiRuns.results ?? [],
    categories: categories.results ?? [],
    categoryOptions: categoryOptions.results ?? [],
  });
}
