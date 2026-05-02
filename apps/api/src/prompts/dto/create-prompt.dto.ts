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
