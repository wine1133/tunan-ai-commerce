import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "兔南｜AI 电商平台导购与运营增长系统",
  description:
    "兔南把 AI 智能导购、商品交易闭环和商家运营增长放在同一个平台：会理解需求、核验真实库存价格，也能给出有理由的推荐。",
  applicationName: "兔南",
  keywords: ["兔南", "AI 导购", "电商平台", "Agent", "运营增长"],
  authors: [{ name: "Tunan Commerce" }],
  openGraph: {
    title: "兔南｜会聊天的好物买手",
    description: "说出预算和场景，兔南 AI 买手结合真实商品、库存和口碑替你挑选。",
    type: "website",
    locale: "zh_CN",
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1d4937",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
