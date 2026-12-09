import { getD1, hashPassword } from "./auth";

type Statement = { sql: string; params: unknown[] };

const categories = [
  ["c-digital", "数码灵感", "digital", "🎧", "耳机、键盘与掌上影音", 1],
  ["c-home", "居家生活", "home", "🪑", "让日常更舒服的小物", 2],
  ["c-beauty", "悦己美妆", "beauty", "🧴", "温和有效的日常护理", 3],
  ["c-outdoor", "户外出行", "outdoor", "⛰️", "轻装出发，随时去野", 4],
  ["c-fashion", "穿搭运动", "fashion", "👟", "舒适有型的日常穿搭", 5],
  ["c-food", "茶饮零食", "food", "🍵", "认真生活，也要好好吃喝", 6],
];

const products = [
  {
    id: "p-headphone",
    name: "沐光 ANC Pro 降噪耳机",
    subtitle: "40dB 深度降噪，通勤像按下静音键",
    description: "双馈主动降噪与 40mm 动圈单元，支持通透模式、双设备连接和 38 小时综合续航。耳罩采用慢回弹蛋白皮，长时间佩戴依然轻松。",
    categoryId: "c-digital",
    price: 49900,
    originalPrice: 69900,
    stock: 42,
    rating: 4.9,
    reviewCount: 328,
    salesCount: 1842,
    imageUrl: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=85",
    tags: ["降噪", "通勤", "长续航", "礼物"],
    specs: { 颜色: "雾银 / 曜黑", 续航: "38 小时", 重量: "246g", 连接: "蓝牙 5.4" },
  },
  {
    id: "p-keyboard",
    name: "云朵机械键盘 K87",
    subtitle: "奶油手感，三模连接，桌面颜值担当",
    description: "Gasket 结构配合五层消音，支持有线、蓝牙和 2.4G 三模连接。热插拔轴座方便自由换轴，办公与游戏都能找到舒服的节奏。",
    categoryId: "c-digital",
    price: 32900,
    originalPrice: 39900,
    stock: 18,
    rating: 4.8,
    reviewCount: 216,
    salesCount: 967,
    imageUrl: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=1000&q=85",
    tags: ["机械键盘", "办公", "三模", "热插拔"],
    specs: { 配列: "87 键", 连接: "三模", 轴体: "线性轴", 电池: "4000mAh" },
  },
  {
    id: "p-backpack",
    name: "山野轻量双肩包",
    subtitle: "28L 大容量，城市与山野自由切换",
    description: "仅 680g 的轻量防泼水面料，独立电脑仓可容纳 16 英寸笔记本，背部透气槽与减压肩带让通勤和短途旅行都更从容。",
    categoryId: "c-outdoor",
    price: 23900,
    originalPrice: 29900,
    stock: 31,
    rating: 4.7,
    reviewCount: 184,
    salesCount: 821,
    imageUrl: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=1000&q=85",
    tags: ["通勤", "户外", "防泼水", "大容量"],
    specs: { 容量: "28L", 重量: "680g", 材质: "防泼水尼龙", 电脑仓: "16 英寸" },
  },
  {
    id: "p-coffee",
    name: "岩灰手冲咖啡套装",
    subtitle: "把周末咖啡馆，搬进你的餐桌",
    description: "含手冲壶、滤杯、分享壶与 40 张滤纸，细口壶嘴稳定控流。磨砂岩灰釉面耐看易清洁，新手也能轻松冲出干净甜感。",
    categoryId: "c-home",
    price: 18900,
    originalPrice: 23900,
    stock: 26,
    rating: 4.9,
    reviewCount: 142,
    salesCount: 530,
    imageUrl: "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=1000&q=85",
    tags: ["咖啡", "手冲", "居家", "礼物"],
    specs: { 材质: "陶瓷 + 不锈钢", 容量: "600ml", 套装: "4 件套", 适用: "1-3 人" },
  },
  {
    id: "p-serum",
    name: "微光多肽修护精华",
    subtitle: "熬夜后的温柔底气，轻盈不黏腻",
    description: "多重胜肽配合神经酰胺与积雪草提取物，帮助舒缓泛红、改善干燥。水感质地快速吸收，早晚都可使用。",
    categoryId: "c-beauty",
    price: 15900,
    originalPrice: 21900,
    stock: 64,
    rating: 4.8,
    reviewCount: 496,
    salesCount: 2630,
    imageUrl: "https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=1000&q=85",
    tags: ["修护", "保湿", "温和", "敏感肌"],
    specs: { 规格: "30ml", 肤质: "多种肤质", 质地: "水感精华", 使用: "早晚" },
  },
  {
    id: "p-chair",
    name: "森屿人体工学椅",
    subtitle: "腰背分区支撑，久坐也能松一口气",
    description: "动态腰托跟随坐姿，4D 扶手与可调头枕覆盖办公、阅读和午休。高回弹网布透气不闷，适合长时间居家办公。",
    categoryId: "c-home",
    price: 89900,
    originalPrice: 109900,
    stock: 9,
    rating: 4.7,
    reviewCount: 88,
    salesCount: 302,
    imageUrl: "https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=1000&q=85",
    tags: ["人体工学", "办公", "护腰", "久坐"],
    specs: { 靠背: "动态腰托", 扶手: "4D", 承重: "150kg", 调节: "多档锁定" },
  },
  {
    id: "p-shoes",
    name: "赤兔缓震跑鞋",
    subtitle: "轻弹脚感，日常慢跑与通勤一双搞定",
    description: "超临界发泡中底提供柔软回弹，工程网布鞋面轻透贴合。宽楦设计适合亚洲脚型，5-10 公里日常跑轻松应对。",
    categoryId: "c-fashion",
    price: 36900,
    originalPrice: 45900,
    stock: 37,
    rating: 4.8,
    reviewCount: 274,
    salesCount: 1280,
    imageUrl: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1000&q=85",
    tags: ["跑鞋", "缓震", "轻量", "通勤"],
    specs: { 重量: "238g", 落差: "8mm", 鞋面: "工程网布", 场景: "慢跑 / 通勤" },
  },
  {
    id: "p-projector",
    name: "星环便携投影仪",
    subtitle: "卧室秒变私人影院，自动对焦校正",
    description: "1080P 物理分辨率，支持自动对焦、梯形校正和无线投屏。机身仅一瓶水大小，露营、卧室和出差都能带上。",
    categoryId: "c-digital",
    price: 129900,
    originalPrice: 159900,
    stock: 14,
    rating: 4.6,
    reviewCount: 76,
    salesCount: 218,
    imageUrl: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1000&q=85",
    tags: ["投影仪", "家庭影院", "便携", "露营"],
    specs: { 分辨率: "1080P", 亮度: "650 ANSI", 校正: "自动", 系统: "智能系统" },
  },
  {
    id: "p-quilt",
    name: "云绒四季薄被",
    subtitle: "软糯亲肤，一床被子照顾四季",
    description: "A 类母婴级面料与可水洗云绒填充，蓬松透气不压身。立体绗缝固定填充，机洗后依旧均匀柔软。",
    categoryId: "c-home",
    price: 26900,
    originalPrice: 35900,
    stock: 48,
    rating: 4.9,
    reviewCount: 371,
    salesCount: 1706,
    imageUrl: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=85",
    tags: ["床品", "亲肤", "可水洗", "四季"],
    specs: { 尺寸: "200×230cm", 面料: "A 类纯棉", 填充: "云绒纤维", 清洁: "可机洗" },
  },
  {
    id: "p-lamp",
    name: "月光白香薰氛围灯",
    subtitle: "一键进入松弛时刻，光与香都有温度",
    description: "无级调光暖光搭配超声波香薰雾化，支持定时与缺水断电。木质底座与磨砂灯罩放在床头、书桌都很安静。",
    categoryId: "c-home",
    price: 12900,
    originalPrice: 16900,
    stock: 55,
    rating: 4.8,
    reviewCount: 203,
    salesCount: 942,
    imageUrl: "https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=1000&q=85",
    tags: ["香薰", "氛围灯", "助眠", "礼物"],
    specs: { 容量: "260ml", 灯光: "暖光无级调光", 定时: "2/4/8 小时", 材质: "木 + 磨砂玻璃" },
  },
  {
    id: "p-tea",
    name: "原叶冷泡茶礼盒",
    subtitle: "三种清香，冷水也能泡出好茶",
    description: "白桃乌龙、栀子绿茶与桂花红茶各 8 袋，原叶三角茶包冷热皆宜。独立包装清爽体面，下午茶和送礼都合适。",
    categoryId: "c-food",
    price: 15900,
    originalPrice: 19900,
    stock: 70,
    rating: 4.9,
    reviewCount: 156,
    salesCount: 663,
    imageUrl: "https://images.unsplash.com/photo-1594631252845-29fc4cc8cde9?auto=format&fit=crop&w=1000&q=85",
    tags: ["茶礼盒", "冷泡", "低糖", "送礼"],
    specs: { 规格: "24 袋", 口味: "3 种", 冲泡: "冷泡 / 热泡", 保质期: "18 个月" },
  },
  {
    id: "p-bottle",
    name: "极简真空保温杯",
    subtitle: "轻巧不占包，六小时刚刚好的温度",
    description: "316L 不锈钢内胆，旋盖单手可开。杯身细长易握，放进通勤包侧袋刚刚好，适合咖啡、茶和温水。",
    categoryId: "c-outdoor",
    price: 9900,
    originalPrice: 12900,
    stock: 86,
    rating: 4.7,
    reviewCount: 411,
    salesCount: 2240,
    imageUrl: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=1000&q=85",
    tags: ["保温杯", "通勤", "轻量", "316L"],
    specs: { 容量: "480ml", 材质: "316L 不锈钢", 保温: "6 小时", 重量: "260g" },
  },
];

const reviewSeeds = [
  ["r-1", "p-headphone", "u-buyer", "张晓然", 5, "通勤地铁里降噪很稳，戴两小时耳朵也不累，银灰色比图片更好看。", ["降噪强", "佩戴舒适"], "2026-11-28 09:20:00"],
  ["r-2", "p-headphone", null, "林舟", 5, "连接电脑和手机切换很快，续航一周充一次，通勤党很满意。", ["连接稳定", "续航久"], "2026-11-22 18:12:00"],
  ["r-3", "p-keyboard", null, "小满", 5, "声音闷闷的很治愈，奶白配色放办公室被同事问了三次链接。", ["颜值高", "手感好"], "2026-12-01 12:08:00"],
  ["r-4", "p-backpack", null, "阿野", 4, "容量比想象大，周末短途两天衣服刚好装下，肩带也挺舒服。", ["容量大", "轻便"], "2026-11-30 20:15:00"],
  ["r-5", "p-coffee", "u-buyer", "张晓然", 5, "新手第一次手冲就成功，壶嘴控水很稳，清洗也方便。", ["适合新手", "好看"], "2026-11-19 10:41:00"],
  ["r-6", "p-serum", null, "栗子", 5, "换季泛红时用了两周，脸稳定很多，吸收快不搓泥。", ["修护", "不黏腻"], "2026-12-03 22:01:00"],
  ["r-7", "p-chair", null, "周周", 4, "腰托支撑明显，坐一天比旧椅子轻松，安装花了半小时。", ["护腰", "支撑好"], "2026-11-25 16:30:00"],
  ["r-8", "p-shoes", null, "跑跑", 5, "鞋楦对宽脚友好，五公里跑完膝盖没有以前那么累。", ["缓震好", "宽脚友好"], "2026-12-04 08:18:00"],
  ["r-9", "p-quilt", null, "甜豆", 5, "软但是不塌，洗过一次也没有跑绒，春秋盖正合适。", ["柔软", "好清洗"], "2026-11-21 11:20:00"],
  ["r-10", "p-lamp", null, "晚风", 5, "灯光很温柔，睡前开半小时很放松，香薰味道不会太冲。", ["氛围感", "助眠"], "2026-12-02 21:14:00"],
  ["r-11", "p-tea", null, "青禾", 5, "白桃乌龙冷泡特别清爽，礼盒包装送朋友也拿得出手。", ["清爽", "包装好看"], "2026-11-27 15:45:00"],
  ["r-12", "p-bottle", null, "一川", 4, "放在包侧袋刚好，密封没漏过，咖啡味也不容易残留。", ["便携", "密封好"], "2026-11-29 07:52:00"],
];

const knowledgeSeeds = products.flatMap((product) => [
  {
    id: `k-${product.id}-1`,
    productId: product.id,
    kind: "PRODUCT_FACT",
    title: `${product.name} 核心参数`,
    content: `${product.description} 关键标签：${product.tags.join("、")}。价格 ${product.price / 100} 元，当前库存以商品页实时数据为准。`,
    keywords: product.tags.join(" ") + " 参数 规格 价格 库存",
  },
  {
    id: `k-${product.id}-2`,
    productId: product.id,
    kind: "AFTER_SALE",
    title: "兔南安心售后",
    content: "支持 7 天无理由退货，商品需保持完好不影响二次销售；质量问题由兔南承担退换运费。发货后可在我的订单查看物流状态，售后问题可联系在线客服。",
    keywords: "退货 换货 售后 运费 物流 保修 发票",
  },
]);

const promotionSeeds = [
  ["promo-1", "p-headphone", "通勤好物日", "直降 200", "限时到手 ¥499"],
  ["promo-2", "p-serum", "秋冬修护计划", "第二件 8 折", "叠加新人券"],
  ["promo-3", "p-tea", "送礼不踩雷", "满 2 盒减 30", "冷泡更清爽"],
  ["promo-4", "p-bottle", "轻装出门", "会员专享价", "今日包邮"],
];

export async function ensureSeedData(): Promise<void> {
  const db = getD1();
  const seeded = await db.prepare("SELECT value FROM app_meta WHERE key = 'seed_version' LIMIT 1").first<{ value: string }>();
  if (seeded?.value === "1") return;

  const adminHash = await hashPassword("tunan2026");
  const buyerHash = await hashPassword("123456");
  const statements: Statement[] = [];

  statements.push({
    sql: "INSERT OR IGNORE INTO users (id, username, display_name, email, password_hash, role, avatar_url) VALUES (?, ?, ?, ?, ?, ?, ?)",
    params: ["u-admin", "admin", "兔南运营官", "admin@tunan.shop", adminHash, "ADMIN", null],
  });
  statements.push({
    sql: "INSERT OR IGNORE INTO users (id, username, display_name, email, password_hash, role, avatar_url) VALUES (?, ?, ?, ?, ?, ?, ?)",
    params: ["u-buyer", "buyer", "张晓然", "buyer@tunan.shop", buyerHash, "USER", null],
  });

  for (const category of categories) {
    statements.push({
      sql: "INSERT OR IGNORE INTO categories (id, name, slug, icon, description, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
      params: category,
    });
  }

  for (const product of products) {
    statements.push({
      sql: `INSERT OR IGNORE INTO products
        (id, name, subtitle, description, category_id, price, original_price, stock, rating, review_count, sales_count, image_url, tags, specs, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE')`,
      params: [
        product.id,
        product.name,
        product.subtitle,
        product.description,
        product.categoryId,
        product.price,
        product.originalPrice,
        product.stock,
        product.rating,
        product.reviewCount,
        product.salesCount,
        product.imageUrl,
        JSON.stringify(product.tags),
        JSON.stringify(product.specs),
      ],
    });
  }

  for (const review of reviewSeeds) {
    statements.push({
      sql: "INSERT OR IGNORE INTO reviews (id, product_id, user_id, user_name, rating, content, tags, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'APPROVED', ?)",
      params: [review[0], review[1], review[2], review[3], review[4], review[5], JSON.stringify(review[6]), review[7]],
    });
  }

  for (const item of knowledgeSeeds) {
    statements.push({
      sql: "INSERT OR IGNORE INTO knowledge (id, product_id, kind, title, content, keywords) VALUES (?, ?, ?, ?, ?, ?)",
      params: [item.id, item.productId, item.kind, item.title, item.content, item.keywords],
    });
  }

  for (const promotion of promotionSeeds) {
    statements.push({
      sql: "INSERT OR IGNORE INTO promotions (id, product_id, title, badge, discount_text, is_active) VALUES (?, ?, ?, ?, ?, 1)",
      params: promotion,
    });
  }

  statements.push({
    sql: "INSERT OR IGNORE INTO addresses (id, user_id, receiver, phone, region, detail, is_default) VALUES (?, ?, ?, ?, ?, ?, 1)",
    params: ["addr-buyer", "u-buyer", "张晓然", "18800009999", "上海市 浦东新区", "张江高科园区商城公寓 3 幢 1202 室"],
  });

  statements.push({
    sql: "INSERT OR IGNORE INTO orders (id, order_no, user_id, status, total_amount, receiver, phone, address, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    params: ["o-demo-1", "TN202612080001", "u-buyer", "SHIPPED", 66800, "张晓然", "18800009999", "上海市 浦东新区 张江高科园区商城公寓 3 幢 1202 室", "请放快递柜", "2026-12-08 10:32:00"],
  });
  statements.push({
    sql: "INSERT OR IGNORE INTO order_items (id, order_id, product_id, product_name, image_url, price, quantity) VALUES (?, ?, ?, ?, ?, ?, ?)",
    params: ["oi-demo-1", "o-demo-1", "p-headphone", "沐光 ANC Pro 降噪耳机", products[0].imageUrl, 49900, 1],
  });
  statements.push({
    sql: "INSERT OR IGNORE INTO order_items (id, order_id, product_id, product_name, image_url, price, quantity) VALUES (?, ?, ?, ?, ?, ?, ?)",
    params: ["oi-demo-2", "o-demo-1", "p-lamp", "月光白香薰氛围灯", products[9].imageUrl, 12900, 1],
  });
  statements.push({
    sql: "INSERT OR IGNORE INTO orders (id, order_no, user_id, status, total_amount, receiver, phone, address, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    params: ["o-demo-2", "TN202612060018", "u-buyer", "COMPLETED", 23900, "张晓然", "18800009999", "上海市 浦东新区 张江高科园区商城公寓 3 幢 1202 室", null, "2026-12-06 19:05:00"],
  });
  statements.push({
    sql: "INSERT OR IGNORE INTO order_items (id, order_id, product_id, product_name, image_url, price, quantity) VALUES (?, ?, ?, ?, ?, ?, ?)",
    params: ["oi-demo-3", "o-demo-2", "p-backpack", "山野轻量双肩包", products[2].imageUrl, 23900, 1],
  });

  statements.push({
    sql: "INSERT OR IGNORE INTO ai_runs (id, user_id, query, intent, summary, status, duration_ms, created_at) VALUES (?, ?, ?, ?, ?, 'COMPLETED', 1840, ?)",
    params: ["run-demo-1", "u-buyer", "500 元以内，通勤用，想要降噪好一点的耳机", "AUDIO_COMMUTE", "综合预算、降噪和通勤口碑，优先推荐沐光 ANC Pro。", "2026-12-08 09:18:00"],
  });
  statements.push({
    sql: "INSERT OR IGNORE INTO ai_steps (id, run_id, step_no, title, tool_name, detail, status) VALUES (?, ?, 1, ?, ?, ?, 'DONE')",
    params: ["step-demo-1", "run-demo-1", "理解购买意图", "intent.parse", "识别预算 ¥500、场景通勤、偏好降噪"],
  });
  statements.push({
    sql: "INSERT OR IGNORE INTO ai_steps (id, run_id, step_no, title, tool_name, detail, status) VALUES (?, ?, 2, ?, ?, ?, 'DONE')",
    params: ["step-demo-2", "run-demo-1", "检索候选商品", "product.search", "从数码分类中召回 3 件候选商品"],
  });
  statements.push({
    sql: "INSERT OR IGNORE INTO ai_steps (id, run_id, step_no, title, tool_name, detail, status) VALUES (?, ?, 3, ?, ?, ?, 'DONE')",
    params: ["step-demo-3", "run-demo-1", "核验价格库存", "price.stock.check", "候选商品均有现货，价格均在预算内"],
  });
  statements.push({
    sql: "INSERT OR IGNORE INTO ai_recommendations (id, run_id, product_id, score, reason) VALUES (?, ?, ?, ?, ?)",
    params: ["rec-demo-1", "run-demo-1", "p-headphone", 96, "¥499 卡在预算内，40dB 降噪适合通勤，4.9 分口碑稳定。"],
  });

  statements.push({
    sql: "INSERT OR IGNORE INTO app_meta (key, value, updated_at) VALUES ('seed_version', '1', CURRENT_TIMESTAMP)",
    params: [],
  });

  await db.batch(statements.map((statement) => db.prepare(statement.sql).bind(...statement.params)));
}
