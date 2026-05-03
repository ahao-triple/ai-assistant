/**
 * 文件说明：应用整体布局组件，负责侧边导航、顶部信息和内容区域排布。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { Avatar, Button, Layout, Menu, Segmented, Tag, Typography } from 'antd';
import {
  AppstoreOutlined,
  LogoutOutlined,
  MessageOutlined,
  RobotOutlined,
  SkinOutlined,
  UserOutlined,
  FileTextOutlined,
  DatabaseOutlined,
} from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';
import type { User } from '../types';
import { clearStoredAuth } from '../auth/auth';

const { Header, Sider, Content } = Layout;

export function AppLayout({
  user,
  theme,
  onToggleTheme,
  children,
}: {
  user: User;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  children: React.ReactNode;
}) {
  const navigate = useNavigate();
  const location = useLocation();

  // 管理员和普通用户看到的导航不一样，这里直接基于角色构造菜单项，避免写两套路由壳子。
  const items = [
    { key: '/chat', icon: <MessageOutlined />, label: '聊天' },
    ...(user.role === 'admin'
      ? [
          { key: '/admin', icon: <AppstoreOutlined />, label: '后台总览' },
          { key: '/admin/users', icon: <UserOutlined />, label: '用户管理' },
          { key: '/admin/prompts', icon: <FileTextOutlined />, label: 'Prompt 管理' },
          { key: '/admin/presets', icon: <RobotOutlined />, label: 'Preset 管理' },
          { key: '/admin/knowledge', icon: <DatabaseOutlined />, label: '知识库管理' },
        ]
      : []),
  ];

  return (
    <Layout className="app-shell">
      <Sider width={280} className="app-sider">
        <div className="brand-panel">
          <div className="brand-mark">AI</div>
          <div>
            <div className="brand-title">AI Assistant</div>
            <div className="brand-subtitle">Private Team Workspace</div>
          </div>
        </div>
        <Menu
          className="app-menu"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={items}
          // 点击菜单直接使用路由跳转，让布局层成为应用主导航入口。
          onClick={({ key }) => navigate(key)}
        />
        <div className="sider-footer">
          <div className="user-badge">
            <Avatar className="user-avatar">{user.name.slice(0, 1).toUpperCase()}</Avatar>
            <div>
              <Typography.Text strong>{user.name}</Typography.Text>
              <div>
                <Tag className="soft-tag">{user.role}</Tag>
              </div>
            </div>
          </div>
        </div>
      </Sider>
      <Layout className="main-layout">
        <Header className="header">
          <div className="header-intro">
            <div className="header-kicker">Workspace</div>
            <Typography.Title level={4} className="header-title">
              {location.pathname === '/chat' ? '团队聊天空间' : '管理控制台'}
            </Typography.Title>
          </div>
          <div className="header-actions">
            <div className="theme-switch">
              <SkinOutlined className="theme-switch-icon" />
              <Segmented
                value={theme}
                onChange={(value) => {
                  if (value !== theme) {
                    onToggleTheme();
                  }
                }}
                options={[
                  { label: '白', value: 'light' },
                  { label: '黑', value: 'dark' },
                ]}
              />
            </div>
            <Button
              type="default"
              icon={<LogoutOutlined />}
              className="ghost-button"
              onClick={() => {
                // 退出时先清理本地登录态，再跳回登录页，防止残留旧 Token。
                clearStoredAuth();
                navigate('/login');
              }}
            >
              退出登录
            </Button>
          </div>
        </Header>
        <Content className="content">{children}</Content>
      </Layout>
    </Layout>
  );
}
