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
