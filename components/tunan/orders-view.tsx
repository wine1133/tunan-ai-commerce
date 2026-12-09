"use client";

import { Check, CheckCircle2, Circle, Clock3, Package, ShoppingBag, Sparkles, Truck, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import type { Order, User } from "./types";
import { apiRequest, formatDate, formatMoney, orderStatusText } from "./shared";

type Props = {
  user: User | null;
  refreshKey: number;
  onAuth: () => void;
  onShop: () => void;
};

const stages = [
  { key: "PAID", label: "已付款", icon: Check },
  { key: "SHIPPED", label: "已发货", icon: Truck },
  { key: "COMPLETED", label: "已完成", icon: CheckCircle2 },
];

export function OrdersView({ user, refreshKey, onAuth, onShop }: Props) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      setOrders([]);
      return;
    }
    setLoading(true);
    setError("");
    apiRequest<{ ok: boolean; orders: Order[] }>("/api/orders")
      .then((result) => setOrders(result.orders))
      .catch((caught) => setError(caught instanceof Error ? caught.message : "订单加载失败"))
      .finally(() => setLoading(false));
  }, [user, refreshKey]);

  if (!user) {
    return (
      <div className="account-gate">
        <span className="account-gate__icon"><ShoppingBag size={30} /></span>
        <span className="section-kicker">MY ORDERS</span>
        <h1>登录后查看你的订单</h1>
        <p>用演示账号「buyer / 123456」可以立刻查看已经准备好的订单和 AI 导购记录。</p>
        <button className="primary-button" onClick={onAuth}>登录 / 注册</button>
      </div>
    );
  }

  return (
    <div className="orders-page">
      <section className="orders-head">
        <div>
          <span className="section-kicker">MY TUNAN</span>
          <h1>{user.displayName}，你的好物正在路上。</h1>
          <p>订单状态、商品明细和售后入口都在这里。需要帮助时，也可以直接问兔南。</p>
        </div>
        <div className="orders-head__card">
          <Sparkles size={20} />
          <span><strong>AI 售后助手</strong><small>订单状态与售后规则均可实时查询</small></span>
        </div>
      </section>

      {loading ? <div className="page-loading"><Clock3 className="spin" /> 正在读取订单...</div> : null}
      {error ? <div className="inline-error">{error}</div> : null}
      {!loading && orders.length === 0 ? (
        <div className="empty-orders">
          <span><Package size={30} /></span>
          <h2>还没有订单</h2>
          <p>从今天开始，让兔南帮你挑一件真正合适的东西。</p>
          <button className="primary-button" onClick={onShop}>去逛好物</button>
        </div>
      ) : null}

      <div className="order-list">
        {orders.map((order) => {
          const currentIndex = stages.findIndex((stage) => stage.key === order.status);
          return (
            <article className="order-card" key={order.id}>
              <div className="order-card__head">
                <div>
                  <span className="order-number">{formatDate(order.createdAt)} · {order.orderNo}</span>
                  <strong>{orderStatusText(order.status)}</strong>
                </div>
                <div className={`order-status-badge order-status-badge--${order.status.toLowerCase()}`}>
                  {order.status === "CANCELLED" ? <XCircle size={14} /> : <Circle size={9} fill="currentColor" />}
                  {orderStatusText(order.status)}
                </div>
              </div>
              {order.status !== "CANCELLED" ? (
                <div className="order-progress">
                  {stages.map((stage, index) => {
                    const Icon = stage.icon;
                    const active = index <= currentIndex;
                    return (
                      <div className={`order-progress__step ${active ? "is-active" : ""}`} key={stage.key}>
                        <span><Icon size={15} /></span>
                        <small>{stage.label}</small>
                        {index < stages.length - 1 ? <i /> : null}
                      </div>
                    );
                  })}
                </div>
              ) : null}
              <div className="order-card__items">
                {order.items.map((item, index) => (
                  <div className="order-item-row" key={`${order.id}-${index}`}>
                    <img src={item.imageUrl} alt={item.productName} />
                    <span><strong>{item.productName}</strong><small>{formatMoney(item.price)} × {item.quantity}</small></span>
                    <b>{formatMoney(item.price * item.quantity)}</b>
                  </div>
                ))}
              </div>
              <div className="order-card__foot">
                <div className="order-address"><strong>{order.receiver} · {order.phone}</strong><span>{order.address}</span></div>
                <div className="order-total"><span>实付</span><strong>{formatMoney(order.totalAmount)}</strong></div>
              </div>
              <div className="order-actions">
                <button>查看物流</button>
                <button>申请售后</button>
                <button className="order-ai-button"><Sparkles size={14} /> 问兔南</button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
