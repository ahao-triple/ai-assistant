/**
 * 文件说明：创建 Prompt DTO，限制 Prompt 的名称、类型、内容与启用状态。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { PromptType } from '@prisma/client';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';

export class CreatePromptDto {
  @IsString()
  name!: string;

  @IsEnum(PromptType)
  type!: PromptType;

  @IsString()
  content!: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;
}
