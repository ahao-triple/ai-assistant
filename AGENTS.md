# AGENTS.md

## 1. 项目定位

这是一个给老板或小团队内部使用的 AI 助手 Web 应用。

本项目目标非常明确：

- 提供一个可运行、可维护的内部 AI 助手 MVP
- 让管理员能够管理 Prompt、Preset、知识文档与用户
- 让普通用户基于被授权的 Preset 发起聊天
- 保持后续可扩展，但当前不过度设计

以下方向默认不做，除非后续需求明确提出：

- SaaS 多租户
- 计费系统
- 复杂 Agent 编排
- 工具调用执行
- 向量数据库
- 高复杂度工作流系统

## 2. 技术栈

### 后端

- NestJS
- TypeScript
- REST API
- Prisma ORM
- PostgreSQL
- JWT 鉴权
- OpenAI SDK

### 前端

- React
- Vite
- TypeScript
- Ant Design

### 基础设施

- Docker
- Docker Compose
- pnpm
- Monorepo

## 3. 仓库结构约定

项目使用以下目录结构：

```txt
ai-assistant/
  apps/
    api/        # NestJS 后端
    web/        # React + Vite 前端
  packages/
    shared/     # 共享类型或公共常量
  docker-compose.yml
  pnpm-workspace.yaml
  package.json
  README.md
  AGENTS.md
```

## 4. 运行要求

### 本地开发

需要支持以下命令：

```bash
pnpm install
pnpm dev
```

### 生产或演示环境

需要支持以下命令：

```bash
docker compose up -d --build
```

## 5. 角色与权限

系统只保留两个角色：

- `admin`
- `user`

### admin 权限

- 管理用户
- 管理提示词
- 管理 Prompt 预设
- 管理知识库文档
- 查看所有预设
- 使用所有预设

### user 权限

- 登录
- 查看分配给自己的预设
- 使用分配给自己的预设聊天
- 查看自己的聊天记录

## 6. 后端开发约定

采用标准 NestJS 分层结构：

- `Controller`：只负责接收请求、返回响应，不写复杂业务逻辑
- `Service`：承载业务逻辑
- `DTO`：定义入参与校验规则
- `Guard`：处理认证和权限控制
- `Module`：按功能划分边界

推荐模块如下：

- `auth`
- `users`
- `prompts`
- `presets`
- `knowledge`
- `chat`
- `openai`

### 后端代码规则

- Controller 必须保持简洁
- Prompt 拼接逻辑必须独立封装，不能直接写进 Controller
- 鉴权、角色判断、Preset 权限判断必须放在 Guard 或 Service 中
- 所有请求体必须使用 DTO 校验
- 所有返回遵循统一结构

统一响应结构：

```json
{
  "data": "unknown",
  "error": "string"
}
```

## 7. 数据库要求

数据库使用 Prisma + PostgreSQL。

至少保留以下模型：

- `User`
- `Prompt`
- `PromptPreset`
- `PromptPresetPrompt`
- `PromptPresetUser`
- `KnowledgeDocument`
- `PromptPresetKnowledgeDocument`
- `Conversation`
- `Message`

### 数据安全要求

- 密码必须哈希存储
- 不能明文保存密码
- `OPENAI_API_KEY` 只能存在后端环境变量
- 前端绝不能直接接触 OpenAI Key

## 8. Prompt 与 Preset 规则

### Prompt 类型

- `global`：全局规则
- `persona`：角色设定
- `task`：任务规则
- `style`：输出风格
- `safety`：边界与禁止事项

### Prompt 组合顺序

聊天时系统提示词必须按如下顺序拼接：

```txt
global -> persona -> task -> style -> safety -> knowledge context -> user input
```

### Preset 规则

一个 Preset 可以：

- 绑定多个 Prompt
- 分配给多个用户
- 绑定多个知识文档

## 9. 轻量知识库 MVP 规则

第一版知识库只做轻量方案：

- 支持上传 `txt` / `md`
- 后端读取纯文本
- 文本内容存入 PostgreSQL
- 单个文档限制 `50KB`
- 聊天时将绑定文档直接插入系统上下文

以下能力暂时不要实现：

- embedding
- 向量数据库
- 语义检索
- 文档切片流水线

但代码结构要为未来扩展到 `pgvector / RAG` 留出空间。

## 10. 聊天流程要求

用户发送消息时，后端主流程必须包含：

1. 校验 JWT
2. 校验用户是否有权使用目标 Preset
3. 读取 Preset
4. 读取 Preset 绑定的有效 Prompt
5. 读取 Preset 绑定的知识文档
6. 组合 system prompt
7. 拼接历史消息
8. 调用 OpenAI API
9. 保存用户消息
10. 保存 AI 回复
11. 返回结果

## 11. 前端要求

必须提供以下页面：

- `/login`
- `/chat`
- `/admin`
- `/admin/users`
- `/admin/prompts`
- `/admin/presets`
- `/admin/knowledge`

### 前端实现要求

- 使用清晰的布局结构
- 提供侧边栏导航
- 登录页可直接完成登录
- 聊天页提供 Preset 选择器
- 管理页支持基础 CRUD
- 明确处理 loading / empty / error 状态
- 保存 JWT
- 请求 API 时自动带上 JWT

## 12. 环境变量要求

提供根目录 `.env.example`。

### 后端环境变量

```env
DATABASE_URL=
JWT_SECRET=
OPENAI_API_KEY=
DEFAULT_OPENAI_MODEL=gpt-4o
```

### 前端环境变量

```env
VITE_API_BASE_URL=http://localhost:3000
```

## 13. 初始化数据要求

需要提供 seed 脚本，至少包含：

- 一个管理员账号
- 一个普通用户账号
- 示例 Prompt
- 示例 Preset
- 示例知识文档

默认账号必须写进 README。

## 14. 安全边界

必须遵守以下安全规则：

- 不向前端暴露 OpenAI API Key
- 所有 admin API 必须校验 admin 权限
- 所有 chat API 必须校验 preset 使用权限
- 所有请求参数必须校验
- 知识文档上传限制为 50KB
- 不允许执行任意文件
- 不实现 shell/tool execution

## 15. 开发优先级

新增需求或重构时，优先级默认如下：

1. 保证主流程可运行
2. 保证安全边界清晰
3. 保持代码结构简单
4. 保持后续可扩展
5. 最后再考虑体验增强和视觉优化

## 16. 文档与注释要求

- README 需要覆盖安装、运行、环境变量、默认账号、核心接口和常见问题
- 核心业务代码必须带中文注释
- 注释应解释“为什么这样做”和“这一段负责什么”，而不是只复述代码表面行为
- 不给生成产物、依赖目录添加无意义注释

## 17. 给后续协作者的默认指令

开始工作前先阅读本文件，并遵守以下原则：

- 优先维护 MVP 主链路
- 不要过度抽象
- 不要引入多余基础设施
- 先保证能跑，再考虑扩展
- 优先修正文档、权限、安全和可维护性问题
