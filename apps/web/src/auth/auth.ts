/**
 * 文件说明：前端登录态工具函数，集中管理 Token 与用户信息的本地存取逻辑。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import type { User } from '../types';

export function getStoredToken() {
  return localStorage.getItem('token');
}

export function setStoredAuth(token: string, user: User) {
  // 登录成功后同时缓存 Token 与用户对象，页面刷新时可以先恢复本地界面状态。
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

export function clearStoredAuth() {
  // 退出登录或鉴权失效时必须同步清空两类信息，避免界面残留旧用户状态。
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

export function getStoredUser(): User | null {
  // 统一在这里做 JSON 反序列化，减少各页面重复处理本地存储格式。
  const raw = localStorage.getItem('user');
  return raw ? (JSON.parse(raw) as User) : null;
}
