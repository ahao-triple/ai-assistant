/**
 * 文件说明：模型控制器，提供管理员查询当前 OpenAI 兼容平台模型列表的能力。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { Controller, Get, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { OpenaiService } from './openai.service';

@Controller('openai')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OpenaiController {
  constructor(private readonly openaiService: OpenaiService) {}

  @Get('models')
  @Roles(Role.admin)
  listModels() {
    return this.openaiService.listModels();
  }
}
