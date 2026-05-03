/**
 * 文件说明：JWT 载荷类型定义，统一描述 Token 中保存的最小用户身份信息。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { Role } from '@prisma/client';

export type JwtPayload = {
  sub: string;
  email: string;
  role: Role;
};
