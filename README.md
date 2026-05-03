# AI Assistant MVP

一个面向老板、小团队或内部业务场景的 AI 助手 Web 应用。

项目目标不是做一个复杂的 SaaS 平台，而是提供一个结构清晰、权限明确、方便继续迭代的内部 MVP。当前仓库采用 Monorepo 结构，前后端已经拆分完成，并围绕 Prompt、Preset、知识文档和聊天主链路搭建了基础能力。

## 项目特性

- 支持 `admin` / `user` 两种角色
- 支持 JWT 登录认证
- 支持用户管理
- 支持 Prompt CRUD
- 支持 Preset CRUD
- 支持将多个 Prompt 组合到 Preset
- 支持将 Preset 分配给多个用户
- 支持上传 `txt / md` 作为轻量知识文档
- 支持聊天记录保存与会话回看
- 支持后端调用 OpenAI 兼容接口
- OpenAI API Key 只保存在后端环境变量

## 技术栈

### 后端

- NestJS
- TypeScript
- Prisma ORM
- PostgreSQL
- JWT
- OpenAI SDK

### 前端

- React
- Vite
- TypeScript
- Ant Design

### 基础设施

- pnpm Workspace
- Docker
- Docker Compose

## 目录结构

```txt
ai-assistant/
  apps/
    api/        # NestJS 后端
    web/        # React + Vite 前端
  packages/
    shared/     # 共享类型与公共占位
  docker-compose.yml
  pnpm-workspace.yaml
  package.json
  README.md
  AGENTS.md
```

## 核心业务说明

### 1. Prompt 分层

系统支持以下 Prompt 类型：

- `global`：全局规则
- `persona`：角色设定
- `task`：任务要求
- `style`：输出风格
- `safety`：边界与限制

聊天时会按以下顺序拼接系统提示词：

```txt
global -> persona -> task -> style -> safety -> knowledge context -> user input
```

### 2. Preset

Preset 是一组可复用的 AI 配置，主要包含：

- 模型名称
- 温度参数
- 绑定的 Prompt 列表
- 可使用该 Preset 的用户列表
- 绑定的知识文档列表

### 3. 轻量知识库

当前知识库属于 MVP 版本，不做向量检索和复杂 RAG，只做：

- 上传 `txt / md`
- 后端读取文本
- 文本存入 PostgreSQL
- 单文档大小限制 50KB
- 聊天时把文档内容直接拼到 system prompt 中

## 角色权限

### admin

- 管理用户
- 管理 Prompt
- 管理 Preset
- 管理知识文档
- 查看全部 Preset
- 使用全部 Preset

### user

- 登录
- 查看分配给自己的 Preset
- 使用分配给自己的 Preset 聊天
- 查看自己的聊天记录

## 环境变量

先复制根目录 `.env.example` 为 `.env`：

```bash
cp .env.example .env
```

推荐最少填写以下内容：

```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/ai_assistant?schema=public
JWT_SECRET=change-me
OPENAI_API_KEY=
OPENAI_BASE_URL=https://z.apiyihe.org/v1
DEFAULT_OPENAI_MODEL=gpt-4o
VITE_API_BASE_URL=http://localhost:3000
```

### 环境变量说明

- `DATABASE_URL`：数据库唯一连接入口
- `JWT_SECRET`：JWT 签名密钥
- `OPENAI_API_KEY`：后端调用模型服务时使用
- `OPENAI_BASE_URL`：可选，适用于 OpenAI 兼容平台
- `DEFAULT_OPENAI_MODEL`：新建 Preset 时的默认模型
- `VITE_API_BASE_URL`：前端请求后端 API 的基础地址

## 本地开发

### 1. 启动数据库

如果使用本地 PostgreSQL，执行：

```bash
docker compose up -d postgres
```

如果你使用远端 PostgreSQL，这一步可以跳过。

### 2. 安装依赖

```bash
pnpm install
```

### 3. 生成 Prisma Client 并同步数据库结构

```bash
pnpm db:generate
pnpm db:push
```

### 4. 初始化种子数据

```bash
pnpm db:seed
```

### 5. 启动前后端

```bash
pnpm dev
```

启动后默认地址如下：

- 前端：[http://localhost:5173](http://localhost:5173)
- 后端：[http://localhost:3000](http://localhost:3000)

## Docker 启动

完整容器启动命令：

```bash
docker compose up -d --build
```

### Docker 说明

- `api` 服务会从 `.env` 中读取后端环境变量
- `api` 容器启动时会执行 `prisma db push`
- `seed` 不会在容器启动时自动执行
- 如果需要初始数据，请在本地执行 `pnpm db:seed`

## 默认账号

首次初始化后可使用以下账号登录：

- 管理员：`admin@example.com` / `admin123`
- 普通用户：`user@example.com` / `user12345`

## 常用脚本

根目录脚本：

```bash
pnpm dev
pnpm build
pnpm lint
pnpm db:generate
pnpm db:push
pnpm db:seed
```

## 主要接口

所有 API 统一返回结构如下：

```json
{
  "data": {},
  "error": "可选错误信息"
}
```

### 认证

- `POST /auth/login`
- `GET /auth/me`

### 用户

- `GET /users`
- `POST /users`
- `PATCH /users/:id`
- `DELETE /users/:id`

### Prompt

- `GET /prompts`
- `POST /prompts`
- `PATCH /prompts/:id`
- `DELETE /prompts/:id`

### Preset

- `GET /presets`
- `GET /presets/mine`
- `POST /presets`
- `PATCH /presets/:id`
- `DELETE /presets/:id`

### Knowledge

- `GET /knowledge`
- `POST /knowledge/upload`
- `PATCH /knowledge/:id`
- `DELETE /knowledge/:id`

### Chat

- `GET /chat/conversations`
- `GET /chat/conversations/:id`
- `POST /chat/messages`

### OpenAI 模型探测

- `GET /openai/models`

管理员登录后可通过该接口查看当前 OpenAI 兼容平台支持的模型列表。

## 开发约定

- Controller 保持轻量，不写复杂业务逻辑
- 业务规则优先写在 Service 中
- DTO 负责请求参数校验
- Guard 负责身份认证和权限控制
- Prompt 拼接逻辑单独封装
- 不在前端暴露 OpenAI API Key

## 当前限制

当前版本明确不包含以下能力：

- 计费
- 多租户
- Agent 框架
- 工具调用执行
- 向量数据库
- 复杂工作流编排

## 后续建议

如果后续继续迭代，推荐顺序如下：

1. 为 API 增补集成测试
2. 为前端 CRUD 页增加更细的表单校验反馈
3. 为知识库接入文档切片与检索能力
4. 引入 Prisma migration 流程替代纯 `db push`
5. 补充更完整的部署说明和 CI 配置
