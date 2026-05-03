/**
 * 文件说明：OpenAI 服务，负责初始化客户端并向模型平台发送对话请求。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import OpenAI from 'openai';

type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

@Injectable()
export class OpenaiService {
  private readonly client: OpenAI | null;
  private readonly defaultModel: string;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    const baseURL = this.configService.get<string>('OPENAI_BASE_URL');
    this.defaultModel = this.configService.get<string>('DEFAULT_OPENAI_MODEL', 'gpt-4o');
    // 当未配置 API Key 时不直接在启动阶段报错，而是在真正调用模型时给出更明确的提示。
    this.client = apiKey
      ? new OpenAI({
          apiKey,
          baseURL: baseURL || undefined,
        })
      : null;
  }

  async createChatCompletion(params: {
    model: string;
    temperature: number;
    messages: ChatMessage[];
  }) {
    if (!this.client) {
      throw new InternalServerErrorException('OPENAI_API_KEY 未配置');
    }

    // Preset 可以指定模型；如果未指定，则回退到环境变量中的默认模型。
    const response = await this.client.chat.completions.create({
      model: params.model || this.defaultModel,
      temperature: params.temperature,
      messages: params.messages,
    });

    return response.choices[0]?.message?.content?.trim() ?? '';
  }

  async listModels() {
    if (!this.client) {
      throw new InternalServerErrorException('OPENAI_API_KEY 未配置');
    }

    // 这里返回的是精简后的模型信息，避免把前端当前不需要的字段全部暴露出去。
    const response = await this.client.models.list();
    return response.data.map((model) => ({
      id: model.id,
      created: model.created,
      ownedBy: model.owned_by,
    }));
  }
}
