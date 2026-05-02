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
    const orderedPromptSections = PROMPT_ORDER.flatMap((type) =>
      params.promptLinks
        .filter((link) => link.prompt.isActive && link.prompt.type === type)
        .map((link) => `[${type}]\n${link.prompt.content}`),
    );

    const knowledgeSections = params.knowledgeLinks
      .filter((link) => link.knowledgeDocument.isActive)
      .map(
        (link) =>
          `[knowledge:${link.knowledgeDocument.name}]\n${link.knowledgeDocument.content}`,
      );

    return [...orderedPromptSections, ...knowledgeSections].join('\n\n');
  }
}
