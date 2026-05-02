import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { JwtPayload } from '../auth/types/jwt-payload.type';
import { CreateChatMessageDto } from './dto/create-chat-message.dto';
import { ChatService } from './chat.service';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('conversations')
  list(@CurrentUser() user: JwtPayload) {
    return this.chatService.listConversations(user.sub, user.role);
  }

  @Get('conversations/:id')
  detail(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
    return this.chatService.getConversation(user.sub, user.role, id);
  }

  @Post('messages')
  sendMessage(@CurrentUser() user: JwtPayload, @Body() dto: CreateChatMessageDto) {
    return this.chatService.sendMessage(user.sub, user.role, dto);
  }
}
