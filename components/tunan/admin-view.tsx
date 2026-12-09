"use client";

import {
  Activity,
  Boxes,
  CircleDollarSign,
  LoaderCircle,
  MessageSquareText,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import type { DashboardData, User } from "./types";
import { apiRequest, formatDate, formatMoney, orderStatusText } from "./shared";

type Props = { user: User | null; onAuth: () => void };

type ProductDraft = {
  id?: string;
  name: string;
  subtitle: string;
  description: string;
  categoryId: string;
  price: string;
  originalPrice: string;
  stock: string;
  imageUrl: string;
  tagsText: string;
  specsText: string;
  status: string;
};

const emptyDraft: ProductDraft = {
  name: "",
  subtitle: "",
  description: "",
  categoryId: "",
  price: "",
  originalPrice: "",
  stock: "20",
  imageUrl: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=85",
  tagsText: "",
  specsText: '{\n  "材质": "待填写",\n  "规格": "标准款"\n}',
  status: "ACTIVE",
};

export function AdminView({ user, onAuth }: Props) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [draft, setDraft] = useState<ProductDraft | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (user?.role !== "ADMIN") {
      setData(null);
      return;
    }
    setLoading(true);
    setError("");
    apiRequest<DashboardData & { ok: boolean }>("/api/admin/dashboard")
      .then(setData)
      .catch((caught) => setError(caught instanceof Error ? caught.message : "运营数据加载失败"))
      .finally(() => setLoading(false));
  }, [user, refresh]);

  const categoryMax = useMemo(() => Math.max(...(data?.categories.map((item) => item.revenue) ?? [1]), 1), [data]);

  if (!user) {
    return (
      <div className="account-gate admin-gate">
        <span className="account-gate__icon"><ShieldCheck size={30} /></span>
        <span className="section-kicker">MERCHANT CONSOLE</span>
        <h1>运营后台需要管理员身份</h1>
        <p>使用演示账号「admin / tunan2026」登录，即可编辑商品、调整库存、处理订单和查看 Agent 运行记录。</p>
        <button className="primary-button" onClick={onAuth}>登录运营后台</button>
      </div>
    );
  }

  if (user.role !== "ADMIN") {
    return (
      <div className="account-gate admin-gate">
        <span className="account-gate__icon"><ShieldCheck size={30} /></span>
        <span className="section-kicker">MERCHANT CONSOLE</span>
        <h1>当前账号没有后台权限</h1>
        <p>请退出后使用管理员演示账号登录。普通用户仍然可以正常浏览、下单和使用 AI 导购。</p>
        <button className="primary-button" onClick={onAuth}>切换到管理员账号</button>
      </div>
    );
  }

  async function updateOrder(id: string, status: string) {
    setBusy(`order-${id}`);
    try {
      await apiRequest(`/api/admin/orders/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
      setRefresh((value) => value + 1);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "订单状态更新失败");
    } finally {
      setBusy("");
    }
  }

  async function updateProduct(id: string, payload: Record<string, unknown>) {
    setBusy(`product-${id}`);
    try {
      await apiRequest(`/api/admin/products/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
      setRefresh((value) => value + 1);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "商品更新失败");
    } finally {
      setBusy("");
    }
  }

  function newProduct() {
    setError("");
    setDraft({ ...emptyDraft, categoryId: data?.categoryOptions[0]?.id ?? "" });
  }

  function editProduct(product: DashboardData["products"][number]) {
    let tags: string[] = [];
    try { tags = JSON.parse(product.tags || "[]"); } catch { tags = []; }
    let specs: Record<string, string> = {};
    try { specs = JSON.parse(product.specs || "{}"); } catch { specs = {}; }
    setError("");
    setDraft({
      id: product.id,
      name: product.name,
      subtitle: product.subtitle,
      description: product.description,
      categoryId: product.categoryId,
      price: String(product.price / 100),
      originalPrice: product.originalPrice ? String(product.originalPrice / 100) : "",
      stock: String(product.stock),
      imageUrl: product.imageUrl,
      tagsText: tags.join(", "),
      specsText: JSON.stringify(specs, null, 2),
      status: product.status,
    });
  }

  async function saveProduct(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    let specs: Record<string, string>;
    try {
      const parsed = JSON.parse(draft.specsText || "{}");
      if (!parsed || Array.isArray(parsed) || typeof parsed !== "object") throw new Error();
      specs = Object.fromEntries(Object.entries(parsed).map(([key, value]) => [key, String(value)]));
    } catch {
      setError("规格参数需要是合法 JSON，例如 {\"材质\":\"纯棉\"}");
      return;
    }
    const tags = draft.tagsText.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean);
    const payload = {
      name: draft.name,
      subtitle: draft.subtitle,
      description: draft.description,
      categoryId: draft.categoryId,
      price: Math.round(Number(draft.price) * 100),
      originalPrice: draft.originalPrice ? Math.round(Number(draft.originalPrice) * 100) : null,
      stock: Math.floor(Number(draft.stock)),
      imageUrl: draft.imageUrl,
      tags,
      specs,
      status: draft.status,
    };
    setSaving(true);
    setError("");
    try {
      if (draft.id) {
        await apiRequest(`/api/admin/products/${draft.id}`, { method: "PATCH", body: JSON.stringify(payload) });
      } else {
        await apiRequest("/api/admin/products", { method: "POST", body: JSON.stringify(payload) });
      }
      setDraft(null);
      setRefresh((value) => value + 1);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "商品保存失败");
    } finally {
      setSaving(false);
    }
  }

  const lowStock = data?.products.filter((product) => product.stock < 15) ?? [];
  const bestCategory = data?.categories[0];
  const conversion = data && data.summary.aiRunCount > 0
    ? Math.min(99, Math.round((data.summary.orderCount / Math.max(data.summary.aiRunCount, 1)) * 100))
    : 0;

  return (
    <div className="admin-page">
      <section className="admin-head">
        <div>
          <span className="section-kicker">TUNAN MERCHANT</span>
          <h1>运营增长中心</h1>
          <p>商品、订单、库存、AI 导购和用户反馈，现在都可以在后台维护。</p>
        </div>
        <div className="admin-head__badge"><ShieldCheck size={17} /> 已登录：{user.displayName}</div>
      </section>

      {loading ? <div className="page-loading"><LoaderCircle className="spin" /> 正在汇总经营数据...</div> : null}
      {error && !draft ? <div className="inline-error">{error}</div> : null}

      {data ? (
        <>
          <div className="metric-grid">
            <article className="metric-card metric-card--hero">
              <span className="metric-icon"><CircleDollarSign size={19} /></span>
              <small>累计成交额 GMV</small>
              <strong>{formatMoney(data.summary.gmv)}</strong>
              <span className="metric-trend"><TrendingUp size={14} /> 交易闭环已打通</span>
            </article>
            <article className="metric-card">
              <span className="metric-icon metric-icon--mint"><ShoppingCart size={19} /></span>
              <small>累计订单</small>
              <strong>{data.summary.orderCount}</strong>
              <span>{data.summary.activeOrderCount} 笔处理中</span>
            </article>
            <article className="metric-card">
              <span className="metric-icon metric-icon--peach"><Users size={19} /></span>
              <small>注册用户</small>
              <strong>{data.summary.userCount}</strong>
              <span>演示账号与真实注册用户</span>
            </article>
            <article className="metric-card">
              <span className="metric-icon metric-icon--blue"><Sparkles size={19} /></span>
              <small>AI 导购运行</small>
              <strong>{data.summary.aiRunCount}</strong>
              <span>{data.summary.recommendationCount} 条推荐已留痕</span>
            </article>
          </div>

          <div className="admin-grid admin-grid--top">
            <section className="admin-panel category-chart">
              <div className="panel-heading"><div><span>品类表现</span><h2>成交额分布</h2></div><span className="panel-hint">按订单明细统计</span></div>
              <div className="bar-chart">
                {data.categories.map((category, index) => (
                  <div className="bar-row" key={category.name}>
                    <div><span>{category.name}</span><strong>{formatMoney(category.revenue)}</strong></div>
                    <div className="bar-track"><i style={{ width: `${Math.max(8, (category.revenue / categoryMax) * 100)}%`, animationDelay: `${index * 80}ms` }} /></div>
                  </div>
                ))}
              </div>
            </section>

            <section className="admin-panel ai-ops-card">
              <div className="panel-heading"><div><span>AI 经营简报</span><h2>今天先做这三件事</h2></div><Sparkles size={20} /></div>
              <div className="ops-insight">
                <span className="ops-insight__num">01</span>
                <div><strong>{lowStock.length ? `优先补货 ${lowStock[0]?.name}` : "库存状态健康"}</strong><p>{lowStock.length ? `当前有 ${lowStock.length} 件商品库存低于 15 件，可以直接在下方快速修改。` : "暂无明显缺货风险，可以继续观察 AI 推荐商品的库存变化。"}</p></div>
              </div>
              <div className="ops-insight">
                <span className="ops-insight__num">02</span>
                <div><strong>{bestCategory ? `${bestCategory.name}是当前成交主力` : "继续积累成交数据"}</strong><p>{bestCategory ? `建议把首页推荐位和 AI 导购话术向该品类倾斜，同时保留跨品类搭配推荐。` : "首笔订单完成后会生成品类洞察。"}</p></div>
              </div>
              <div className="ops-insight">
                <span className="ops-insight__num">03</span>
                <div><strong>导购转化参考值 {conversion}%</strong><p>AI 已完成 {data.summary.aiRunCount} 次导购运行，建议回看高意向问题并补充对应知识切片。</p></div>
              </div>
            </section>
          </div>

          <div className="admin-grid admin-grid--bottom">
            <section className="admin-panel recent-orders-panel">
              <div className="panel-heading"><div><span>订单运营</span><h2>最近订单</h2></div><button className="panel-link" onClick={() => setRefresh((value) => value + 1)}>刷新数据</button></div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>订单号</th><th>收货人</th><th>金额</th><th>状态</th><th>操作</th></tr></thead>
                  <tbody>
                    {data.orders.map((order) => {
                      const next = order.status === "PAID" ? "SHIPPED" : order.status === "SHIPPED" ? "COMPLETED" : "";
                      return (
                        <tr key={order.id}>
                          <td><strong>{order.orderNo}</strong><small>{formatDate(order.createdAt)}</small></td>
                          <td>{order.receiver}</td>
                          <td>{formatMoney(order.totalAmount)}</td>
                          <td><span className={`table-status table-status--${order.status.toLowerCase()}`}>{orderStatusText(order.status)}</span></td>
                          <td>{next ? <button className="table-action" onClick={() => void updateOrder(order.id, next)} disabled={busy === `order-${order.id}`}>{next === "SHIPPED" ? "确认发货" : "完成订单"}</button> : <span className="table-muted">已结束</span>}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="admin-panel agent-log-panel">
              <div className="panel-heading"><div><span>Agent 运行记录</span><h2>AI 正在思考什么</h2></div><Activity size={19} /></div>
              <div className="agent-log-list">
                {data.aiRuns.map((run) => (
                  <article key={run.id}>
                    <span className="agent-log-icon"><MessageSquareText size={15} /></span>
                    <div><strong>{run.query}</strong><p>{run.summary}</p><small>{run.intent} · {run.durationMs}ms · 推荐 {run.recommendationCount} 件</small></div>
                  </article>
                ))}
              </div>
            </section>
          </div>

          <section className="admin-panel inventory-panel">
            <div className="panel-heading">
              <div><span>商品管理</span><h2>商品、价格与库存</h2></div>
              <div className="inventory-head-actions"><span className="panel-hint">修改后立即同步商城前台</span><button className="panel-action" onClick={newProduct}><Plus size={14} /> 新增商品</button></div>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table admin-table--products">
                <thead><tr><th>商品</th><th>分类</th><th>价格</th><th>库存</th><th>状态</th><th>快捷操作</th></tr></thead>
                <tbody>
                  {data.products.map((product) => (
                    <tr key={product.id}>
                      <td><div className="admin-product-cell"><img src={product.imageUrl} alt={product.name} /><div><strong>{product.name}</strong><small>{product.subtitle}</small></div></div></td>
                      <td>{product.categoryName}</td>
                      <td>{formatMoney(product.price)}</td>
                      <td><span className={product.stock < 15 ? "stock-warn" : ""}>{product.stock}</span></td>
                      <td><span className={`table-status ${product.status === "ACTIVE" ? "table-status--active" : "table-status--inactive"}`}>{product.status === "ACTIVE" ? "在售" : "下架"}</span></td>
                      <td>
                        <div className="stock-actions">
                          <button className="edit-action" onClick={() => editProduct(product)}><Pencil size={11} /> 编辑</button>
                          <button onClick={() => void updateProduct(product.id, { stock: Math.max(0, product.stock - 1) })} disabled={busy === `product-${product.id}`}>-1</button>
                          <button onClick={() => void updateProduct(product.id, { stock: product.stock + 5 })} disabled={busy === `product-${product.id}`}>+5</button>
                          <button className="subtle" onClick={() => void updateProduct(product.id, { status: product.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" })} disabled={busy === `product-${product.id}`}>{product.status === "ACTIVE" ? "下架" : "上架"}</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="admin-footnote"><Boxes size={15} /> 所有修改都会写入 D1 数据库，并同步到前台商品页和 AI 导购。</div>
        </>
      ) : null}

      {draft ? (
        <div className="modal-backdrop admin-editor-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setDraft(null)}>
          <form className="admin-product-editor" onSubmit={saveProduct}>
            <div className="admin-product-editor__head">
              <div><span>{draft.id ? "EDIT PRODUCT" : "NEW PRODUCT"}</span><h2>{draft.id ? "编辑商品" : "新增商品"}</h2></div>
              <button type="button" className="drawer-close" onClick={() => setDraft(null)} aria-label="关闭"><X size={19} /></button>
            </div>
            {error ? <div className="form-error">{error}</div> : null}
            <div className="editor-grid">
              <label className="full-span"><span>商品名称</span><input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required /></label>
              <label className="full-span"><span>一句话卖点</span><input value={draft.subtitle} onChange={(event) => setDraft({ ...draft, subtitle: event.target.value })} required /></label>
              <label><span>商品分类</span><select value={draft.categoryId} onChange={(event) => setDraft({ ...draft, categoryId: event.target.value })} required>{data?.categoryOptions.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}</select></label>
              <label><span>状态</span><select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}><option value="ACTIVE">在售</option><option value="INACTIVE">下架</option></select></label>
              <label><span>售价（元）</span><input type="number" min="0.01" step="0.01" value={draft.price} onChange={(event) => setDraft({ ...draft, price: event.target.value })} required /></label>
              <label><span>划线价（元）</span><input type="number" min="0" step="0.01" value={draft.originalPrice} onChange={(event) => setDraft({ ...draft, originalPrice: event.target.value })} placeholder="选填" /></label>
              <label><span>库存</span><input type="number" min="0" step="1" value={draft.stock} onChange={(event) => setDraft({ ...draft, stock: event.target.value })} required /></label>
              <label><span>图片地址</span><input value={draft.imageUrl} onChange={(event) => setDraft({ ...draft, imageUrl: event.target.value })} required /></label>
              <label className="full-span"><span>商品详情</span><textarea rows={4} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} required /></label>
              <label className="full-span"><span>标签 <small>用逗号分隔</small></span><input value={draft.tagsText} onChange={(event) => setDraft({ ...draft, tagsText: event.target.value })} placeholder="降噪, 通勤, 长续航" /></label>
              <label className="full-span"><span>规格参数 JSON</span><textarea className="code-textarea" rows={5} value={draft.specsText} onChange={(event) => setDraft({ ...draft, specsText: event.target.value })} required /></label>
            </div>
            <div className="editor-preview">
              <img src={draft.imageUrl} alt="商品预览" />
              <div><span>前台预览</span><strong>{draft.name || "商品名称"}</strong><small>{draft.subtitle || "一句话卖点"}</small></div>
            </div>
            <div className="editor-actions">
              <button type="button" className="secondary-button" onClick={() => setDraft(null)}>取消</button>
              <button type="submit" className="primary-button" disabled={saving}>{saving ? <LoaderCircle size={16} className="spin" /> : <Save size={16} />} 保存并同步</button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
