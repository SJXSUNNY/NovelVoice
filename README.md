# NovelVoice - AI 智能小说配音工作站

一款面向创作者的本地优先（Local-First）、高鲁棒性的 AI 智能有声书制作平台。

## 项目架构

```
NovelVoice
├── frontend/          # Next.js 前端 (端口 3000)
│   ├── app/          # App Router 页面
│   ├── components/   # React 组件
│   ├── lib/          # 工具函数和类型定义
│   └── stores/       # Zustand 状态管理
│
├── backend/          # Python FastAPI TTS 服务 (端口 5000)
│   ├── app/
│   │   ├── core/     # 核心配置和日志
│   │   └── models/   # 数据模型
│   └── requirements.txt
│
└── storage/          # 音频存储目录
    └── audio/
```

## 核心技术栈

| 层级 | 技术 |
|------|------|
| 前端框架 | Next.js 14+ (App Router), React 18, TypeScript |
| 状态管理 | Zustand |
| 文本编辑 | TipTap (ProseMirror) |
| 前端音频 | Web Audio API (AudioWorklet) |
| 后端 BFF | Next.js API Routes |
| 本地推理 | Python 3.10+, FastAPI, PyTorch (float16) |
| 后处理 | pydub, FFmpeg |

## 快速开始

### 前置要求

- Node.js 18+
- Python 3.10+
- RTX 4060 (8GB) 显存（用于 TTS 推理）
- 局域网 LLM 服务（可选，用于文本分析）

### 安装步骤

1. **克隆项目**

```bash
cd NovelVoice
```

2. **安装前端依赖**

```bash
cd frontend
npm install
```

3. **安装后端依赖**

```bash
cd backend
pip install -r requirements.txt
```

4. **配置环境变量**

后端 `.env` 文件：

```env
TTS_HOST=127.0.0.1
TTS_PORT=5000
BEARER_TOKEN=your-secure-token
LLM_BASE_URL=http://192.168.x.x:8080
LLM_API_KEY=your-llm-api-key
```

前端 `.env.local` 文件：

```env
TTS_SERVICE_URL=http://127.0.0.1:5000
TTS_SERVICE_TOKEN=your-secure-token
LLM_BASE_URL=http://192.168.x.x:8080
```

5. **启动后端 TTS 服务**

```bash
cd backend
uvicorn app.main:app --host 127.0.0.1 --port 5000 --reload
```

6. **启动前端开发服务器**

```bash
cd frontend
npm run dev
```

访问 http://localhost:3000 查看应用。

## 核心功能

- [x] 文本编辑器（TipTap 富文本编辑）
- [x] AI 文本分析（段落类型 + 情感标注）
- [x] 角色管理（音色绑定）
- [x] 流式音频播放
- [ ] TTS 流式合成
- [ ] 音频后处理
- [ ] 批量导出

## 工程约束（必读）

1. **显存红线 (8G)**：TTS 模型必须使用 `torch.float16`
2. **算力隔离**：音频后处理必须在 CPU 进程池执行
3. **流式协议**：长文本合成必须使用 HTTP Chunked 传输
4. **LLM 容错**：输出必须经过 Zod 校验，失败触发正则降级

## 开发计划

详见 [项目上下文文档](./PROJECT_CONTEXT.md)

- Phase 1: 算力基建与管控 (Week 1)
- Phase 2: 文本解析与强校验 (Week 2)
- Phase 3: 流式合成与播放 (Week 3-4)
- Phase 4: 音色定制与后处理 (Week 4)
- Phase 5: 批量导出与收尾 (Week 5+)

## License

MIT
