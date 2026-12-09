"use client";

import {
  Bot,
  Check,
  CircleDot,
  Clock3,
  Database,
  LoaderCircle,
  MessageSquareText,
  Send,
  ShoppingBag,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { AgentResult, Product, PromptSeed } from "./types";
import { apiRequest, formatMoney } from "./shared";

type ChatMessage = {
  id: string;
  role: "assistant" | "user";
  content: string;
  recommendations?: Product[];
};

type Props = {
  promptSeed: PromptSeed;
  onOpenProduct: (product: Product) => void;
  onAddToCart: (product: Product) => void;
};

const starters = [
  "500 元内通勤降噪耳机",
  "预算 300，想买个居家氛围好物",
  "送给爱喝咖啡的朋友",
  "帮我挑一双日常慢跑鞋",
];

export function AgentView({ promptSeed, onOpenProduct, onAddToCart }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "我是兔南 AI 买手。告诉我预算、使用场景、送给谁，或者你最在意的点，我会调用真实商品、价格、库存和口碑数据帮你挑。",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastResult, setLastResult] = useState<AgentResult | null>(null);
  const [error, setError] = useState("");
  const handledPrompt = useRef(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!promptSeed || handledPrompt.current === promptSeed.id) return;
    handledPrompt.current = promptSeed.id;
    void ask(promptSeed.text);
  }, [promptSeed]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function ask(text: string) {
    const message = text.trim();
    if (!message || loading) return;
    setInput("");
    setError("");
    setMessages((current) => [...current, { id: crypto.randomUUID(), role: "user", content: message }]);
    setLoading(true);
    try {
      const result = await apiRequest<AgentResult & { ok: boolean }>("/api/ai/chat", {
        method: "POST",
        body: JSON.stringify({ message }),
      });
      setLastResult(result);
      setMessages((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          content: result.reply,
          recommendations: result.recommendations,
        },
      ]);
    } catch (caught) {
      const messageText = caught instanceof Error ? caught.message : "AI 买手暂时走神了";
      setError(messageText);
      setMessages((current) => [
        ...current,
        { id: crypto.randomUUID(), role: "assistant", content: `抱歉，${messageText}。再试一次就好。` },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="agent-page">
      <section className="agent-intro">
        <div>
          <span className="section-kicker">AI BUYER STUDIO</span>
          <h1>把购物需求说出来，<br /><span>剩下的交给兔南。</span></h1>
          <p>每一次推荐都能看到推理过程：理解需求、检索商品、核验实时数据、读取口碑，再给出建议。</p>
        </div>
        <div className="agent-intro__stats">
          <span><Check size={15} /> Function Tool 实时核验</span>
          <span><Database size={15} /> 商品知识库检索</span>
          <span><Clock3 size={15} /> 平均 1.2 秒响应</span>
        </div>
      </section>

      <div className="agent-layout">
        <section className="agent-chat-panel">
          <div className="agent-chat-panel__head">
            <div className="agent-identity">
              <span className="agent-avatar"><Bot size={20} /></span>
              <span><strong>兔南 AI 买手</strong><small><i className="live-dot" /> 正在使用实时商城数据</small></span>
            </div>
            <span className="agent-mode-tag">Agent Runtime</span>
          </div>

          <div className="agent-chat-scroll" ref={scrollRef}>
            {messages.map((message) => (
              <div key={message.id} className={`chat-row chat-row--${message.role}`}>
                {message.role === "assistant" ? <span className="chat-avatar"><Sparkles size={16} /></span> : null}
                <div className="chat-bubble-wrap">
                  <div className="chat-bubble">{message.content}</div>
                  {message.recommendations?.length ? (
                    <div className="chat-recommendations">
                      {message.recommendations.map((product, index) => (
                        <article className="chat-product" key={product.id}>
                          <button className="chat-product__image" onClick={() => onOpenProduct(product)}>
                            <img src={product.imageUrl} alt={product.name} />
                          </button>
                          <div className="chat-product__body">
                            <div className="chat-product__top">
                              <span className="match-score">匹配 {product.score ?? 92}%</span>
                              {index === 0 ? <span className="top-pick">首选</span> : null}
                            </div>
                            <h3>{product.name}</h3>
                            <p>{product.reason}</p>
                            <div className="chat-product__bottom">
                              <strong>{formatMoney(product.price)}</strong>
                              <div>
                                <button className="ghost-small" onClick={() => onOpenProduct(product)}>看细节</button>
                                <button className="solid-small" onClick={() => onAddToCart(product)}><ShoppingBag size={14} /> 加购</button>
                              </div>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : null}
                </div>
              </div>
            ))}
            {loading ? (
              <div className="chat-row chat-row--assistant">
                <span className="chat-avatar"><Sparkles size={16} /></span>
                <div className="chat-bubble chat-bubble--loading">
                  <span /><span /><span />
                  <small>正在调用商品工具核验价格与库存</small>
                </div>
              </div>
            ) : null}
          </div>

          <div className="agent-starters">
            {starters.map((starter) => (
              <button key={starter} onClick={() => ask(starter)} disabled={loading}>{starter}</button>
            ))}
          </div>
          {lastResult?.followUps?.length ? (
            <div className="follow-ups">
              <span>继续追问</span>
              {lastResult.followUps.map((followUp) => <button key={followUp} onClick={() => ask(followUp)} disabled={loading}>{followUp}</button>)}
            </div>
          ) : null}
          <form
            className="agent-composer"
            onSubmit={(event) => {
              event.preventDefault();
              void ask(input);
            }}
          >
            <WandSparkles size={19} />
            <input value={input} onChange={(event) => setInput(event.target.value)} placeholder="说出预算、场景、偏好……" />
            <button type="submit" disabled={loading || !input.trim()} aria-label="发送">
              {loading ? <LoaderCircle size={18} className="spin" /> : <Send size={18} />}
            </button>
          </form>
          {error ? <p className="agent-error">{error}</p> : null}
        </section>

        <aside className="agent-trace-panel">
          <div className="trace-panel__head">
            <span><CircleDot size={17} /> Agent 执行轨迹</span>
            <span>{lastResult ? `${lastResult.durationMs} ms` : "等待问题"}</span>
          </div>
          <div className="trace-summary">
            <div className="trace-summary__icon"><Sparkles size={18} /></div>
            <div>
              <strong>{lastResult ? lastResult.intent : "可解释推荐引擎"}</strong>
              <p>{lastResult?.summary ?? "每次推荐都会留下工具调用和决策步骤，避免 AI 黑盒。"}</p>
            </div>
          </div>
          <div className="trace-list">
            {(lastResult?.steps?.length ? lastResult.steps : [
              { title: "理解需求", toolName: "intent.parse", detail: "解析预算、场景与偏好" },
              { title: "检索商品", toolName: "product.search", detail: "按真实商品库召回候选" },
              { title: "核验数据", toolName: "stock.price.check", detail: "查询实时价格与库存" },
              { title: "生成推荐", toolName: "recommendation.submit", detail: "给出带理由的选择" },
            ]).map((step, index) => (
              <div className="trace-step" key={`${step.title}-${index}`}>
                <span className="trace-step__dot">{index + 1}</span>
                <div>
                  <strong>{step.title}</strong>
                  <p>{step.detail}</p>
                  <small>{step.toolName}</small>
                </div>
              </div>
            ))}
          </div>
          <div className="tool-grid">
            <span><Database size={14} /> 商品库</span>
            <span><ShoppingBag size={14} /> 价格库存</span>
            <span><MessageSquareText size={14} /> 评价知识</span>
            <span><Sparkles size={14} /> 智能排序</span>
          </div>
          <div className="trace-note">
            <strong>为什么更可信？</strong>
            <p>价格、库存和订单信息不由模型猜测，全部来自商城数据库与工具调用。</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
