"use client";

import {
  BadgeCheck,
  ChevronRight,
  Heart,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
  WandSparkles,
} from "lucide-react";
import { useMemo, useState } from "react";
import type { Category, Product } from "./types";
import { formatMoney, Stars } from "./shared";

type Props = {
  categories: Category[];
  products: Product[];
  stats: { productCount: number; reviewCount: number; aiRunCount: number; gmv: number } | null;
  query: string;
  selectedCategory: string;
  onCategory: (id: string) => void;
  onQueryChange: (value: string) => void;
  onOpenProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onStartAgent: (prompt: string) => void;
};

export function ProductCard({
  product,
  onOpen,
  onAdd,
  compact = false,
  index = 0,
}: {
  product: Product;
  onOpen: () => void;
  onAdd: () => void;
  compact?: boolean;
  index?: number;
}) {
  return (
    <article className={`product-card ${compact ? "product-card--compact" : ""}`} style={{ animationDelay: `${index * 45}ms` }}>
      <button className="product-card__image" onClick={onOpen} aria-label={`查看 ${product.name}`}>
        <img src={product.imageUrl} alt={product.name} loading="lazy" />
        <span className="product-card__shade" />
        {product.promotionBadge ? <span className="product-badge">{product.promotionBadge}</span> : null}
        <span className="product-card__view">查看细节</span>
      </button>
      <div className="product-card__body">
        <div className="product-card__meta">
          <span>{product.categoryName}</span>
          <span className="product-card__sales">已售 {product.salesCount.toLocaleString()}</span>
        </div>
        <button className="product-card__title" onClick={onOpen}>
          {product.name}
        </button>
        <p className="product-card__subtitle">{product.subtitle}</p>
        <div className="product-card__rating">
          <Stars value={product.rating} compact />
          <span>{product.reviewCount} 条评价</span>
        </div>
        <div className="product-card__bottom">
          <div className="price-block">
            <span className="price-now">{formatMoney(product.price)}</span>
            {product.originalPrice ? <span className="price-was">{formatMoney(product.originalPrice)}</span> : null}
          </div>
          <button className="round-add-button" onClick={onAdd} aria-label={`加入购物车：${product.name}`}>
            <ShoppingBag size={18} />
          </button>
        </div>
      </div>
    </article>
  );
}

export function StoreView({
  categories,
  products,
  stats,
  query,
  selectedCategory,
  onCategory,
  onQueryChange,
  onOpenProduct,
  onAddToCart,
  onStartAgent,
}: Props) {
  const [heroInput, setHeroInput] = useState("");
  const [sort, setSort] = useState("recommended");
  const [priceBand, setPriceBand] = useState("all");

  const heroProduct = products.find((product) => product.id === "p-headphone") ?? products[0];
  const aiPicks = products.filter((product) => ["p-headphone", "p-serum", "p-backpack"].includes(product.id));

  const filteredProducts = useMemo(() => {
    let list = [...products];
    if (selectedCategory !== "all") list = list.filter((product) => product.categoryId === selectedCategory);
    const normalized = query.trim().toLowerCase();
    if (normalized) {
      list = list.filter((product) =>
        [product.name, product.subtitle, product.description, product.categoryName, ...product.tags]
          .join(" ")
          .toLowerCase()
          .includes(normalized),
      );
    }
    if (priceBand === "under300") list = list.filter((product) => product.price < 30000);
    if (priceBand === "300to600") list = list.filter((product) => product.price >= 30000 && product.price < 60000);
    if (priceBand === "over600") list = list.filter((product) => product.price >= 60000);
    if (sort === "priceAsc") list.sort((a, b) => a.price - b.price);
    if (sort === "priceDesc") list.sort((a, b) => b.price - a.price);
    if (sort === "rating") list.sort((a, b) => b.rating - a.rating);
    if (sort === "recommended") list.sort((a, b) => b.salesCount - a.salesCount);
    return list;
  }, [priceBand, products, query, selectedCategory, sort]);

  function submitHero() {
    const text = heroInput.trim();
    if (text) onStartAgent(text);
  }

  return (
    <div className="store-view">
      <section className="hero-section">
        <div className="hero-section__texture" aria-hidden="true" />
        <div className="hero-copy">
          <div className="eyebrow-pill">
            <Sparkles size={15} />
            兔南 AI 买手 · 不瞎推，只推合适的
          </div>
          <h1>
            好物不用挑，
            <br />
            <span>兔南替你想。</span>
          </h1>
          <p className="hero-lead">
            说出你的预算、场景和小偏好，AI 会结合真实价格、库存与口碑，给出有理由的选择。
          </p>
          <div className="hero-ai-input">
            <WandSparkles size={20} />
            <input
              value={heroInput}
              onChange={(event) => setHeroInput(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && submitHero()}
              placeholder="例如：500 元内，通勤降噪耳机"
              aria-label="输入你的购物需求"
            />
            <button onClick={submitHero}>
              让兔南帮选
              <ChevronRight size={17} />
            </button>
          </div>
          <div className="hero-prompts" aria-label="推荐问题">
            {["500 元内通勤降噪耳机", "送妈妈的温和护肤礼盒", "周末露营轻装清单"].map((prompt) => (
              <button key={prompt} onClick={() => onStartAgent(prompt)}>
                {prompt}
              </button>
            ))}
          </div>
          <div className="hero-proof">
            <span><BadgeCheck size={16} /> 真实库存</span>
            <span><ShieldCheck size={16} /> 可解释推荐</span>
            <span><PackageCheck size={16} /> 7 天安心退</span>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-orbit hero-orbit--one" aria-hidden="true" />
          <div className="hero-orbit hero-orbit--two" aria-hidden="true" />
          <div className="hero-product-frame">
            {heroProduct ? <img src={heroProduct.imageUrl} alt={heroProduct.name} /> : null}
            <div className="hero-product-frame__label">
              <span>AI 今日首选</span>
              <strong>{heroProduct?.name ?? "通勤好物"}</strong>
            </div>
          </div>
          <div className="floating-note floating-note--score">
            <span className="floating-note__icon"><Star size={15} fill="currentColor" /></span>
            <span><strong>4.9</strong> 口碑评分</span>
          </div>
          <div className="floating-note floating-note--reason">
            <span className="live-dot" />
            <span><strong>降噪 40dB</strong><br />地铁通勤刚刚好</span>
          </div>
          <div className="floating-note floating-note--stock">
            <PackageCheck size={17} />
            <span><strong>现货 42 件</strong><br />今日下单 48h 发出</span>
          </div>
          <div className="hero-rabbit-bubble">
            <span className="hero-rabbit-bubble__face">兔</span>
            <span>我查过库存和评价了，放心选。</span>
          </div>
        </div>

        <div className="hero-stats">
          <div><strong>{stats?.productCount ?? products.length}</strong><span>严选好物</span></div>
          <div><strong>{stats?.reviewCount ?? 0}</strong><span>真实评价</span></div>
          <div><strong>{stats?.aiRunCount ?? 0}</strong><span>AI 已完成决策</span></div>
          <div><strong>24h</strong><span>AI 买手在线</span></div>
        </div>
      </section>

      <section className="content-section category-section">
        <div className="section-heading">
          <div>
            <span className="section-kicker">按心情逛</span>
            <h2>今天想把生活过成什么样？</h2>
          </div>
          <button className="text-link" onClick={() => onCategory("all")}>查看全部 <ChevronRight size={16} /></button>
        </div>
        <div className="category-grid">
          {categories.map((category) => (
            <button
              key={category.id}
              className={`category-card ${selectedCategory === category.id ? "is-active" : ""}`}
              onClick={() => onCategory(category.id)}
            >
              <span className="category-card__icon">{category.icon}</span>
              <span>
                <strong>{category.name}</strong>
                <small>{category.description}</small>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="content-section ai-picks-section">
        <div className="section-heading section-heading--center-mobile">
          <div>
            <span className="section-kicker">AI 今日精选</span>
            <h2>不是卖得最贵，是最懂你现在需要</h2>
          </div>
          <button className="soft-link-button" onClick={() => onStartAgent("最近有什么值得买？帮我看三件")}>
            <Sparkles size={16} /> 再问兔南一次
          </button>
        </div>
        <div className="ai-picks-grid">
          {aiPicks.map((product, index) => (
            <article className="ai-pick-card" key={product.id}>
              <div className="ai-pick-card__index">0{index + 1}</div>
              <button className="ai-pick-card__image" onClick={() => onOpenProduct(product)}>
                <img src={product.imageUrl} alt={product.name} />
              </button>
              <div className="ai-pick-card__content">
                <span className="ai-mini-label"><Sparkles size={13} /> AI 推荐理由</span>
                <h3>{product.name}</h3>
                <p>{product.tags.slice(0, 2).join(" · ")}，{product.rating} 分口碑，{product.stock} 件现货。</p>
                <div className="ai-pick-card__footer">
                  <strong>{formatMoney(product.price)}</strong>
                  <button onClick={() => onAddToCart(product)}>加入购物车</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="content-section products-section">
        <div className="section-heading">
          <div>
            <span className="section-kicker">认真选过的好东西</span>
            <h2>今日值得买</h2>
          </div>
          <span className="product-count-label">{filteredProducts.length} 件好物</span>
        </div>
        <div className="filter-bar">
          <div className="filter-bar__left">
            <button className={selectedCategory === "all" ? "filter-chip is-active" : "filter-chip"} onClick={() => onCategory("all")}>全部</button>
            {categories.slice(0, 4).map((category) => (
              <button key={category.id} className={selectedCategory === category.id ? "filter-chip is-active" : "filter-chip"} onClick={() => onCategory(category.id)}>
                {category.name}
              </button>
            ))}
          </div>
          <div className="filter-bar__right">
            <select value={priceBand} onChange={(event) => setPriceBand(event.target.value)} aria-label="价格区间">
              <option value="all">价格不限</option>
              <option value="under300">300 元以下</option>
              <option value="300to600">300 - 600 元</option>
              <option value="over600">600 元以上</option>
            </select>
            <select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="排序方式">
              <option value="recommended">推荐排序</option>
              <option value="rating">评分优先</option>
              <option value="priceAsc">价格从低到高</option>
              <option value="priceDesc">价格从高到低</option>
            </select>
          </div>
        </div>
        {query ? <p className="search-result-note">正在搜索「{query}」 <button onClick={() => onQueryChange("")}>清除</button></p> : null}
        <div className="product-grid">
          {filteredProducts.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              index={index}
              onOpen={() => onOpenProduct(product)}
              onAdd={() => onAddToCart(product)}
            />
          ))}
        </div>
        {filteredProducts.length === 0 ? (
          <div className="empty-result">
            <span>没有找到完全匹配的好物</span>
            <p>试试换个关键词，或者让兔南根据场景帮你找。</p>
            <button className="primary-button" onClick={() => onStartAgent(query || "帮我推荐几件最近值得买的商品")}>让 AI 帮找</button>
          </div>
        ) : null}
      </section>

      <section className="trust-section">
        <div className="trust-card"><Truck size={22} /><span><strong>满 199 包邮</strong><small>日常订单 48h 内发出</small></span></div>
        <div className="trust-card"><ShieldCheck size={22} /><span><strong>正品与价格保障</strong><small>AI 只使用实时业务数据</small></span></div>
        <div className="trust-card"><Heart size={22} /><span><strong>7 天安心退</strong><small>售后规则清晰可查</small></span></div>
        <div className="trust-card"><Search size={22} /><span><strong>真实评价驱动</strong><small>推荐有依据，不刷空话</small></span></div>
      </section>
    </div>
  );
}
