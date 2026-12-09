import { apiError, getD1, json, requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: Context) {
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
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
  if (!body) return apiError("没有需要更新的字段");
  const db = getD1();
  const current = await db.prepare("SELECT id FROM products WHERE id = ? LIMIT 1").bind(id).first();
  if (!current) return apiError("商品不存在", 404);

  const fields: string[] = [];
  const values: unknown[] = [];
  if (typeof body.name === "string" && body.name.trim() && body.name.trim().length <= 80) {
    fields.push("name = ?");
    values.push(body.name.trim());
  }
  if (typeof body.subtitle === "string" && body.subtitle.trim() && body.subtitle.trim().length <= 120) {
    fields.push("subtitle = ?");
    values.push(body.subtitle.trim());
  }
  if (typeof body.description === "string" && body.description.trim() && body.description.trim().length <= 2000) {
    fields.push("description = ?");
    values.push(body.description.trim());
  }
  if (typeof body.categoryId === "string" && body.categoryId) {
    const category = await db.prepare("SELECT id FROM categories WHERE id = ? LIMIT 1").bind(body.categoryId).first();
    if (!category) return apiError("商品分类不存在", 404);
    fields.push("category_id = ?");
    values.push(body.categoryId);
  }
  if (Number.isInteger(Number(body.price)) && Number(body.price) > 0) {
    fields.push("price = ?");
    values.push(Math.floor(Number(body.price)));
  }
  if (body.originalPrice === null) {
    fields.push("original_price = ?");
    values.push(null);
  } else if (Number.isInteger(Number(body.originalPrice)) && Number(body.originalPrice) > 0) {
    fields.push("original_price = ?");
    values.push(Math.floor(Number(body.originalPrice)));
  }
  if (Number.isInteger(Number(body.stock)) && Number(body.stock) >= 0) {
    fields.push("stock = ?");
    values.push(Math.floor(Number(body.stock)));
  }
  if (typeof body.imageUrl === "string" && /^(https?:\/\/|\/)/.test(body.imageUrl.trim())) {
    fields.push("image_url = ?");
    values.push(body.imageUrl.trim());
  }
  if (Array.isArray(body.tags)) {
    fields.push("tags = ?");
    values.push(JSON.stringify(body.tags.filter(Boolean).slice(0, 12)));
  }
  if (body.specs && typeof body.specs === "object" && !Array.isArray(body.specs)) {
    fields.push("specs = ?");
    values.push(JSON.stringify(body.specs));
  }
  if (body.status && ["ACTIVE", "INACTIVE"].includes(body.status)) {
    fields.push("status = ?");
    values.push(body.status);
  }
  if (fields.length === 0) return apiError("没有可更新的有效字段");
  await db.prepare(`UPDATE products SET ${fields.join(", ")} WHERE id = ?`).bind(...values, id).run();
  return json({ ok: true });
}
