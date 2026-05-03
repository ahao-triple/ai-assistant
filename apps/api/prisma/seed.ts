/**
 * 文件说明：初始化数据库演示数据，确保开发环境首次启动后就能直接登录并验证完整业务流程。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { config } from 'dotenv';
import { resolve } from 'path';
import { PrismaClient, PromptType, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

config({
  path: resolve(process.cwd(), '../../.env'),
});

const prisma = new PrismaClient();

async function main() {
  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const userPasswordHash = await bcrypt.hash('user12345', 10);

  const [admin, user] = await Promise.all([
    prisma.user.upsert({
      where: { email: 'admin@example.com' },
      update: {
        name: 'Admin',
        passwordHash: adminPasswordHash,
        role: Role.admin,
        isActive: true,
      },
      create: {
        email: 'admin@example.com',
        name: 'Admin',
        passwordHash: adminPasswordHash,
        role: Role.admin,
      },
    }),
    prisma.user.upsert({
      where: { email: 'user@example.com' },
      update: {
        name: 'Demo User',
        passwordHash: userPasswordHash,
        role: Role.user,
        isActive: true,
      },
      create: {
        email: 'user@example.com',
        name: 'Demo User',
        passwordHash: userPasswordHash,
        role: Role.user,
      },
    }),
  ]);

  const prompts = await Promise.all([
    prisma.prompt.upsert({
      where: { id: 'seed-global-prompt' },
      update: {
        name: '全局规则',
        type: PromptType.global,
        content: '你是公司内部 AI 助手，回答要准确、简洁、可执行。',
        isActive: true,
      },
      create: {
        id: 'seed-global-prompt',
        name: '全局规则',
        type: PromptType.global,
        content: '你是公司内部 AI 助手，回答要准确、简洁、可执行。',
      },
    }),
    prisma.prompt.upsert({
      where: { id: 'seed-persona-prompt' },
      update: {
        name: '产品经理助手',
        type: PromptType.persona,
        content: '你以资深产品经理视角提供建议，强调需求拆解和风险控制。',
        isActive: true,
      },
      create: {
        id: 'seed-persona-prompt',
        name: '产品经理助手',
        type: PromptType.persona,
        content: '你以资深产品经理视角提供建议，强调需求拆解和风险控制。',
      },
    }),
    prisma.prompt.upsert({
      where: { id: 'seed-style-prompt' },
      update: {
        name: '中文简洁风格',
        type: PromptType.style,
        content: '默认使用中文，结构清晰，避免空话。',
        isActive: true,
      },
      create: {
        id: 'seed-style-prompt',
        name: '中文简洁风格',
        type: PromptType.style,
        content: '默认使用中文，结构清晰，避免空话。',
      },
    }),
  ]);

  const knowledge = await prisma.knowledgeDocument.upsert({
    where: { id: 'seed-knowledge-doc' },
    update: {
      name: 'company-handbook.md',
      mimeType: 'text/markdown',
      content:
        '# 公司知识\n\n- 所有输出优先中文\n- 功能先做 MVP\n- 提交方案时先给结论再给步骤',
      size: 100,
      isActive: true,
    },
    create: {
      id: 'seed-knowledge-doc',
      name: 'company-handbook.md',
      mimeType: 'text/markdown',
      content:
        '# 公司知识\n\n- 所有输出优先中文\n- 功能先做 MVP\n- 提交方案时先给结论再给步骤',
      size: 100,
    },
  });

  const preset = await prisma.promptPreset.upsert({
    where: { id: 'seed-default-preset' },
    update: {
      name: '默认助手预设',
      description: '用于日常问答和内部知识查询',
      model: 'gpt-4o',
      temperature: 0.7,
      isActive: true,
      enableUserThink: false,
      enableAdminThink: true,
    },
    create: {
      id: 'seed-default-preset',
      name: '默认助手预设',
      description: '用于日常问答和内部知识查询',
      model: 'gpt-4o',
      temperature: 0.7,
      enableUserThink: false,
      enableAdminThink: true,
    },
  });

  await prisma.promptPresetPrompt.deleteMany({
    where: { presetId: preset.id },
  });
  await prisma.promptPresetPrompt.createMany({
    data: prompts.map((prompt, index) => ({
      presetId: preset.id,
      promptId: prompt.id,
      sortOrder: index,
    })),
  });

  await prisma.promptPresetUser.deleteMany({
    where: { presetId: preset.id },
  });
  await prisma.promptPresetUser.createMany({
    data: [
      { presetId: preset.id, userId: admin.id },
      { presetId: preset.id, userId: user.id },
    ],
  });

  await prisma.promptPresetKnowledgeDocument.deleteMany({
    where: { presetId: preset.id },
  });
  await prisma.promptPresetKnowledgeDocument.create({
    data: {
      presetId: preset.id,
      knowledgeDocumentId: knowledge.id,
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
