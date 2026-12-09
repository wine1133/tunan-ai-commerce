"use client";

import {
  Bot,
  Check,
  ChevronRight,
  LoaderCircle,
  MessageCircleQuestion,
  PackageCheck,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { Product, ProductDetail, User } from "./types";
import { apiRequest, formatDate, formatMoney, Stars } from "./shared";

type Props = {
  product: Product | null;
  user: User | null;
  onClose: () => void;
  onAddToCart: (product: Product) => void;
  onOpenAuth: () => void;
};

type QaMessage = { id: string; role: "user" | "assistant"; content: string; source?: string; steps?: number };

const quickQuestions = ["现在有现货吗？", "适合作为礼物吗？", "售后和退货怎么处理？"];

export function ProductModal({ product, user, onClose, onAddToCart, onOpenAuth }: Props) {
  const [detail, setDetail] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [tab, setTab] = useState<"detail" | "reviews" | "qa">("detail");
  const [qaInput, setQaInput] = useState("");
  const [qaLoading, setQaLoading] = useState(false);
  const [qaMessages, setQaMessages] = useState<QaMessage[]>([
    { id: "hello", role: "assistant", content: "关于这件商品的参数、库存、适用场景或售后，都可以直接问我。我会优先查商品知识库和实时库存。" },
  ]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewContent, setReviewContent] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!product) return;
    setTab("detail");
    setQaMessages([{ id: "hello", role: "assistant", content: "关于这件商品的参数、库存、适用场景或售后，都可以直接问我。我会优先查商品知识库和实时库存。" }]);
    setError("");
    void loadDetail(product.id);
  }, [product?.id]);

  async function loadDetail(id: string) {
    setLoading(true);
    try {
      const result = await apiRequest<{
        ok: boolean;
        product: Product;
        reviews: ProductDetail["reviews"];
        knowledge: ProductDetail["knowledge"];
      }>(`/api/products/${id}`);
      setDetail({ ...result.product, reviews: result.reviews, knowledge: result.knowledge });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "商品信息加载失败");
    } finally {
      setLoading(false);
    }
  }

  async function askQuestion(question: string) {
    if (!product || !question.trim() || qaLoading) return;
    const text = question.trim();
    setQaInput("");
    setQaMessages((current) => [...current, { id: crypto.randomUUID(), role: "user", content: text }]);
    setQaLoading(true);
    try {
      const result = await apiRequest<{ ok: boolean; reply: string; source: string; steps: unknown[] }>("/api/ai/product-qa", {
        method: "POST",
        body: JSON.stringify({ productId: product.id, question: text }),
      });
      setQaMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", content: result.reply, source: result.source, steps: result.steps.length }]);
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "暂时回答不了";
      setQaMessages((current) => [...current, { id: crypto.randomUUID(), role: "assistant", content: message }]);
    } finally {
      setQaLoading(false);
    }
  }

  async function submitReview() {
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!reviewContent.trim()) {
      setError("先写几句真实体验吧");
      return;
    }
    setReviewLoading(true);
    setError("");
    try {
      await apiRequest("/api/reviews", {
        method: "POST",
        body: JSON.stringify({ productId: product?.id, rating: reviewRating, content: reviewContent }),
      });
      setReviewOpen(false);
      setReviewContent("");
      if (product) await loadDetail(product.id);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "评价提交失败");
    } finally {
      setReviewLoading(false);
    }
  }

  if (!product) return null;
  const current = detail ?? { ...product, reviews: [], knowledge: [] };

  return (
    <div className="modal-backdrop product-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="product-modal" role="dialog" aria-modal="true" aria-label={product.name}>
        <button className="modal-close" onClick={onClose} aria-label="关闭"><X size={20} /></button>
        <div className="product-modal__gallery">
          <div className="product-modal__main-image">
            <img src={current.imageUrl} alt={current.name} />
            {current.promotionBadge ? <span className="product-badge">{current.promotionBadge}</span> : null}
          </div>
          <div className="product-gallery-note"><PackageCheck size={17} /> 图片为商品展示图，实际颜色以规格为准</div>
        </div>
        <div className="product-modal__info">
          <div className="product-modal__category">{current.categoryName} <ChevronRight size={13} /> 兔南严选</div>
          <h2>{current.name}</h2>
          <p className="product-modal__subtitle">{current.subtitle}</p>
          <div className="product-modal__rating"><Stars value={current.rating} /><span>{current.reviewCount} 条评价</span><span>已售 {current.salesCount.toLocaleString()}</span></div>
          <div className="product-modal__price">
            <strong>{formatMoney(current.price)}</strong>
            {current.originalPrice ? <span>{formatMoney(current.originalPrice)}</span> : null}
            {current.promotionDiscount ? <em>{current.promotionDiscount}</em> : null}
          </div>
          <div className="product-service-row">
            <span><Check size={14} /> 正品保障</span><span><Check size={14} /> 48h 发货</span><span><ShieldCheck size={14} /> 7 天安心退</span>
          </div>
          <div className="product-stock-row">
            <span className={current.stock > 0 ? "stock-live" : "stock-none"}><i />{current.stock > 0 ? `现货 ${current.stock} 件` : "暂时缺货"}</span>
            <span>满 199 包邮</span>
          </div>

          <div className="product-tabs" role="tablist">
            <button className={tab === "detail" ? "is-active" : ""} onClick={() => setTab("detail")}>商品详情</button>
            <button className={tab === "reviews" ? "is-active" : ""} onClick={() => setTab("reviews")}>真实评价 ({current.reviewCount})</button>
            <button className={tab === "qa" ? "is-active" : ""} onClick={() => setTab("qa")}><Sparkles size={14} /> 问兔南</button>
          </div>

          <div className="product-tab-panel">
            {loading ? <div className="panel-loading"><LoaderCircle className="spin" /> 正在读取商品资料...</div> : null}
            {!loading && tab === "detail" ? (
              <div className="product-detail-panel">
                <p>{current.description}</p>
                <div className="tag-list">{current.tags.map((tag) => <span key={tag}>#{tag}</span>)}</div>
                <div className="spec-grid">
                  {Object.entries(current.specs).map(([key, value]) => (
                    <div key={key}><span>{key}</span><strong>{String(value)}</strong></div>
                  ))}
                </div>
                <div className="knowledge-note"><Sparkles size={16} /> 兔南已整理 {detail?.knowledge.length ?? 0} 条商品知识，可用于售前问答与售后检索</div>
              </div>
            ) : null}
            {!loading && tab === "reviews" ? (
              <div className="reviews-panel">
                <div className="reviews-panel__head">
                  <span><strong>{current.rating}</strong><small>综合评分</small></span>
                  <button className="ghost-small" onClick={() => user ? setReviewOpen((value) => !value) : onOpenAuth()}>写评价</button>
                </div>
                {reviewOpen ? (
                  <div className="review-form">
                    <div className="review-stars">
                      {[1, 2, 3, 4, 5].map((value) => (
                        <button key={value} onClick={() => setReviewRating(value)} aria-label={`${value} 星`}>
                          <Star size={18} fill={value <= reviewRating ? "currentColor" : "none"} />
                        </button>
                      ))}
                    </div>
                    <textarea value={reviewContent} onChange={(event) => setReviewContent(event.target.value)} placeholder="分享这件商品真实的使用感受…" rows={3} />
                    <button className="primary-button small-button" onClick={submitReview} disabled={reviewLoading}>{reviewLoading ? "提交中..." : "提交评价"}</button>
                  </div>
                ) : null}
                <div className="review-list">
                  {(detail?.reviews ?? []).map((review) => (
                    <article key={review.id} className="review-card">
                      <div className="review-card__head"><strong>{review.userName}</strong><span>{formatDate(review.createdAt)}</span></div>
                      <div className="review-card__stars">{Array.from({ length: 5 }).map((_, index) => <Star key={index} size={12} fill={index < review.rating ? "currentColor" : "none"} />)}</div>
                      <p>{review.content}</p>
                      {review.tags.length ? <div className="review-tags">{review.tags.map((tag) => <span key={tag}>{tag}</span>)}</div> : null}
                    </article>
                  ))}
                </div>
              </div>
            ) : null}
            {!loading && tab === "qa" ? (
              <div className="product-qa-panel">
                <div className="product-qa-messages">
                  {qaMessages.map((message) => (
                    <div key={message.id} className={`qa-message qa-message--${message.role}`}>
                      {message.role === "assistant" ? <span className="qa-bot"><Bot size={14} /></span> : null}
                      <div>
                        <p>{message.content}</p>
                        {message.source ? <small><MessageCircleQuestion size={12} /> 依据：{message.source} · {message.steps} 个工具步骤</small> : null}
                      </div>
                    </div>
                  ))}
                  {qaLoading ? <div className="qa-typing"><span /><span /><span /></div> : null}
                </div>
                <div className="qa-quick">{quickQuestions.map((question) => <button key={question} onClick={() => askQuestion(question)}>{question}</button>)}</div>
                <form className="qa-composer" onSubmit={(event) => { event.preventDefault(); void askQuestion(qaInput); }}>
                  <input value={qaInput} onChange={(event) => setQaInput(event.target.value)} placeholder="问参数、库存、使用场景或售后…" />
                  <button disabled={!qaInput.trim() || qaLoading} aria-label="发送问题">发送</button>
                </form>
              </div>
            ) : null}
          </div>
          {error ? <div className="form-error">{error}</div> : null}
          <div className="product-modal__actions">
            <button className="primary-button" onClick={() => onAddToCart(current)} disabled={current.stock <= 0}>
              <ShoppingBag size={18} /> {current.stock > 0 ? "加入购物车" : "暂时缺货"}
            </button>
            <button className="secondary-button" onClick={() => setTab("qa")}><Sparkles size={18} /> 先问问兔南</button>
          </div>
        </div>
      </section>
    </div>
  );
}
