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
