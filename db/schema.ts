import { sql } from "drizzle-orm";
import {
  index,
  integer,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey(),
    username: text("username").notNull(),
    displayName: text("display_name").notNull(),
    email: text("email"),
    passwordHash: text("password_hash").notNull(),
    role: text("role").notNull().default("USER"),
    avatarUrl: text("avatar_url"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [uniqueIndex("idx_users_username").on(table.username)],
);

export const sessions = sqliteTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    tokenHash: text("token_hash").notNull(),
    expiresAt: integer("expires_at").notNull(),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("idx_sessions_token").on(table.tokenHash),
    index("idx_sessions_user").on(table.userId),
  ],
);

export const categories = sqliteTable(
  "categories",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    icon: text("icon").notNull(),
    description: text("description"),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [uniqueIndex("idx_categories_slug").on(table.slug)],
);

export const products = sqliteTable(
  "products",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    subtitle: text("subtitle").notNull(),
    description: text("description").notNull(),
    categoryId: text("category_id").notNull(),
    price: integer("price").notNull(),
    originalPrice: integer("original_price"),
    stock: integer("stock").notNull().default(0),
    rating: real("rating").notNull().default(5),
    reviewCount: integer("review_count").notNull().default(0),
    salesCount: integer("sales_count").notNull().default(0),
    imageUrl: text("image_url").notNull(),
    tags: text("tags").notNull().default("[]"),
    specs: text("specs").notNull().default("{}"),
    status: text("status").notNull().default("ACTIVE"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("idx_products_category").on(table.categoryId),
    index("idx_products_status").on(table.status),
  ],
);

export const addresses = sqliteTable(
  "addresses",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    receiver: text("receiver").notNull(),
    phone: text("phone").notNull(),
    region: text("region").notNull(),
    detail: text("detail").notNull(),
    isDefault: integer("is_default").notNull().default(0),
  },
  (table) => [index("idx_addresses_user").on(table.userId)],
);

export const cartItems = sqliteTable(
  "cart_items",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull(),
    productId: text("product_id").notNull(),
    quantity: integer("quantity").notNull().default(1),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("idx_cart_user_product").on(table.userId, table.productId),
  ],
);

export const orders = sqliteTable(
  "orders",
  {
    id: text("id").primaryKey(),
    orderNo: text("order_no").notNull(),
    userId: text("user_id").notNull(),
    status: text("status").notNull().default("PAID"),
    totalAmount: integer("total_amount").notNull(),
    receiver: text("receiver").notNull(),
    phone: text("phone").notNull(),
    address: text("address").notNull(),
    note: text("note"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("idx_orders_no").on(table.orderNo),
    index("idx_orders_user").on(table.userId),
  ],
);

export const orderItems = sqliteTable(
  "order_items",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id").notNull(),
    productId: text("product_id").notNull(),
    productName: text("product_name").notNull(),
    imageUrl: text("image_url").notNull(),
    price: integer("price").notNull(),
    quantity: integer("quantity").notNull(),
  },
  (table) => [index("idx_order_items_order").on(table.orderId)],
);

export const reviews = sqliteTable(
  "reviews",
  {
    id: text("id").primaryKey(),
    productId: text("product_id").notNull(),
    userId: text("user_id"),
    userName: text("user_name").notNull(),
    rating: integer("rating").notNull(),
    content: text("content").notNull(),
    tags: text("tags").notNull().default("[]"),
    status: text("status").notNull().default("APPROVED"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("idx_reviews_product").on(table.productId)],
);

export const knowledge = sqliteTable(
  "knowledge",
  {
    id: text("id").primaryKey(),
    productId: text("product_id").notNull(),
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    keywords: text("keywords").notNull(),
  },
  (table) => [index("idx_knowledge_product").on(table.productId)],
);

export const promotions = sqliteTable(
  "promotions",
  {
    id: text("id").primaryKey(),
    productId: text("product_id").notNull(),
    title: text("title").notNull(),
    badge: text("badge").notNull(),
    discountText: text("discount_text").notNull(),
    isActive: integer("is_active").notNull().default(1),
  },
  (table) => [index("idx_promotions_product").on(table.productId)],
);

export const aiRuns = sqliteTable(
  "ai_runs",
  {
    id: text("id").primaryKey(),
    userId: text("user_id"),
    query: text("query").notNull(),
    intent: text("intent").notNull(),
    summary: text("summary").notNull(),
    status: text("status").notNull().default("COMPLETED"),
    durationMs: integer("duration_ms").notNull().default(0),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("idx_ai_runs_user").on(table.userId)],
);

export const aiSteps = sqliteTable(
  "ai_steps",
  {
    id: text("id").primaryKey(),
    runId: text("run_id").notNull(),
    stepNo: integer("step_no").notNull(),
    title: text("title").notNull(),
    toolName: text("tool_name").notNull(),
    detail: text("detail").notNull(),
    status: text("status").notNull().default("DONE"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("idx_ai_steps_run").on(table.runId)],
);

export const aiRecommendations = sqliteTable(
  "ai_recommendations",
  {
    id: text("id").primaryKey(),
    runId: text("run_id").notNull(),
    productId: text("product_id").notNull(),
    score: integer("score").notNull(),
    reason: text("reason").notNull(),
  },
  (table) => [index("idx_ai_recs_run").on(table.runId)],
);

export const appMeta = sqliteTable("app_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});
