/**
 * 文件说明：聊天服务，串联 Preset 权限校验、Prompt 组合、模型调用与消息落库，是核心业务主链路。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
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
    // 第一步先确认当前用户是否真的有权使用目标 Preset，避免越权调用模型。
    const preset = await this.presetsService.assertUserCanUsePreset(
      userId,
      role,
      dto.presetId,
    );

    // 如果前端带了 conversationId，则继续旧会话；否则创建一个新会话承载本次对话。
    let conversation = dto.conversationId
      ? await this.prisma.conversation.findUnique({
          where: { id: dto.conversationId },
          include: { messages: { orderBy: { createdAt: 'asc' } } },
        })
      : null;

    if (conversation) {
      // 管理员允许查看所有会话，普通用户只能访问自己的会话，防止会话越权读取。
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

    // system prompt 的拼接被独立封装，确保 Prompt 顺序、知识文档拼接规则集中维护。
    const systemPrompt = this.promptComposerService.compose({
      promptLinks: preset.promptLinks,
      knowledgeLinks: preset.knowledgeLinks,
    });

    // 发送给模型的历史消息只使用数据库中的真实消息，避免临时 UI 状态污染上下文。
    const historyMessages = conversation.messages.map((message) => ({
      role: message.role,
      content: message.content,
    }));

    // 最终消息顺序是 system -> history -> latest user input，这与项目的提示词设计保持一致。
    const assistantContent = await this.openaiService.createChatCompletion({
      model: preset.model,
      temperature: preset.temperature,
      messages: [
        { role: 'system', content: systemPrompt },
        ...historyMessages,
        { role: 'user', content: dto.content },
      ],
    });

    // 用户消息与 AI 回复放在同一事务中写入，保证会话状态不会只写入一半。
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

    // 返回前重新读取一次完整会话，确保前端拿到的是数据库最终状态，而不是内存中的临时对象。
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
    // 管理员可以查看全部会话，普通用户只能看到自己的会话列表。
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

    // 单会话详情同样要做用户归属校验，避免通过猜测 ID 直接访问他人内容。
    if (role !== Role.admin && conversation.userId !== userId) {
      throw new ForbiddenException('无权访问该会话');
    }

    return conversation;
  }
}
