/**
 * 文件说明：更新 Preset DTO，在创建 DTO 的基础上提供可选更新能力。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { PartialType } from '@nestjs/mapped-types';
import { CreatePresetDto } from './create-preset.dto';

export class UpdatePresetDto extends PartialType(CreatePresetDto) {}
