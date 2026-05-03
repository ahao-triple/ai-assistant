/**
 * 文件说明：Preset 服务，负责 Preset 查询、关联关系写入以及使用权限校验。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePresetDto } from './dto/create-preset.dto';
import { UpdatePresetDto } from './dto/update-preset.dto';

const presetInclude = {
  // 统一的 include 配置用于确保 Preset 详情查询总是拿到完整关联数据，避免各处重复拼接。
  promptLinks: {
    include: {
      prompt: true,
    },
    orderBy: {
      sortOrder: 'asc' as const,
    },
  },
  userLinks: {
    include: {
      user: true,
    },
  },
  knowledgeLinks: {
    include: {
      knowledgeDocument: true,
    },
  },
} satisfies Prisma.PromptPresetInclude;

@Injectable()
export class PresetsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreatePresetDto) {
    return this.prisma.promptPreset.create({
      data: this.buildPresetCreateInput(dto),
      include: presetInclude,
    });
  }

  findAll() {
    return this.prisma.promptPreset.findMany({
      include: presetInclude,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findForUser(userId: string, role: Role) {
    // 管理员默认拥有全部 Preset 的查看权，普通用户仅返回已分配且启用的 Preset。
    if (role === Role.admin) {
      return this.findAll();
    }

    return this.prisma.promptPreset.findMany({
      where: {
        isActive: true,
        userLinks: {
          some: { userId },
        },
      },
      include: presetInclude,
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const preset = await this.prisma.promptPreset.findUnique({
      where: { id },
      include: presetInclude,
    });
    if (!preset) {
      throw new NotFoundException('Preset 不存在');
    }

    return preset;
  }

  async update(id: string, dto: UpdatePresetDto) {
    await this.findOne(id);
    return this.prisma.promptPreset.update({
      where: { id },
      data: this.buildPresetUpdateInput(dto),
      include: presetInclude,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.promptPreset.delete({ where: { id } });
    return true;
  }

  async assertUserCanUsePreset(userId: string, role: Role, presetId: string) {
    // 聊天业务在真正调用模型前必须经过这一层校验，保证停用或未授权 Preset 无法被使用。
    const preset = await this.findOne(presetId);
    if (!preset.isActive) {
      throw new ForbiddenException('Preset 已停用');
    }

    if (
      role !== Role.admin &&
      !preset.userLinks.some((link) => link.userId === userId)
    ) {
      throw new ForbiddenException('无权使用该 Preset');
    }

    return preset;
  }

  private buildPresetCreateInput(dto: CreatePresetDto): Prisma.PromptPresetCreateInput {
    // 创建 Preset 时顺手把 Prompt、用户和知识文档关联一起写入，减少多次请求成本。
    return {
      name: dto.name,
      description: dto.description,
      model: dto.model ?? process.env.DEFAULT_OPENAI_MODEL ?? 'gpt-4o',
      temperature: dto.temperature ?? 0.7,
      isActive: dto.isActive ?? true,
      enableUserThink: dto.enableUserThink ?? false,
      enableAdminThink: dto.enableAdminThink ?? true,
      promptLinks: dto.promptIds?.length
        ? {
            create: dto.promptIds.map((promptId, index) => ({
              prompt: { connect: { id: promptId } },
              sortOrder: index,
            })),
          }
        : undefined,
      userLinks: dto.userIds?.length
        ? {
            create: dto.userIds.map((userId) => ({
              user: { connect: { id: userId } },
            })),
          }
        : undefined,
      knowledgeLinks: dto.knowledgeDocumentIds?.length
        ? {
            create: dto.knowledgeDocumentIds.map((knowledgeDocumentId) => ({
              knowledgeDocument: { connect: { id: knowledgeDocumentId } },
            })),
          }
        : undefined,
    };
  }

  private buildPresetUpdateInput(dto: UpdatePresetDto): Prisma.PromptPresetUpdateInput {
    const data: Prisma.PromptPresetUpdateInput = {
      name: dto.name,
      description: dto.description,
      model: dto.model,
      temperature: dto.temperature,
      isActive: dto.isActive,
      enableUserThink: dto.enableUserThink,
      enableAdminThink: dto.enableAdminThink,
    };

    if (dto.promptIds) {
      // 更新关联关系时先清空再重建，逻辑简单直接，适合当前 MVP 阶段维护。
      data.promptLinks = {
        deleteMany: {},
        create: dto.promptIds.map((promptId, index) => ({
          prompt: { connect: { id: promptId } },
          sortOrder: index,
        })),
      };
    }

    if (dto.userIds) {
      data.userLinks = {
        deleteMany: {},
        create: dto.userIds.map((userId) => ({
          user: { connect: { id: userId } },
        })),
      };
    }

    if (dto.knowledgeDocumentIds) {
      data.knowledgeLinks = {
        deleteMany: {},
        create: dto.knowledgeDocumentIds.map((knowledgeDocumentId) => ({
          knowledgeDocument: { connect: { id: knowledgeDocumentId } },
        })),
      };
    }

    return data;
  }
}
