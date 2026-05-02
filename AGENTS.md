# AGENTS.md

## 项目目标

构建一个老板/小团队内部使用的 AI 助手 Web 应用。

这不是 SaaS 平台，不需要计费，不需要多租户，不需要复杂 Agent 系统。

核心使用场景：

- 管理员创建多层级提示词
- 管理员创建 Prompt 预设
- 普通用户选择被授权的预设进行聊天
- 可选绑定轻量知识库文档

## 技术栈

### 后端

- NestJS
- TypeScript
- REST API
- Prisma ORM
- PostgreSQL
- JWT 登录认证
- OpenAI SDK

### 前端

- React
- Vite
- TypeScript
- 使用成熟现成 UI 组件库
- 优先使用 Ant Design

### 基础设施

- Docker
- Docker Compose
- pnpm
- Monorepo 单仓库

## 仓库结构

使用以下结构：

```txt
ai-assistant/
  apps/
    api/        # NestJS 后端
    web/        # React + Vite 前端
  packages/
    shared/     # 可选共享类型
  docker-compose.yml
  pnpm-workspace.yaml
  package.json
  README.md
  AGENTS.md
```

启动要求

开发环境支持：

pnpm install
pnpm dev

生产环境支持：

docker compose up -d --build

用户角色

只需要两个角色：

admin
user

admin 权限

管理用户
管理提示词
管理 Prompt 预设
管理知识库文档
查看所有预设
使用所有预设

user 权限

登录
只能查看分配给自己的预设
只能使用分配给自己的预设聊天
只能查看自己的聊天记录

后端代码风格

使用标准 NestJS 分层架构：

Controller：只接收 HTTP 请求，不写复杂业务逻辑
Service：处理业务逻辑
DTO：定义和校验请求参数
Guard：处理登录认证和权限校验
Module：按功能组织代码

推荐模块：

auth
users
prompts
presets
knowledge
chat
openai

Controller 必须保持简洁，不要把业务逻辑写进 Controller。

数据库

使用 Prisma 操作 PostgreSQL。

至少需要这些模型：

User
Prompt
PromptPreset
PromptPresetPrompt
PromptPresetUser
KnowledgeDocument
PromptPresetKnowledgeDocument
Conversation
Message

Prompt 系统

支持多层级提示词。

Prompt 类型：

global   # 全局规则
persona  # 角色设定
task     # 任务规则，例如翻译、润色、改写
style    # 输出风格
safety   # 禁止事项/边界规则

Prompt 字段：

id
name
type
content
isActive
createdAt
updatedAt

聊天时按照以下顺序组合系统提示词：

global -> persona -> task -> style -> safety -> knowledge context -> user input

Prompt 拼接逻辑必须单独封装到 service/helper 中，不要直接写在 controller 里。

Prompt 预设

Preset 是一组可复用的 Prompt 组合。

Preset 字段：

id
name
description
model
temperature
isActive
createdAt
updatedAt

一个 Preset 可以：

包含多个 Prompt
分配给多个用户
绑定多个知识库文档

轻量知识库 MVP

MVP 不做复杂 RAG。

第一版只需要：

管理员上传 txt / md 文件
后端读取纯文本
将文本存入 PostgreSQL
单个知识文档限制 50KB
Preset 可以绑定知识文档
聊天时将绑定的知识文本插入 system context

暂时不要实现：

embedding
向量数据库
语义检索
文档切片流水线

代码结构要方便未来添加 pgvector / RAG。

聊天流程

用户发送聊天消息时：

校验 JWT
校验用户是否有权限使用该 Preset
读取 Preset
读取 Preset 绑定的有效 Prompt
读取 Preset 绑定的知识库文档
组合 system prompt
拼接聊天历史
调用 OpenAI API
保存用户消息
保存 AI 回复
返回 AI 回复

OpenAI API Key 只能存在后端环境变量里，绝不能暴露给前端。

API 风格

使用 REST API。

所有请求体使用 DTO 校验。

统一返回格式：

```json
{
  "data": "unknown",
  "error": "string"
}
```

认证

使用 JWT。

需要实现：

登录
获取当前用户
Auth Guard
Admin Guard

密码必须哈希存储，不能明文保存。

前端页面

必须实现这些页面：

/login
/chat
/admin
/admin/users
/admin/prompts
/admin/presets
/admin/knowledge

前端要求：

布局清晰
有侧边栏导航
登录页
聊天页带 Preset 选择器
Admin CRUD 页面
处理 loading 和 error 状态
保存 JWT
请求 API 时自动携带 JWT

环境变量

提供 .env.example。

后端环境变量：

DATABASE_URL=
JWT_SECRET=
OPENAI_API_KEY=
DEFAULT_OPENAI_MODEL=gpt-4o

前端环境变量：

VITE_API_BASE_URL=http://localhost:3000

初始化数据

提供 seed 脚本，创建：

admin 用户
普通 user 用户
示例 prompts
示例 preset
示例 knowledge document

本地开发默认账号可以简单，但必须写进 README。

安全规则

不能把 OpenAI API Key 暴露给前端
所有 admin API 必须校验 admin 权限
所有 chat API 必须校验 preset 使用权限
所有请求体必须校验
知识库文件限制 50KB
不允许执行任意文件
不实现 shell/tool execution

MVP 优先级

按以下顺序实现：

Monorepo 初始化
Docker Compose + PostgreSQL
NestJS 后端
Prisma schema 和迁移
Auth 和 Users
Prompt CRUD
Preset CRUD
Preset 分配用户
Knowledge 上传
Chat API
React 前端
README

不要做

不要实现：

计费
多租户 SaaS
Agent 框架
工具调用
向量数据库
复杂工作流编辑器
插件系统
审计日志
组织/团队系统
没必要的抽象

目标是一个干净、可运行、方便维护的 MVP。

---

## 给 Codex App 的第一条指令

```md
请先阅读项目根目录的 AGENTS.md，并严格遵守里面的开发规则。

请从零生成这个 MVP 项目，优先实现：

1. monorepo 项目结构
2. Docker Compose PostgreSQL
3. NestJS 后端
4. Prisma schema
5. 登录认证和用户权限
6. prompts / presets / knowledge / chat 模块
7. seed 初始化脚本
8. README

不要过度设计，不要实现 Agent、计费、多租户、向量数据库。先保证 MVP 可以跑起来。

后续你可以对 Codex App 说：

先只实现后端，不要写前端。

或者：

现在基于已有 API 实现 React + Vite 前端页面。
```
