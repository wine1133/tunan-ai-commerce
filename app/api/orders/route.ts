import { apiError, getD1, json, requireUser } from "@/lib/auth";
import { ensureSeedData } from "@/lib/seed";

export const dynamic = "force-dynamic";

type CartRow = {
  cartId: string;
  productId: string;
  name: string;
  imageUrl: string;
  price: number;
  stock: number;
  quantity: number;
};

type ItemRow = {
  orderId: string;
  productName: string;
  imageUrl: string;
  price: number;
  quantity: number;
};

export async function GET(request: Request) {
  await ensureSeedData();
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const db = getD1();
  const [orderResult, itemResult] = await Promise.all([
    db
      .prepare(
        `SELECT id, order_no AS orderNo, status, total_amount AS totalAmount, receiver, phone,
                address, note, created_at AS createdAt
         FROM orders WHERE user_id = ? ORDER BY created_at DESC`,
      )
      .bind(auth.id)
      .all(),
    db
      .prepare(
        `SELECT oi.order_id AS orderId, oi.product_name AS productName, oi.image_url AS imageUrl,
                oi.price, oi.quantity FROM order_items oi
         JOIN orders o ON o.id = oi.order_id WHERE o.user_id = ?`,
      )
      .bind(auth.id)
      .all<ItemRow>(),
  ]);
  const items = itemResult.results ?? [];
  return json({
    ok: true,
    orders: (orderResult.results ?? []).map((order: Record<string, unknown>) => ({
      ...order,
      items: items.filter((item) => item.orderId === order.id),
    })),
  });
}

export async function POST(request: Request) {
  await ensureSeedData();
  const auth = await requireUser(request);
  if (auth instanceof Response) return auth;
  const body = (await request.json().catch(() => null)) as
    | { receiver?: string; phone?: string; region?: string; detail?: string; note?: string }
    | null;
  const receiver = body?.receiver?.trim();
  const phone = body?.phone?.trim();
  const region = body?.region?.trim();
  const detail = body?.detail?.trim();
  if (!receiver || !phone || !region || !detail) return apiError("请完整填写收货信息");
  if (!/^1\d{10}$/.test(phone)) return apiError("请填写正确的 11 位手机号");

  const db = getD1();
  const cartResult = await db
    .prepare(
      `SELECT ci.id AS cartId, p.id AS productId, p.name, p.image_url AS imageUrl,
              p.price, p.stock, ci.quantity
       FROM cart_items ci JOIN products p ON p.id = ci.product_id
       WHERE ci.user_id = ? ORDER BY ci.created_at DESC`,
    )
    .bind(auth.id)
    .all<CartRow>();
  const cart = cartResult.results ?? [];
  if (cart.length === 0) return apiError("购物车还是空的，先挑几件好物吧");

  for (const item of cart) {
    if (item.stock < item.quantity) {
      return apiError(`${item.name} 库存不足，请调整数量后再结算`);
    }
  }

  const orderId = crypto.randomUUID();
  const orderNo = `TN${new Date().toISOString().replace(/\D/g, "").slice(0, 14)}${Math.floor(Math.random() * 90 + 10)}`;
  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const fullAddress = `${region} ${detail}`;
  const statements = [
    db
      .prepare(
        `INSERT INTO orders (id, order_no, user_id, status, total_amount, receiver, phone, address, note)
         VALUES (?, ?, ?, 'PAID', ?, ?, ?, ?, ?)`,
      )
      .bind(orderId, orderNo, auth.id, totalAmount, receiver, phone, fullAddress, body?.note?.trim() || null),
    ...cart.map((item) =>
      db
        .prepare(
          `INSERT INTO order_items (id, order_id, product_id, product_name, image_url, price, quantity)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(crypto.randomUUID(), orderId, item.productId, item.name, item.imageUrl, item.price, item.quantity),
    ),
    ...cart.map((item) =>
      db
        .prepare("UPDATE products SET stock = stock - ?, sales_count = sales_count + ? WHERE id = ? AND stock >= ?")
        .bind(item.quantity, item.quantity, item.productId, item.quantity),
    ),
    db.prepare("DELETE FROM cart_items WHERE user_id = ?").bind(auth.id),
  ];
  await db.batch(statements);
  return json({ ok: true, order: { id: orderId, orderNo, totalAmount, status: "PAID" } });
}
