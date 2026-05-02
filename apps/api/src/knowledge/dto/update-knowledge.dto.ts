import { IsBoolean, IsOptional, IsString } from 'class-validator';

export class UpdateKnowledgeDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
