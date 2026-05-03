/**
 * 文件说明：用户服务，负责用户数据访问、密码哈希和安全用户信息转换。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Role, User } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateUserDto) {
    // 邮箱在当前系统中作为唯一登录标识，因此创建用户前必须先做唯一性校验。
    const existing = await this.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('邮箱已存在');
    }

    // 密码只保存哈希值，避免任何明文密码落库。
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        name: dto.name,
        passwordHash,
        role: dto.role ?? Role.user,
      },
    });

    return this.toSafeUser(user);
  }

  async findAll() {
    const users = await this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
    });

    // 所有返回给前端的用户对象都必须经过脱敏，不能带 passwordHash。
    return users.map((user) => this.toSafeUser(user));
  }

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async update(id: string, dto: UpdateUserDto) {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    const data: Prisma.UserUpdateInput = {
      email: dto.email,
      name: dto.name,
      role: dto.role,
      isActive: dto.isActive,
    };

    if (dto.password) {
      // 只有在管理员明确传入新密码时才重新计算哈希，避免误改导致用户无法登录。
      data.passwordHash = await bcrypt.hash(dto.password, 10);
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data,
    });

    return this.toSafeUser(updated);
  }

  async remove(id: string) {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    await this.prisma.user.delete({ where: { id } });
    return true;
  }

  toSafeUser(user: User) {
    // 统一的脱敏出口能避免未来在多个地方手动删除密码字段时出现遗漏。
    const { passwordHash, ...safeUser } = user;
    return safeUser;
  }
}
