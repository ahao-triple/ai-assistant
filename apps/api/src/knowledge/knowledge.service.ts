/**
 * 文件说明：知识库服务，负责文件校验、文本提取和知识文档持久化。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateKnowledgeDto } from './dto/update-knowledge.dto';

const MAX_FILE_SIZE = 50 * 1024;
const ALLOWED_MIME_TYPES = ['text/plain', 'text/markdown'];
const ALLOWED_EXTENSIONS = ['.txt', '.md'];

@Injectable()
export class KnowledgeService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    // 管理页按创建时间倒序展示，方便管理员优先看到最近上传或修改过的文档。
    return this.prisma.knowledgeDocument.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async createFromFile(file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('请上传文件');
    }

    // 双重校验扩展名和 MIME 类型，可以拦掉大多数误传文件，避免二进制内容进入数据库。
    const fileName = file.originalname.toLowerCase();
    const hasValidExtension = ALLOWED_EXTENSIONS.some((ext) =>
      fileName.endsWith(ext),
    );
    if (
      !hasValidExtension ||
      (file.mimetype && !ALLOWED_MIME_TYPES.includes(file.mimetype))
    ) {
      throw new BadRequestException('只支持 txt 或 md 文件');
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException('知识库文件不能超过 50KB');
    }

    // MVP 版本直接把纯文本写入数据库，后续如引入切片或向量化，也可从这里继续扩展。
    return this.prisma.knowledgeDocument.create({
      data: {
        name: file.originalname,
        mimeType: file.mimetype || 'text/plain',
        content: file.buffer.toString('utf-8'),
        size: file.size,
      },
    });
  }

  async update(id: string, dto: UpdateKnowledgeDto) {
    await this.findOne(id);
    return this.prisma.knowledgeDocument.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.knowledgeDocument.delete({ where: { id } });
    return true;
  }

  async findOne(id: string) {
    const document = await this.prisma.knowledgeDocument.findUnique({
      where: { id },
    });
    if (!document) {
      throw new NotFoundException('知识文档不存在');
    }

    return document;
  }
}
