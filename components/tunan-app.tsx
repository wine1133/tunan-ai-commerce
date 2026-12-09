"use client";

import {
  Bell,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Search,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Store,
  UserRound,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AdminView } from "./tunan/admin-view";
import { AgentView } from "./tunan/agent-view";
import { AuthModal } from "./tunan/auth-modal";
import { CartDrawer } from "./tunan/cart-drawer";
import { OrdersView } from "./tunan/orders-view";
import { ProductModal } from "./tunan/product-modal";
import { RabbitMark, apiRequest, formatMoney } from "./tunan/shared";
import { StoreView } from "./tunan/store-view";
import type { CartItem, Category, Product, PromptSeed, User } from "./tunan/types";

type View = "shop" | "ai" | "orders" | "admin";

type CatalogResponse = {
  ok: boolean;
  categories: Category[];
  products: Product[];
  stats: { productCount: number; reviewCount: number; aiRunCount: number; gmv: number };
};

const navItems: Array<{ key: View; label: string; icon: typeof Store }> = [
  { key: "shop", label: "逛好物", icon: Store },
  { key: "ai", label: "AI 买手", icon: Sparkles },
  { key: "orders", label: "我的订单", icon: Package },
  { key: "admin", label: "运营后台", icon: LayoutDashboard },
];

export function TunanApp() {
  const [activeView, setActiveView] = useState<View>("shop");
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [stats, setStats] = useState<CatalogResponse["stats"] | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [authOpen, setAuthOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [promptSeed, setPromptSeed] = useState<PromptSeed>(null);
  const [ordersRefresh, setOrdersRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState("");
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pendingProduct, setPendingProduct] = useState<Product | null>(null);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartTotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const activeLabel = navItems.find((item) => item.key === activeView)?.label ?? "逛好物";

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      apiRequest<CatalogResponse>("/api/catalog"),
      apiRequest<{ ok: boolean; user: User | null }>("/api/auth/me"),
    ])
      .then(([catalog, me]) => {
        if (cancelled) return;
        setCategories(catalog.categories);
        setProducts(catalog.products);
        setStats(catalog.stats);
        setUser(me.user);
        if (me.user) void refreshCart();
      })
      .catch((caught) => {
        if (!cancelled) setLoadError(caught instanceof Error ? caught.message : "兔南正在整理货架，请稍后再试");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 2800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  async function refreshCart() {
    try {
      const result = await apiRequest<{ ok: boolean; items: CartItem[] }>("/api/cart");
      setCart(result.items);
    } catch {
      setCart([]);
    }
  }

  async function addToCart(product: Product) {
    if (!user) {
      setPendingProduct(product);
      setAuthOpen(true);
      setToast("登录后会自动把好物放进购物车");
      return;
    }
    try {
      const result = await apiRequest<{ ok: boolean; items: CartItem[] }>("/api/cart", {
        method: "POST",
        body: JSON.stringify({ productId: product.id, quantity: 1 }),
      });
      setCart(result.items);
      setToast(`${product.name} 已加入购物车`);
    } catch (caught) {
      setToast(caught instanceof Error ? caught.message : "加入购物车失败");
    }
  }

  async function handleAuth(nextUser: User) {
    setUser(nextUser);
    setToast(nextUser.role === "ADMIN" ? "运营后台已解锁" : `欢迎回来，${nextUser.displayName}`);
    if (nextUser.role === "ADMIN") setActiveView("admin");
    await refreshCart();
    if (pendingProduct) {
      const product = pendingProduct;
      setPendingProduct(null);
      try {
        const result = await apiRequest<{ ok: boolean; items: CartItem[] }>("/api/cart", {
          method: "POST",
          body: JSON.stringify({ productId: product.id, quantity: 1 }),
        });
        setCart(result.items);
        setToast(`${product.name} 已加入购物车`);
      } catch {
        // The login itself succeeded; the user can add the item again manually.
      }
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setCart([]);
    setUserMenuOpen(false);
    if (activeView === "admin") setActiveView("shop");
    setToast("已经安全退出");
  }

  async function updateQuantity(id: string, quantity: number) {
    try {
      await apiRequest(`/api/cart/${id}`, { method: "PATCH", body: JSON.stringify({ quantity }) });
      await refreshCart();
    } catch (caught) {
      setToast(caught instanceof Error ? caught.message : "数量更新失败");
    }
  }

  async function removeCartItem(id: string) {
    try {
      await apiRequest(`/api/cart/${id}`, { method: "DELETE" });
      await refreshCart();
      setToast("已从购物车移除");
    } catch (caught) {
      setToast(caught instanceof Error ? caught.message : "移除失败");
    }
  }

  function startAgent(prompt: string) {
    setPromptSeed({ id: Date.now(), text: prompt });
    setActiveView("ai");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function navigate(view: View) {
    setActiveView(view);
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function submitHeaderSearch() {
    setActiveView("shop");
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const headerSearch = useMemo(
    () => (
      <form className="header-search" onSubmit={(event) => { event.preventDefault(); submitHeaderSearch(); }}>
        <Search size={18} />
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜商品，或描述你的需求…" aria-label="搜索商品" />
        {query ? <button type="button" onClick={() => setQuery("")} aria-label="清除搜索"><X size={15} /></button> : null}
      </form>
    ),
    [query],
  );

  return (
    <div className="tunan-app">
      <div className="announcement-bar">
        <span><Sparkles size={14} /> 兔南 AI 买手 24 小时在线</span>
        <span className="announcement-bar__center">全场满 199 包邮 · 新用户注册即享 AI 专属选品</span>
        <span className="announcement-bar__right">D1 实时库存 <Bell size={13} /></span>
      </div>

      <header className="site-header">
        <div className="site-header__inner">
          <button className="brand" onClick={() => navigate("shop")} aria-label="兔南首页">
            <RabbitMark />
            <span className="brand__text"><strong>兔南</strong><small>会聊天的好物买手</small></span>
          </button>

          <nav className="desktop-nav" aria-label="主导航">
            {navItems.slice(0, 3).map((item) => {
              const Icon = item.icon;
              return <button key={item.key} className={activeView === item.key ? "is-active" : ""} onClick={() => navigate(item.key)}><Icon size={16} /> {item.label}</button>;
            })}
            {user?.role === "ADMIN" ? <button className={activeView === "admin" ? "is-active" : ""} onClick={() => navigate("admin")}><LayoutDashboard size={16} /> 运营后台</button> : null}
          </nav>

          <div className="header-search-wrap">{headerSearch}</div>

          <div className="header-actions">
            <button className="header-cart-button" onClick={() => setCartOpen(true)} aria-label="打开购物车">
              <ShoppingCart size={19} />
              {cartCount > 0 ? <span>{cartCount}</span> : null}
            </button>
            <div className="user-menu-wrap">
              <button className="header-user-button" onClick={() => user ? setUserMenuOpen((value) => !value) : setAuthOpen(true)}>
                <span className="header-user-avatar">{user ? user.displayName.slice(0, 1) : <UserRound size={17} />}</span>
                <span className="header-user-text"><strong>{user ? user.displayName : "登录"}</strong><small>{user ? (user.role === "ADMIN" ? "管理员" : "兔南会员") : "注册 / 登录"}</small></span>
                {user ? <ChevronDown size={14} /> : null}
              </button>
              {user && userMenuOpen ? (
                <div className="user-dropdown">
                  <div><strong>{user.displayName}</strong><span>@{user.username}</span></div>
                  <button onClick={() => navigate("orders")}><Package size={15} /> 我的订单</button>
                  {user.role === "ADMIN" ? <button onClick={() => navigate("admin")}><LayoutDashboard size={15} /> 运营后台</button> : null}
                  <button className="danger" onClick={() => void logout()}><LogOut size={15} /> 退出登录</button>
                </div>
              ) : null}
            </div>
            <button className="mobile-menu-toggle" onClick={() => setMobileMenuOpen((value) => !value)} aria-label="打开导航"><Menu size={21} /></button>
          </div>
        </div>
        {mobileMenuOpen ? (
          <div className="mobile-menu">
            <div className="mobile-search">{headerSearch}</div>
            {navItems.map((item) => {
              const Icon = item.icon;
              if (item.key === "admin" && user?.role !== "ADMIN") return null;
              return <button key={item.key} className={activeView === item.key ? "is-active" : ""} onClick={() => navigate(item.key)}><Icon size={17} /> {item.label}</button>;
            })}
            {!user ? <button onClick={() => { setMobileMenuOpen(false); setAuthOpen(true); }}><UserRound size={17} /> 登录 / 注册</button> : <button onClick={() => void logout()}><LogOut size={17} /> 退出登录</button>}
          </div>
        ) : null}
      </header>

      <div className="page-context-bar">
        <div><span>兔南</span><i>/</i><strong>{activeLabel}</strong></div>
        <span className="page-context-bar__tip"><Sparkles size={13} /> 不确定买什么？直接问 AI 买手</span>
      </div>

      <main>
        {loading ? (
          <div className="site-loading">
            <RabbitMark />
            <strong>兔南正在整理今日好物</strong>
            <span>同步商品、价格、库存与评价数据…</span>
          </div>
        ) : loadError ? (
          <div className="site-error">
            <RabbitMark />
            <h1>货架暂时有点忙</h1>
            <p>{loadError}</p>
            <button className="primary-button" onClick={() => window.location.reload()}>重新加载</button>
          </div>
        ) : (
          <>
            {activeView === "shop" ? (
              <StoreView
                categories={categories}
                products={products}
                stats={stats}
                query={query}
                selectedCategory={selectedCategory}
                onCategory={setSelectedCategory}
                onQueryChange={setQuery}
                onOpenProduct={setSelectedProduct}
                onAddToCart={addToCart}
                onStartAgent={startAgent}
              />
            ) : null}
            {activeView === "ai" ? <AgentView promptSeed={promptSeed} onOpenProduct={setSelectedProduct} onAddToCart={addToCart} /> : null}
            {activeView === "orders" ? <OrdersView user={user} refreshKey={ordersRefresh} onAuth={() => setAuthOpen(true)} onShop={() => navigate("shop")} /> : null}
            {activeView === "admin" ? <AdminView user={user} onAuth={() => setAuthOpen(true)} /> : null}
          </>
        )}
      </main>

      <footer className="site-footer">
        <div className="site-footer__main">
          <div className="site-footer__brand">
            <div className="brand brand--footer"><RabbitMark /><span className="brand__text"><strong>兔南</strong><small>会聊天的好物买手</small></span></div>
            <p>把真实商品数据、可解释的 Agent 决策和有温度的选择体验放在一起。</p>
            <span className="footer-badge"><Sparkles size={14} /> AI Shopping · Commerce OS</span>
          </div>
          <div className="footer-column"><strong>逛兔南</strong><button onClick={() => navigate("shop")}>今日精选</button><button onClick={() => navigate("ai")}>AI 智能导购</button><button onClick={() => navigate("orders")}>我的订单</button></div>
          <div className="footer-column"><strong>平台能力</strong><span>实时价格库存</span><span>商品知识库</span><span>Agent 执行轨迹</span><span>运营增长看板</span></div>
          <div className="footer-column"><strong>体验账号</strong><span>买家：buyer / 123456</span><span>管理员：admin / tunan2026</span><button className="footer-login" onClick={() => setAuthOpen(true)}>打开登录面板</button></div>
        </div>
        <div className="site-footer__bottom"><span>© 2026 兔南 TUNAN · AI 电商平台导购与运营系统</span><span>前后端与数据库已上线 · Cloudflare Worker + D1</span></div>
      </footer>

      <nav className="mobile-bottom-nav" aria-label="移动端主导航">
        {navItems.slice(0, 3).map((item) => {
          const Icon = item.icon;
          return <button key={item.key} className={activeView === item.key ? "is-active" : ""} onClick={() => navigate(item.key)}><Icon size={19} /><span>{item.label}</span></button>;
        })}
        <button onClick={() => setCartOpen(true)} className={cartOpen ? "is-active" : ""}><ShoppingCart size={19} /><span>购物车</span>{cartCount > 0 ? <i>{cartCount}</i> : null}</button>
      </nav>

      <AuthModal open={authOpen} onClose={() => { setAuthOpen(false); setPendingProduct(null); }} onAuth={handleAuth} />
      <CartDrawer
        open={cartOpen}
        user={user}
        items={cart}
        onClose={() => setCartOpen(false)}
        onOpenAuth={() => { setCartOpen(false); setAuthOpen(true); }}
        onQuantity={updateQuantity}
        onRemove={removeCartItem}
        onOrderCreated={() => {
          void refreshCart();
          setOrdersRefresh((value) => value + 1);
          setActiveView("orders");
          setToast("订单创建成功，可以在我的订单查看进度");
        }}
      />
      <ProductModal
        product={selectedProduct}
        user={user}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={addToCart}
        onOpenAuth={() => { setSelectedProduct(null); setAuthOpen(true); }}
      />

      {toast ? <div className="toast"><ShoppingBag size={17} /> {toast}</div> : null}
    </div>
  );
}
