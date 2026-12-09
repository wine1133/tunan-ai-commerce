import { getD1, json, requireAdmin } from "@/lib/auth";
import { ensureSeedData } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await ensureSeedData();
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;
  const result = await getD1()
    .prepare(
      `SELECT p.id, p.name, p.price, p.stock, p.sales_count AS salesCount, p.rating,
              p.status, c.name AS categoryName, p.image_url AS imageUrl
       FROM products p JOIN categories c ON c.id = p.category_id
       ORDER BY p.stock ASC`,
    )
    .all();
  return json({ ok: true, products: result.results ?? [] });
}
