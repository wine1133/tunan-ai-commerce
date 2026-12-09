"use client";

import { Eye, EyeOff, LoaderCircle, LogIn, ShieldCheck, UserRound, X } from "lucide-react";
import { FormEvent, useState } from "react";
import type { User } from "./types";
import { apiRequest, RabbitMark } from "./shared";

type Props = {
  open: boolean;
  onClose: () => void;
  onAuth: (user: User) => void;
};

export function AuthModal({ open, onClose, onAuth }: Props) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!open) return null;

  async function submitCredentials(nextUsername: string, nextPassword: string) {
    setError("");
    setLoading(true);
    try {
      const result = await apiRequest<{ ok: boolean; user: User }>("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ username: nextUsername, password: nextPassword }),
      });
      onAuth(result.user);
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "登录失败");
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (mode === "login") {
      await submitCredentials(username, password);
      return;
    }
    setError("");
    setLoading(true);
    try {
      const result = await apiRequest<{ ok: boolean; user: User }>("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ username, displayName, password }),
      });
      onAuth(result.user);
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "注册失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="auth-modal" role="dialog" aria-modal="true" aria-label="登录兔南">
        <button className="modal-close" onClick={onClose} aria-label="关闭"><X size={19} /></button>
        <div className="auth-modal__brand">
          <RabbitMark />
          <span><strong>兔南</strong><small>会聊天的好物买手</small></span>
        </div>
        <div className="auth-tabs">
          <button className={mode === "login" ? "is-active" : ""} onClick={() => { setMode("login"); setError(""); }}>账号登录</button>
          <button className={mode === "register" ? "is-active" : ""} onClick={() => { setMode("register"); setError(""); }}>新用户注册</button>
        </div>
        <form onSubmit={handleSubmit} className="auth-form">
          {mode === "register" ? (
            <label>
              <span>怎么称呼你</span>
              <div className="field-with-icon"><UserRound size={17} /><input value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="例如：小满" required /></div>
            </label>
          ) : null}
          <label>
            <span>登录账号</span>
            <div className="field-with-icon"><UserRound size={17} /><input value={username} onChange={(event) => setUsername(event.target.value)} placeholder="请输入账号" autoComplete="username" required /></div>
          </label>
          <label>
            <span>密码</span>
            <div className="field-with-icon">
              <ShieldCheck size={17} />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={mode === "register" ? "至少 6 位" : "请输入密码"}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                required
              />
              <button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "隐藏密码" : "显示密码"}>
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>
          {error ? <div className="form-error">{error}</div> : null}
          <button className="primary-button auth-submit" disabled={loading}>
            {loading ? <LoaderCircle size={18} className="spin" /> : <LogIn size={18} />}
            {mode === "login" ? "进入兔南" : "注册并开始逛"}
          </button>
        </form>

        {mode === "login" ? (
          <div className="demo-accounts">
            <div className="demo-accounts__head"><span>一键体验账号</span><small>演示环境已预置数据</small></div>
            <button onClick={() => void submitCredentials("buyer", "123456")} disabled={loading}>
              <span className="demo-avatar demo-avatar--user">买</span>
              <span><strong>普通用户 · buyer</strong><small>购物车、订单、AI 导购、商品评价</small></span>
            </button>
            <button onClick={() => void submitCredentials("admin", "tunan2026")} disabled={loading}>
              <span className="demo-avatar demo-avatar--admin">运</span>
              <span><strong>运营管理员 · admin</strong><small>经营看板、库存、订单与 Agent 记录</small></span>
            </button>
          </div>
        ) : (
          <p className="auth-note">注册后可以保存购物车、订单和 AI 导购记录。我们不会把密码明文写入数据库。</p>
        )}
      </section>
    </div>
  );
}
