import { apiError, getD1, json, requireAdmin } from "@/lib/auth";
import { ensureSeedData } from "@/lib/seed";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  await ensureSeedData();
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;
  const result = await getD1()
    .prepare(
      `SELECT p.id, p.name, p.subtitle, p.description, p.category_id AS categoryId,
              p.price, p.original_price AS originalPrice, p.stock, p.sales_count AS salesCount,
              p.rating, p.review_count AS reviewCount, p.status,
              c.name AS categoryName, p.image_url AS imageUrl, p.tags, p.specs
       FROM products p JOIN categories c ON c.id = p.category_id
       ORDER BY p.stock ASC`,
    )
    .all();
  return json({ ok: true, products: result.results ?? [] });
}

export async function POST(request: Request) {
  await ensureSeedData();
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;
  const body = (await request.json().catch(() => null)) as
    | {
        name?: string;
        subtitle?: string;
        description?: string;
        categoryId?: string;
        price?: number;
        originalPrice?: number | null;
        stock?: number;
        imageUrl?: string;
        tags?: string[];
        specs?: Record<string, string>;
        status?: string;
      }
    | null;
  const name = body?.name?.trim();
  const subtitle = body?.subtitle?.trim();
  const description = body?.description?.trim();
  const categoryId = body?.categoryId;
  const imageUrl = body?.imageUrl?.trim();
  const price = Math.floor(Number(body?.price));
  const originalPrice = body?.originalPrice == null || Number(body.originalPrice) <= 0 ? null : Math.floor(Number(body.originalPrice));
  const stock = Math.floor(Number(body?.stock ?? 0));
  if (!name || name.length > 80) return apiError("商品名称不能为空且最多 80 个字");
  if (!subtitle || subtitle.length > 120) return apiError("卖点文案不能为空且最多 120 个字");
  if (!description || description.length > 2000) return apiError("商品详情不能为空且最多 2000 个字");
  if (!categoryId) return apiError("请选择商品分类");
  if (!Number.isFinite(price) || price <= 0) return apiError("请输入正确的售价");
  if (!Number.isFinite(stock) || stock < 0) return apiError("库存必须大于等于 0");
  if (!imageUrl || !/^(https?:\/\/|\/)/.test(imageUrl)) return apiError("请输入正确的商品图片地址");
  const db = getD1();
  const category = await db.prepare("SELECT id FROM categories WHERE id = ? LIMIT 1").bind(categoryId).first();
  if (!category) return apiError("商品分类不存在", 404);
  const id = `p-${crypto.randomUUID()}`;
  await db
    .prepare(
      `INSERT INTO products
        (id, name, subtitle, description, category_id, price, original_price, stock, rating,
         review_count, sales_count, image_url, tags, specs, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 5, 0, 0, ?, ?, ?, ?)`,
    )
    .bind(
      id,
      name,
      subtitle,
      description,
      categoryId,
      price,
      originalPrice,
      stock,
      imageUrl,
      JSON.stringify(Array.isArray(body?.tags) ? body.tags.filter(Boolean).slice(0, 12) : []),
      JSON.stringify(body?.specs && typeof body.specs === "object" ? body.specs : {}),
      body?.status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
    )
    .run();
  return json({ ok: true, id });
}
