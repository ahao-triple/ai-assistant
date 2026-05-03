/**
 * 文件说明：登录页，负责账号登录、错误提示和登录成功后的跳转。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { Button, Card, Form, Input, Space, Typography, message } from 'antd';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiClient } from '../api/client';
import { setStoredAuth } from '../auth/auth';
import type { User } from '../types';

export function LoginPage({ onLogin }: { onLogin: (user: User) => void }) {
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  return (
    <div className="login-shell">
      <div className="login-orb login-orb-left" />
      <div className="login-orb login-orb-right" />
      <div className="login-grid">
        <div className="login-copy">
          <div className="page-eyebrow">Lobe-inspired MVP</div>
          <Typography.Title className="login-title">
            为内部团队准备的
            <br />
            AI 协作工作台
          </Typography.Title>
          <Typography.Paragraph className="login-description">
            保持最少的流程，把 Prompt、Preset、知识文档和聊天主链路收进一个轻量界面里。
          </Typography.Paragraph>
          <Space wrap>
            <span className="feature-pill">Prompt Layers</span>
            <span className="feature-pill">Preset Access</span>
            <span className="feature-pill">Knowledge Context</span>
          </Space>
        </div>
        <Card className="glass-card login-card">
          <Typography.Title level={3} className="login-card-title">
            登录工作台
          </Typography.Title>
          <Typography.Paragraph className="page-description">
            使用管理员或普通用户账号登录内部助手。
          </Typography.Paragraph>
          <Form
            layout="vertical"
            onFinish={async (values) => {
              setLoading(true);
              try {
                // 登录成功后把 Token 和用户信息存到本地，再把全局登录态同步给根组件。
                const response = await apiClient.post('/auth/login', values);
                setStoredAuth(response.data.accessToken, response.data.user);
                onLogin(response.data.user);
                navigate('/chat');
              } catch {
                message.error('登录失败，请检查邮箱和密码');
              } finally {
                setLoading(false);
              }
            }}
            initialValues={{
              email: 'admin@example.com',
              password: 'admin123',
            }}
          >
            <Form.Item label="邮箱" name="email" rules={[{ required: true }]}>
              <Input size="large" />
            </Form.Item>
            <Form.Item label="密码" name="password" rules={[{ required: true }]}>
              <Input.Password size="large" />
            </Form.Item>
            <Button type="primary" htmlType="submit" loading={loading} block size="large">
              进入控制台
            </Button>
          </Form>
          <div className="login-hint">默认账号：admin@example.com / admin123</div>
        </Card>
      </div>
    </div>
  );
}
