# 兔南｜AI 电商平台导购与运营增长系统

兔南是一个可直接运行的 AI 电商全栈项目：把商品浏览、购物车、订单、评价、AI 智能导购和商家运营增长放在同一套系统里。

## 在线体验

- 买家账号：`buyer` / `123456`
- 管理员账号：`admin` / `tunan2026`
- AI 买手会在真实商品库中结合预算、场景、库存、评分和评价生成有理由的推荐，并保留完整 Agent 执行轨迹。
- 运营后台可以查看 GMV、订单、用户、AI 运行记录、品类成交分布和库存健康度，并直接完成发货、订单完成、库存调整与上下架。

## 已实现功能

### 用户侧
- 注册、登录、退出与会话校验
- 首页商品分类、搜索、价格筛选与排序
- 商品详情、实时库存、规格参数、真实评价
- 商品知识库 AI 问答
- 加入购物车、修改数量、移除商品
- 收货信息填写与订单创建
- 我的订单、物流状态时间线
- 评价商品
- AI 买手多轮导购与可解释推荐

### 商家侧
- 经营指标：GMV、订单、用户、AI 运行次数
- 品类成交额分布
- 最近订单与状态流转
- AI 运行记录与推荐留痕
- 商品库存快捷调整
- 商品上下架
- AI 经营简报

### AI 与数据能力
- 意图解析：预算、品类、使用场景、礼物偏好
- 商品工具中心：商品检索、价格库存核验、评价排序
- 商品知识检索：参数、售后规则、FAQ
- Agent Run / Agent Step 持久化
- 推荐结果持久化与推荐理由
- D1 数据库 15 张业务表

## 技术栈

- Next.js 16 + React 19 + Vinext
- TypeScript
- Cloudflare Workers
- Cloudflare D1
- Drizzle ORM
- 原生 CSS / Lucide Icons
- PBKDF2 密码哈希 + HttpOnly 会话 Cookie

> 本部署版本为了获得稳定的一键公网 URL，使用 Cloudflare Workers + D1 落地同等的商城与 Agent 业务能力。原始需求中的 Spring Boot / Vue / MySQL 功能模型已映射为可在公网直接访问的全栈实现。

## 本地开发

```bash
npm run install:ci
npm run db:generate
npm run build
```

首次本地数据库迁移：

```bash
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_breezy_morgan_stark.sql
```

启动预览：

```bash
npm run dev -- --port 5173
```

## 关键接口

| 模块 | 接口 |
| --- | --- |
| 商品目录 | `GET /api/catalog` |
| 商品详情 | `GET /api/products/:id` |
| 登录 / 注册 / 退出 | `/api/auth/login`、`/api/auth/register`、`/api/auth/logout` |
| 购物车 | `GET/POST /api/cart`、`PATCH/DELETE /api/cart/:id` |
| 订单 | `GET/POST /api/orders` |
| AI 导购 | `POST /api/ai/chat` |
| 商品 AI 问答 | `POST /api/ai/product-qa` |
| 商品评价 | `POST /api/reviews` |
| 运营看板 | `GET /api/admin/dashboard` |
| 商品管理 | `PATCH /api/admin/products/:id` |
| 订单管理 | `PATCH /api/admin/orders/:id` |

## 数据库

浏览 `db/schema.ts` 与 `drizzle/`。表包括：

`users`、`sessions`、`categories`、`products`、`addresses`、`cart_items`、`orders`、`order_items`、`reviews`、`knowledge`、`promotions`、`ai_runs`、`ai_steps`、`ai_recommendations`、`app_meta`。

种子数据在首次请求时幂等写入，包含 12 件商品、6 个分类、评价、知识切片、活动、演示订单和 AI 运行记录。

## 安全说明

- 密码使用 PBKDF2-SHA256（100,000 次迭代）加盐哈希。
- 登录后使用随机 256 位会话 Token，数据库仅保存 SHA-256 摘要。
- 会话 Cookie 使用 `HttpOnly`、`SameSite=Lax`，生产环境额外启用 `Secure`。
- 管理接口在每个请求中校验管理员角色。
- API 不信任前端价格或库存，下单时重新读取数据库并校验库存。

## 部署

项目使用 Sites 托管，运行时为 Cloudflare Worker，数据库为 D1。发布时由 Sites 自动执行 Drizzle 迁移并部署 Worker。

