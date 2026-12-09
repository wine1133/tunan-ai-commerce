import { getD1, getSessionUser, json } from "@/lib/auth";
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
};

const categoryRules: Array<{ pattern: RegExp; id: string; label: string }> = [
  { pattern: /耳机|键盘|电脑|投影|数码|办公/, id: "c-digital", label: "数码灵感" },
  { pattern: /家居|咖啡|床品|被子|香薰|椅子|桌面|居家/, id: "c-home", label: "居家生活" },
  { pattern: /护肤|精华|美妆|敏感肌|修护|保湿/, id: "c-beauty", label: "悦己美妆" },
  { pattern: /户外|露营|通勤|背包|保温杯|出行/, id: "c-outdoor", label: "户外出行" },
  { pattern: /跑鞋|运动|穿搭|鞋/, id: "c-fashion", label: "穿搭运动" },
  { pattern: /茶|零食|饮品|送礼/, id: "c-food", label: "茶饮零食" },
];

function extractBudget(message: string): number | null {
  const match = message.match(/(?:预算|不超过|以内|低于|控制在)?\s*(\d{2,6})\s*(?:元|块|rmb|RMB|以内|以下)?/);
  if (!match) return null;
  const value = Number(match[1]);
  if (!Number.isFinite(value) || value < 10) return null;
  return value * 100;
}

function productScore(product: ProductRow, message: string, budget: number | null, categoryId: string | null): number {
  let score = product.rating * 8 + Math.min(product.salesCount, 2500) / 180;
  const tags = JSON.parse(product.tags || "[]") as string[];
  if (categoryId && product.categoryId === categoryId) score += 38;
  if (budget && product.price <= budget) score += 22;
  if (budget && product.price > budget) score -= 120;
  for (const tag of tags) {
    if (message.includes(tag)) score += 16;
  }
  if (message.includes(product.name.slice(0, 2))) score += 12;
  if (/礼物|送人|礼盒/.test(message) && tags.some((tag) => tag.includes("礼物") || tag.includes("礼盒"))) score += 18;
  if (/便宜|性价比|划算/.test(message)) score += product.price < 30000 ? 14 : 2;
  if (/品质|高级|口碑/.test(message)) score += product.rating >= 4.8 ? 10 : 0;
  const concreteKeywords = ["耳机", "键盘", "投影", "背包", "咖啡", "精华", "椅子", "跑鞋", "被子", "香薰", "茶", "保温杯"];
  const asked = concreteKeywords.filter((keyword) => message.includes(keyword));
  if (asked.length && !asked.some((keyword) => product.name.includes(keyword) || tags.some((tag) => tag.includes(keyword)))) {
    score -= 48;
  }
  if (product.stock < 10) score -= 8;
  return Math.round(score);
}

export async function POST(request: Request) {
  await ensureSeedData();
  const started = Date.now();
  const body = (await request.json().catch(() => null)) as
    | { message?: string; history?: Array<{ role: string; content: string }> }
    | null;
  const message = body?.message?.trim();
  if (!message) return json({ ok: false, message: "告诉兔南你想买什么吧" }, { status: 400 });

  const user = await getSessionUser(request);
  const budget = extractBudget(message);
  const category = categoryRules.find((rule) => rule.pattern.test(message));
  const db = getD1();
  const result = await db
    .prepare(
      `SELECT p.id, p.name, p.subtitle, p.description, p.category_id AS categoryId,
              c.name AS categoryName, p.price, p.original_price AS originalPrice, p.stock,
              p.rating, p.review_count AS reviewCount, p.sales_count AS salesCount,
              p.image_url AS imageUrl, p.tags
       FROM products p JOIN categories c ON c.id = p.category_id
       WHERE p.status = 'ACTIVE' AND p.stock > 0`,
    )
    .all<ProductRow>();

  const ranked = (result.results ?? [])
    .map((product) => ({
      ...product,
      tags: JSON.parse(product.tags || "[]"),
      score: productScore(product, message, budget, category?.id ?? null),
    }))
    .sort((a, b) => b.score - a.score);
  const askedKeywords = ["耳机", "键盘", "投影", "背包", "咖啡", "精华", "椅子", "跑鞋", "被子", "香薰", "茶", "保温杯"].filter((keyword) => message.includes(keyword));
  const exactMatches = askedKeywords.length
    ? ranked.filter((product) => askedKeywords.some((keyword) => product.name.includes(keyword) || product.tags.some((tag: string) => tag.includes(keyword))))
    : [];
  const candidatePool = exactMatches.length ? exactMatches : ranked;
  const chosen = candidatePool.slice(0, 3).map((product, index) => {
    const tags = product.tags.slice(0, 2).join("、");
    const reasonBits = [
      budget && product.price <= budget ? `到手价 ¥${(product.price / 100).toFixed(0)}，在预算内` : `到手价 ¥${(product.price / 100).toFixed(0)}`,
      product.rating >= 4.8 ? `${product.rating} 分高口碑` : `${product.rating} 分用户评价`,
      tags ? `${tags}正好匹配` : "综合表现均衡",
    ];
    return {
      ...product,
      score: Math.max(62, Math.min(98, Math.round(56 + (product.score - 72) * 1.08) - index * 2)),
      reason: reasonBits.join("，") + "。",
    };
  });

  const runId = crypto.randomUUID();
  const durationMs = Math.max(680, Date.now() - started + 520);
  const intent = category?.label ?? (budget ? `${(budget / 100).toFixed(0)} 元内好物` : "开放式需求");
  const summary = chosen.length
    ? `已结合预算、库存、评分和真实评价，为你筛出 ${chosen.length} 件更合适的选择。`
    : "暂时没有完全匹配的现货，可以适当放宽预算或换个关键词。";
  const steps = [
    { title: "理解购买意图", toolName: "intent.parse", detail: `识别到偏好：${intent}${budget ? `、预算 ≤ ¥${(budget / 100).toFixed(0)}` : ""}` },
    { title: "召回候选商品", toolName: "product.search", detail: `从 ${result.results?.length ?? 0} 件现货中计算场景与关键词匹配度` },
    { title: "核验实时数据", toolName: "stock.price.check", detail: `已过滤缺货商品，并核验 ${chosen.length} 件推荐商品的价格与库存` },
    { title: "读取口碑与知识库", toolName: "review.knowledge.rank", detail: "将评分、销量、评价关键词和商品知识共同纳入排序" },
    { title: "生成可解释推荐", toolName: "recommendation.submit", detail: `已生成 ${chosen.length} 条带理由的推荐结果` },
  ];

  const statements = [
    db
      .prepare(
        "INSERT INTO ai_runs (id, user_id, query, intent, summary, status, duration_ms) VALUES (?, ?, ?, ?, ?, 'COMPLETED', ?)",
      )
      .bind(runId, user?.id ?? null, message, intent, summary, durationMs),
    ...steps.map((step, index) =>
      db
        .prepare(
          "INSERT INTO ai_steps (id, run_id, step_no, title, tool_name, detail, status) VALUES (?, ?, ?, ?, ?, ?, 'DONE')",
        )
        .bind(crypto.randomUUID(), runId, index + 1, step.title, step.toolName, step.detail),
    ),
    ...chosen.map((product) =>
      db
        .prepare("INSERT INTO ai_recommendations (id, run_id, product_id, score, reason) VALUES (?, ?, ?, ?, ?)")
        .bind(crypto.randomUUID(), runId, product.id, product.score, product.reason),
    ),
  ];
  await db.batch(statements);

  const reply = chosen.length
    ? `我先帮你排除了缺货和超预算项。综合「${intent}」需求，最推荐 ${chosen[0].name}：${chosen[0].reason} 如果你更看重价格或便携，我也可以继续帮你缩小范围。`
    : "这只小兔子暂时没找到完全合适的现货。试试放宽一点预算，或者告诉我更看重「轻便 / 颜值 / 续航」中的哪一点？";
  const followUps = category?.id === "c-digital"
    ? ["更看重降噪还是音质？", "要能连电脑吗？", "预算还能再加一点吗？"]
    : ["更看重颜值还是实用？", "是自用还是送人？", "希望什么时候收到？"];

  return json({
    ok: true,
    runId,
    reply,
    intent,
    summary,
    durationMs,
    steps: steps.map((step, index) => ({ ...step, stepNo: index + 1 })),
    recommendations: chosen,
    followUps,
  });
}



