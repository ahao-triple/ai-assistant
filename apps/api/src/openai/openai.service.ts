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

    const response = await this.client.models.list();
    return response.data.map((model) => ({
      id: model.id,
      created: model.created,
      ownedBy: model.owned_by,
    }));
  }
}
