/**
 * 文件说明：知识库模块，声明知识文档相关控制器与服务。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { Module } from '@nestjs/common';
import { KnowledgeController } from './knowledge.controller';
import { KnowledgeService } from './knowledge.service';

@Module({
  controllers: [KnowledgeController],
  providers: [KnowledgeService],
  exports: [KnowledgeService],
})
export class KnowledgeModule {}
