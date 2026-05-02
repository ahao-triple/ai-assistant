import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePresetDto } from './dto/create-preset.dto';
import { UpdatePresetDto } from './dto/update-preset.dto';

const presetInclude = {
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
    return {
      name: dto.name,
      description: dto.description,
      model: dto.model ?? process.env.DEFAULT_OPENAI_MODEL ?? 'gpt-4o',
      temperature: dto.temperature ?? 0.7,
      isActive: dto.isActive ?? true,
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
    };

    if (dto.promptIds) {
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
