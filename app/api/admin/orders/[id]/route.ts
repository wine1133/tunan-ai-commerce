import { apiError, getD1, json, requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

const transitions: Record<string, string[]> = {
  PAID: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export async function PATCH(request: Request, context: Context) {
  const auth = await requireAdmin(request);
  if (auth instanceof Response) return auth;
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { status?: string } | null;
  const status = body?.status;
  if (!status) return apiError("缺少目标状态");
  const db = getD1();
  const order = await db.prepare("SELECT status FROM orders WHERE id = ? LIMIT 1").bind(id).first<{ status: string }>();
  if (!order) return apiError("订单不存在", 404);
  if (!(transitions[order.status] ?? []).includes(status)) {
    return apiError(`订单不能从 ${order.status} 变更为 ${status}`);
  }
  await db.prepare("UPDATE orders SET status = ? WHERE id = ?").bind(status, id).run();
  return json({ ok: true });
}
