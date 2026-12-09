export type User = {
  id: string;
  username: string;
  displayName: string;
  email: string | null;
  role: "USER" | "ADMIN";
  avatarUrl: string | null;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  icon: string;
  description: string | null;
};

export type Product = {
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
  tags: string[];
  specs: Record<string, string>;
  promotionTitle?: string | null;
  promotionBadge?: string | null;
  promotionDiscount?: string | null;
  reason?: string;
  score?: number;
};

export type CartItem = {
  id: string;
  productId: string;
  name: string;
  subtitle: string;
  price: number;
  originalPrice: number | null;
  stock: number;
  imageUrl: string;
  tags: string[];
  rating: number;
  quantity: number;
};

export type OrderItem = {
  productName: string;
  imageUrl: string;
  price: number;
  quantity: number;
};

export type Order = {
  id: string;
  orderNo: string;
  status: string;
  totalAmount: number;
  receiver: string;
  phone: string;
  address: string;
  note: string | null;
  createdAt: string;
  items: OrderItem[];
};

export type AiStep = {
  stepNo?: number;
  title: string;
  toolName?: string;
  detail: string;
  status?: string;
};

export type AgentResult = {
  runId?: string;
  reply: string;
  intent: string;
  summary?: string;
  durationMs: number;
  steps: AiStep[];
  recommendations: Product[];
  followUps?: string[];
};

export type Review = {
  id: string;
  userName: string;
  rating: number;
  content: string;
  tags: string[];
  createdAt: string;
};

export type ProductDetail = Product & {
  reviews: Review[];
  knowledge: Array<{ id: string; kind: string; title: string; content: string }>;
};

export type DashboardData = {
  summary: {
    gmv: number;
    orderCount: number;
    userCount: number;
    aiRunCount: number;
    recommendationCount: number;
    activeOrderCount: number;
  };
  orders: Array<{
    id: string;
    orderNo: string;
    status: string;
    totalAmount: number;
    receiver: string;
    createdAt: string;
  }>;
  products: Array<{
    id: string;
    name: string;
    subtitle: string;
    description: string;
    categoryId: string;
    categoryName: string;
    price: number;
    originalPrice: number | null;
    stock: number;
    salesCount: number;
    rating: number;
    reviewCount: number;
    status: string;
    imageUrl: string;
    tags: string;
    specs: string;
  }>;
  aiRuns: Array<{
    id: string;
    query: string;
    intent: string;
    summary: string;
    durationMs: number;
    createdAt: string;
    recommendationCount: number;
  }>;
  categories: Array<{ name: string; itemCount: number; revenue: number }>;
  categoryOptions: Array<{ id: string; name: string }>;
};

export type PromptSeed = { id: number; text: string } | null;


