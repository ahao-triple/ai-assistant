# AI Assistant MVP

一个面向老板或小团队内部使用的 AI 助手 Web 应用，采用 Monorepo 结构，包含：

- `apps/api`: NestJS + Prisma + PostgreSQL 后端
- `apps/web`: React + Vite + Ant Design 前端
- `packages/shared`: 共享类型占位

## 已实现能力

- JWT 登录认证
- `admin` / `user` 两种角色权限
- 用户管理
- Prompt CRUD
- Preset CRUD
- Preset 绑定 Prompt / 用户 / 知识文档
- txt / md 轻量知识库上传，50KB 限制
- 聊天接口与会话历史
- OpenAI 后端调用，前端不暴露 API Key
- Seed 初始化数据

## 目录结构

```txt
ai-assistant/
  apps/
    api/
    web/
  packages/
    shared/
  docker-compose.yml
  pnpm-workspace.yaml
  package.json
  README.md
  AGENTS.md
```

## 环境变量

复制根目录 `.env.example` 到 `.env`，至少填写：

```bash
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ai_assistant?schema=public
JWT_SECRET=change-me
OPENAI_API_KEY=
OPENAI_BASE_URL=https://z.apiyihe.org/v1
DEFAULT_OPENAI_MODEL=gpt-4o
VITE_API_BASE_URL=http://localhost:3000
```

数据库配置唯一来源就是 `DATABASE_URL`。
如果你使用远端 PostgreSQL，直接把 `DATABASE_URL` 改成远端连接串即可。

如果你接的是兼容 OpenAI 的第三方平台，可以直接配置：

```bash
OPENAI_BASE_URL=https://z.apiyihe.org/v1
OPENAI_API_KEY=你的平台令牌
```

管理员登录后可调用 `GET /openai/models` 探测平台当前可用模型，再把其中某个模型名用于 Preset。

## 本地开发

1. 如果你用本地数据库，启动 PostgreSQL

```bash
docker compose up -d postgres
```

如果你用远端数据库，这一步跳过。

2. 安装依赖

```bash
pnpm install
```

3. 生成 Prisma Client 并同步数据库

```bash
pnpm db:generate
pnpm db:push
```

4. 初始化数据

```bash
pnpm db:seed
```

5. 启动前后端

```bash
pnpm dev
```

默认访问：

- 前端: `http://localhost:5173`
- 后端: `http://localhost:3000`

## Docker 启动

```bash
docker compose up -d --build
```

说明：

- `api` 会从 `.env` 读取 `DATABASE_URL`
- 如果你使用远端数据库，可以不启动本地 `postgres`
- `api` 容器启动时会执行 `prisma db push`
- `seed` 默认不在容器启动时自动执行，如需初始化请在本地手动运行 `pnpm db:seed`

## 默认账号

- 管理员：`admin@example.com` / `admin123`
- 普通用户：`user@example.com` / `user12345`

## API 说明

统一返回格式：

```json
{
  "data": {},
  "error": "可选错误信息"
}
```

关键接口：

- `POST /auth/login`
- `GET /auth/me`
- `GET /users`
- `GET /prompts`
- `GET /presets`
- `GET /presets/mine`
- `POST /knowledge/upload`
- `GET /chat/conversations`
- `POST /chat/messages`

## 说明与限制

- 当前知识库为轻量实现，直接把绑定文档内容拼进 system prompt
- 暂未实现 embedding、向量检索、RAG 管线
- 当前以 MVP 为目标，优先保证后端主流程完整可跑
