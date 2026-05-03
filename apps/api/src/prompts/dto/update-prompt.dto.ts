/**
 * 文件说明：更新 Prompt DTO，在创建 DTO 的基础上允许按需更新字段。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { PartialType } from '@nestjs/mapped-types';
import { CreatePromptDto } from './create-prompt.dto';

export class UpdatePromptDto extends PartialType(CreatePromptDto) {}
