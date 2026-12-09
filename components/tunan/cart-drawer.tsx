"use client";

import { CheckCircle2, ChevronLeft, LoaderCircle, LockKeyhole, Minus, Package, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import type { CartItem, User } from "./types";
import { apiRequest, formatMoney } from "./shared";

type Props = {
  open: boolean;
  user: User | null;
  items: CartItem[];
  onClose: () => void;
  onOpenAuth: () => void;
  onQuantity: (id: string, quantity: number) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
  onOrderCreated: (orderNo: string) => void;
};

export function CartDrawer({ open, user, items, onClose, onOpenAuth, onQuantity, onRemove, onOrderCreated }: Props) {
  const [checkout, setCheckout] = useState(false);
  const [receiver, setReceiver] = useState(user?.displayName ?? "张晓然");
  const [phone, setPhone] = useState("18800009999");
  const [region, setRegion] = useState("上海市 浦东新区");
  const [detail, setDetail] = useState("张江高科园区商城公寓 3 幢 1202 室");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [successOrder, setSuccessOrder] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (user?.displayName && !receiver) setReceiver(user.displayName);
  }, [user?.displayName]);

  useEffect(() => {
    if (!open) {
      setCheckout(false);
      setSuccessOrder("");
      setError("");
    }
  }, [open]);

  if (!open) return null;
  const total = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  async function submitOrder(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const result = await apiRequest<{ ok: boolean; order: { orderNo: string } }>("/api/orders", {
        method: "POST",
        body: JSON.stringify({ receiver, phone, region, detail, note }),
      });
      setSuccessOrder(result.order.orderNo);
      onOrderCreated(result.order.orderNo);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "结算失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="drawer-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <aside className="cart-drawer" aria-label="购物车">
        <div className="cart-drawer__head">
          <div>
            {checkout && !successOrder ? <button className="drawer-back" onClick={() => setCheckout(false)}><ChevronLeft size={18} /> 返回购物车</button> : null}
            <h2>{successOrder ? "下单成功" : checkout ? "确认收货信息" : "我的购物车"}</h2>
            <span>{successOrder ? "兔南已经收到你的订单" : checkout ? "填写地址后即可创建演示订单" : `${count} 件好物，慢慢挑`}</span>
          </div>
          <button className="drawer-close" onClick={onClose} aria-label="关闭"><X size={20} /></button>
        </div>

        {!user ? (
          <div className="cart-empty cart-empty--auth">
            <span className="cart-empty__icon"><ShoppingBag size={28} /></span>
            <h3>登录后把好物带回家</h3>
            <p>登录可以保存购物车、下单和查看 AI 导购记录。</p>
            <button className="primary-button" onClick={onOpenAuth}>登录 / 注册</button>
          </div>
        ) : successOrder ? (
          <div className="order-success">
            <span className="success-ring"><CheckCircle2 size={34} /></span>
            <h3>订单创建成功</h3>
            <p>订单号 <strong>{successOrder}</strong></p>
            <div className="success-summary"><Package size={18} /><span>我们会在 48 小时内为你安排发货，可在「我的订单」查看进度。</span></div>
            <button className="primary-button" onClick={onClose}>继续逛逛</button>
          </div>
        ) : checkout ? (
          <form className="checkout-form" onSubmit={submitOrder}>
            <div className="checkout-goods">
              {items.map((item) => <div key={item.id}><img src={item.imageUrl} alt={item.name} /><span>{item.name}<small>× {item.quantity}</small></span><strong>{formatMoney(item.price * item.quantity)}</strong></div>)}
            </div>
            <div className="form-grid">
              <label><span>收货人</span><input value={receiver} onChange={(event) => setReceiver(event.target.value)} required /></label>
              <label><span>手机号</span><input value={phone} onChange={(event) => setPhone(event.target.value)} required /></label>
              <label className="full-span"><span>所在地区</span><input value={region} onChange={(event) => setRegion(event.target.value)} required /></label>
              <label className="full-span"><span>详细地址</span><input value={detail} onChange={(event) => setDetail(event.target.value)} required /></label>
              <label className="full-span"><span>订单备注 <small>选填</small></span><input value={note} onChange={(event) => setNote(event.target.value)} placeholder="例如：放快递柜、工作日送达" /></label>
            </div>
            <div className="checkout-summary">
              <span>共 {count} 件商品</span><strong>{formatMoney(total)}</strong>
            </div>
            {error ? <div className="form-error">{error}</div> : null}
            <button className="primary-button checkout-submit" disabled={loading || items.length === 0}>
              {loading ? <LoaderCircle className="spin" size={18} /> : <LockKeyhole size={17} />}
              创建订单 · {formatMoney(total)}
            </button>
            <p className="checkout-note"><LockKeyhole size={13} /> 演示订单不会产生真实扣款，数据会写入兔南 D1 数据库。</p>
          </form>
        ) : (
          <>
            <div className="cart-items">
              {items.length === 0 ? (
                <div className="cart-empty">
                  <span className="cart-empty__icon"><ShoppingBag size={28} /></span>
                  <h3>购物车还是空的</h3>
                  <p>去逛逛 AI 今日精选，或者让兔南按你的预算挑几件。</p>
                  <button className="secondary-button" onClick={onClose}>先去看看</button>
                </div>
              ) : items.map((item) => (
                <article className="cart-item" key={item.id}>
                  <img src={item.imageUrl} alt={item.name} />
                  <div className="cart-item__info">
                    <strong>{item.name}</strong>
                    <span>{item.tags.slice(0, 2).join(" · ")}</span>
                    <div className="cart-item__bottom">
                      <b>{formatMoney(item.price)}</b>
                      <div className="quantity-stepper">
                        <button onClick={() => void onQuantity(item.id, item.quantity - 1)} aria-label="减少数量"><Minus size={14} /></button>
                        <span>{item.quantity}</span>
                        <button onClick={() => void onQuantity(item.id, item.quantity + 1)} disabled={item.quantity >= item.stock} aria-label="增加数量"><Plus size={14} /></button>
                      </div>
                    </div>
                  </div>
                  <button className="cart-remove" onClick={() => void onRemove(item.id)} aria-label="移除商品"><Trash2 size={16} /></button>
                </article>
              ))}
            </div>
            {items.length ? (
              <div className="cart-footer">
                <div className="cart-total"><span>合计 <small>满 199 包邮</small></span><strong>{formatMoney(total)}</strong></div>
                <button className="primary-button checkout-button" onClick={() => setCheckout(true)}>去结算 <span>{count}</span></button>
                <p><LockKeyhole size={13} /> 价格和库存已同步数据库</p>
              </div>
            ) : null}
          </>
        )}
      </aside>
    </div>
  );
}
