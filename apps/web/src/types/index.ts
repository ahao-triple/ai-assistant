/**
 * 文件说明：前后端共享的数据结构类型定义，便于页面和接口调用保持一致。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
export type Role = 'admin' | 'user';

export type User = {
  id: string;
  email: string;
  name: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Prompt = {
  id: string;
  name: string;
  type: 'global' | 'persona' | 'task' | 'style' | 'safety';
  content: string;
  isActive: boolean;
};

export type KnowledgeDocument = {
  id: string;
  name: string;
  mimeType: string;
  content: string;
  size: number;
  isActive: boolean;
};

export type PromptPreset = {
  id: string;
  name: string;
  description?: string;
  model: string;
  temperature: number;
  isActive: boolean;
  enableUserThink: boolean;
  enableAdminThink: boolean;
  promptLinks: Array<{ promptId?: string; prompt: Prompt }>;
  userLinks: Array<{ userId: string; user: User }>;
  knowledgeLinks: Array<{ knowledgeDocumentId?: string; knowledgeDocument: KnowledgeDocument }>;
};

export type Conversation = {
  id: string;
  title?: string;
  presetId: string;
  messages: Message[];
  updatedAt: string;
};

export type Message = {
  id: string;
  role: 'system' | 'user' | 'assistant';
  content: string;
  createdAt: string;
};
