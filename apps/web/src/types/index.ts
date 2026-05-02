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
