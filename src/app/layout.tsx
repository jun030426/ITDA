import type { Metadata } from "next";
import { JetBrains_Mono } from "next/font/google";
import { ChatWidget } from "@/components/chat/chat-widget";
// 본문 글꼴 프리텐다드. 쓰는 글자 묶음만 내려받도록 나뉜 파일을 쓴다
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";

// 번호표와 날짜에만 쓰는 고정폭 글꼴. 영문과 숫자만 들어 있다
const mono = JetBrains_Mono({
  variable: "--font-jb",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "ITDA", template: "%s | ITDA" },
  description: "개발을 몰라도 결과물을 확인하고 지급하는 IT 외주 플랫폼",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ko" className={`${mono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        {children}
        <ChatWidget />
      </body>
    </html>
  );
}
