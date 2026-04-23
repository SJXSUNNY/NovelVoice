'use client';

import Link from 'next/link';

export function Toolbar() {
  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="container mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-8">
            <h1 className="text-2xl font-bold text-blue-600">NovelVoice</h1>
            <div className="flex gap-4">
              <Link
                href="/"
                className="text-gray-700 hover:text-blue-600 transition-colors"
              >
                编辑器
              </Link>
              <Link
                href="/project"
                className="text-gray-700 hover:text-blue-600 transition-colors"
              >
                项目管理
              </Link>
              <Link
                href="/export"
                className="text-gray-700 hover:text-blue-600 transition-colors"
              >
                导出
              </Link>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500">状态: 就绪</span>
            <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
              设置
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
