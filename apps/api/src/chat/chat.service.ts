import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { MessageRole, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { PresetsService } from '../presets/presets.service';
import { OpenaiService } from '../openai/openai.service';
import { PromptComposerService } from '../openai/prompt-composer.service';
import { CreateChatMessageDto } from './dto/create-chat-message.dto';

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly presetsService: PresetsService,
    private readonly openaiService: OpenaiService,
    private readonly promptComposerService: PromptComposerService,
  ) {}

  async sendMessage(userId: string, role: Role, dto: CreateChatMessageDto) {
    const preset = await this.presetsService.assertUserCanUsePreset(
      userId,
      role,
      dto.presetId,
    );

    let conversation = dto.conversationId
      ? await this.prisma.conversation.findUnique({
          where: { id: dto.conversationId },
          include: { messages: { orderBy: { createdAt: 'asc' } } },
        })
      : null;

    if (conversation) {
      if (role !== Role.admin && conversation.userId !== userId) {
        throw new ForbiddenException('无权访问该会话');
      }
    } else {
      conversation = await this.prisma.conversation.create({
        data: {
          title: dto.content.slice(0, 40),
          userId,
          presetId: preset.id,
        },
        include: { messages: true },
      });
    }

    const systemPrompt = this.promptComposerService.compose({
      promptLinks: preset.promptLinks,
      knowledgeLinks: preset.knowledgeLinks,
    });

    const historyMessages = conversation.messages.map((message) => ({
      role: message.role,
      content: message.content,
    }));

    const assistantContent = await this.openaiService.createChatCompletion({
      model: preset.model,
      temperature: preset.temperature,
      messages: [
        { role: 'system', content: systemPrompt },
        ...historyMessages,
        { role: 'user', content: dto.content },
      ],
    });

    await this.prisma.$transaction([
      this.prisma.message.create({
        data: {
          conversationId: conversation.id,
          role: MessageRole.user,
          content: dto.content,
        },
      }),
      this.prisma.message.create({
        data: {
          conversationId: conversation.id,
          role: MessageRole.assistant,
          content: assistantContent,
        },
      }),
      this.prisma.conversation.update({
        where: { id: conversation.id },
        data: { updatedAt: new Date() },
      }),
    ]);

    const refreshedConversation = await this.prisma.conversation.findUnique({
      where: { id: conversation.id },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    return {
      conversationId: conversation.id,
      reply: assistantContent,
      conversation: refreshedConversation,
    };
  }

  async listConversations(userId: string, role: Role) {
    return this.prisma.conversation.findMany({
      where: role === Role.admin ? undefined : { userId },
      include: {
        preset: true,
        messages: {
          take: 1,
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async getConversation(userId: string, role: Role, id: string) {
    const conversation = await this.prisma.conversation.findUnique({
      where: { id },
      include: {
        preset: true,
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!conversation) {
      throw new NotFoundException('会话不存在');
    }

    if (role !== Role.admin && conversation.userId !== userId) {
      throw new ForbiddenException('无权访问该会话');
    }

    return conversation;
  }
}
