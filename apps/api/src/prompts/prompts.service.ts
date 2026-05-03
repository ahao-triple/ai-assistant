/**
 * 文件说明：Prompt 服务，提供 Prompt 的 CRUD 数据访问能力。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePromptDto } from './dto/create-prompt.dto';
import { UpdatePromptDto } from './dto/update-prompt.dto';

@Injectable()
export class PromptsService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreatePromptDto) {
    return this.prisma.prompt.create({ data: dto });
  }

  findAll() {
    return this.prisma.prompt.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findOne(id: string) {
    const prompt = await this.prisma.prompt.findUnique({ where: { id } });
    if (!prompt) {
      throw new NotFoundException('Prompt 不存在');
    }

    return prompt;
  }

  async update(id: string, dto: UpdatePromptDto) {
    await this.findOne(id);
    return this.prisma.prompt.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.prompt.delete({ where: { id } });
    return true;
  }
}
