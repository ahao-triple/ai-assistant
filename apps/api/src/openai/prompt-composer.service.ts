/**
 * 文件说明：Prompt 组合服务，按固定层级顺序把 Prompt 与知识文档内容拼成 system prompt。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { Injectable } from '@nestjs/common';
import { PromptType } from '@prisma/client';

type PromptLike = {
  prompt: {
    type: PromptType;
    content: string;
    isActive: boolean;
  };
};

type KnowledgeLike = {
  knowledgeDocument: {
    content: string;
    isActive: boolean;
    name: string;
  };
};

const PROMPT_ORDER: PromptType[] = [
  'global',
  'persona',
  'task',
  'style',
  'safety',
];

@Injectable()
export class PromptComposerService {
  compose(params: {
    promptLinks: PromptLike[];
    knowledgeLinks: KnowledgeLike[];
  }) {
    // 这里严格按项目约定顺序拼接 Prompt，避免不同接口或不同开发者各自实现导致上下文顺序混乱。
    const orderedPromptSections = PROMPT_ORDER.flatMap((type) =>
      params.promptLinks
        .filter((link) => link.prompt.isActive && link.prompt.type === type)
        .map((link) => `[${type}]\n${link.prompt.content}`),
    );

    // 知识文档统一放在 Prompt 之后、用户输入之前，保持上下文优先级稳定。
    const knowledgeSections = params.knowledgeLinks
      .filter((link) => link.knowledgeDocument.isActive)
      .map(
        (link) =>
          `[knowledge:${link.knowledgeDocument.name}]\n${link.knowledgeDocument.content}`,
      );

    return [...orderedPromptSections, ...knowledgeSections].join('\n\n');
  }
}
