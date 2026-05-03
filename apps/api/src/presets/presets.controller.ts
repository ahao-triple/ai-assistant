/**
 * 文件说明：Preset 控制器，负责管理员 CRUD 与普通用户读取自己可用 Preset。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { Role } from '@prisma/client';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { JwtPayload } from '../auth/types/jwt-payload.type';
import { CreatePresetDto } from './dto/create-preset.dto';
import { UpdatePresetDto } from './dto/update-preset.dto';
import { PresetsService } from './presets.service';

@Controller('presets')
@UseGuards(JwtAuthGuard)
export class PresetsController {
  constructor(private readonly presetsService: PresetsService) {}

  @Get('mine')
  mine(@CurrentUser() user: JwtPayload) {
    return this.presetsService.findForUser(user.sub, user.role);
  }

  @Get()
  @UseGuards(RolesGuard)
  @Roles(Role.admin)
  findAll() {
    return this.presetsService.findAll();
  }

  @Get(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.admin)
  findOne(@Param('id') id: string) {
    return this.presetsService.findOne(id);
  }

  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.admin)
  create(@Body() dto: CreatePresetDto) {
    return this.presetsService.create(dto);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.admin)
  update(@Param('id') id: string, @Body() dto: UpdatePresetDto) {
    return this.presetsService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.admin)
  remove(@Param('id') id: string) {
    return this.presetsService.remove(id);
  }
}
