/**
 * 文件说明：前端 API 客户端，对 Axios 做统一封装，自动携带 JWT 并提取后端 data 包装层。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
});

apiClient.interceptors.request.use((config) => {
  // 所有接口请求统一在这里补 Authorization，页面层不需要重复拼接 Token。
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 后端统一返回 { data, error } 结构，这里直接解包，简化页面层的调用写法。
apiClient.interceptors.response.use((response) => response.data);
