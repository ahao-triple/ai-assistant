/**
 * 文件说明：OpenAI 模块，封装模型调用与 Prompt 组合相关能力。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { Module } from '@nestjs/common';
import { OpenaiController } from './openai.controller';
import { OpenaiService } from './openai.service';
import { PromptComposerService } from './prompt-composer.service';

@Module({
  controllers: [OpenaiController],
  providers: [OpenaiService, PromptComposerService],
  exports: [OpenaiService, PromptComposerService],
})
export class OpenaiModule {}
