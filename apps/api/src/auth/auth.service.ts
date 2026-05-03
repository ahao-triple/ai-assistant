/**
 * 文件说明：认证服务，负责校验账号密码、签发 JWT，并返回前端可安全使用的用户信息。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto) {
    // 登录先按邮箱查用户，再校验账号状态与密码哈希，避免把明文密码暴露给数据库层。
    const user = await this.usersService.findByEmail(dto.email);
    if (!user || !user.isActive) {
      throw new UnauthorizedException('邮箱或密码错误');
    }

    const isValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedException('邮箱或密码错误');
    }

    // Token 中只放最小必需身份信息，既能满足权限判断，也能减少敏感信息暴露。
    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      accessToken,
      user: this.usersService.toSafeUser(user),
    };
  }

  async me(userId: string) {
    // /auth/me 用于前端刷新页面后恢复登录态，因此只返回去敏后的用户信息。
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('用户不存在');
    }

    return this.usersService.toSafeUser(user);
  }
}
