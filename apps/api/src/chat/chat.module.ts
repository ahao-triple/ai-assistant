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
