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
    return this.prisma.knowledgeDocument.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async createFromFile(file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException('请上传文件');
    }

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
