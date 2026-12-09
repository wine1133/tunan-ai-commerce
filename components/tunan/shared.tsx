"use client";

import { Star } from "lucide-react";

export function formatMoney(cents: number): string {
  return `¥${(cents / 100).toLocaleString("zh-CN", { maximumFractionDigits: 0 })}`;
}

export function formatDate(value: string): string {
  if (!value) return "";
  return value.replace("T", " ").slice(0, 16);
}

export function orderStatusText(status: string): string {
  return (
    {
      PAID: "待发货",
      SHIPPED: "已发货",
      COMPLETED: "已完成",
      CANCELLED: "已取消",
    }[status] ?? status
  );
}

export function RabbitMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className={compact ? "rabbit-mark rabbit-mark--compact" : "rabbit-mark"} aria-hidden="true">
      <svg viewBox="0 0 52 52" role="img">
        <path d="M15.2 8.4c2.2-3.1 5.6-2.4 6.4 1.3l2.5 12.2-7.6-2.6-1.3-10.9Z" fill="#ffb18f" />
        <path d="M36.8 8.4c-2.2-3.1-5.6-2.4-6.4 1.3l-2.5 12.2 7.6-2.6 1.3-10.9Z" fill="#ffb18f" />
        <path d="M11.8 27.3c0-8.7 6.3-15.2 14.2-15.2s14.2 6.5 14.2 15.2c0 9.3-6.2 16.4-14.2 16.4s-14.2-7.1-14.2-16.4Z" fill="#fff4eb" />
        <circle cx="21.5" cy="27.2" r="1.6" fill="#263a30" />
        <circle cx="30.5" cy="27.2" r="1.6" fill="#263a30" />
        <path d="M23.4 32.4c1.7 1.3 3.5 1.3 5.2 0" fill="none" stroke="#d96b48" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M11.5 29.2c-4.9-.7-6.8 2.8-4.4 5.3 1.5 1.6 4.2 1.7 6.4.5M40.5 29.2c4.9-.7 6.8 2.8 4.4 5.3-1.5 1.6-4.2 1.7-6.4.5" fill="none" stroke="#ff8d67" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Stars({ value, compact = false }: { value: number; compact?: boolean }) {
  return (
    <span className={compact ? "stars stars--compact" : "stars"} aria-label={`${value} 分`}>
      <Star size={compact ? 12 : 14} fill="currentColor" />
      <strong>{value.toFixed(1)}</strong>
    </span>
  );
}

export function ApiStatus({ error }: { error?: string | null }) {
  if (!error) return null;
  return <div className="inline-error">{error}</div>;
}

export async function apiRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...init?.headers,
    },
  });
  const data = (await response.json().catch(() => ({}))) as T & { message?: string };
  if (!response.ok) throw new Error(data?.message || "请求失败，请稍后重试");
  return data;
}
