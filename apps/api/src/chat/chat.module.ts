/**
 * 文件说明：聊天模块，组合聊天服务与依赖模块，形成完整的聊天业务边界。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { Module } from '@nestjs/common';
import { OpenaiModule } from '../openai/openai.module';
import { PresetsModule } from '../presets/presets.module';
import { ChatController } from './chat.controller';
import { ChatService } from './chat.service';

@Module({
  imports: [PresetsModule, OpenaiModule],
  controllers: [ChatController],
  providers: [ChatService],
})
export class ChatModule {}
