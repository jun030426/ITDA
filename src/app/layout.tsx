import type { Metadata } from "next";
import { Noto_Sans_KR } from "next/font/google";
import { ChatWidget } from "@/components/chat/chat-widget";
import "./globals.css";

const noto = Noto_Sans_KR({
  variable: "--font-noto",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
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
    <html lang="ko" className={`${noto.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        {children}
        <ChatWidget />
      </body>
    </html>
  );
}
