/**
 * 文件说明：角色守卫，在用户已登录的前提下进一步限制接口的角色访问范围。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { JwtPayload } from '../types/jwt-payload.type';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // 如果路由没有标记角色要求，则说明该接口只依赖登录态，不额外限制角色。
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!roles || roles.length === 0) {
      return true;
    }

    // 角色守卫依赖前置的 JWT 守卫把用户信息挂到 request.user，因此这里只做角色判断。
    const request = context.switchToHttp().getRequest();
    const user = request.user as JwtPayload | undefined;
    if (!user) {
      throw new UnauthorizedException('未登录');
    }

    return roles.includes(user.role);
  }
}
