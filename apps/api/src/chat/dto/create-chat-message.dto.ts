/**
 * 文件说明：聊天消息 DTO，约束用户发送消息时必须携带的字段。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { IsOptional, IsString, MinLength } from 'class-validator';

export class CreateChatMessageDto {
  @IsString()
  presetId!: string;

  @IsString()
  @MinLength(1)
  content!: string;

  @IsOptional()
  @IsString()
  conversationId?: string;
}
