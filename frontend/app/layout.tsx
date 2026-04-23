import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'NovelVoice - AI 智能小说配音工作站',
  description: '一款面向创作者的本地优先 AI 智能有声书制作平台',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
