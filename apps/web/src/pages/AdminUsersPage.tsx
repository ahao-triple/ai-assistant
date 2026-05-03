/**
 * 文件说明：用户管理页，负责用户列表展示以及用户资料修改。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { Button, Card, Form, Input, Select, Switch, Table, Tag, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { PageHeader } from '../components/PageHeader';
import type { User } from '../types';

export function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);

  async function load() {
    const response = await apiClient.get('/users');
    setUsers(response.data);
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Admin / Users"
        title="用户管理"
        description="维护管理员和普通成员的基础账号信息，先把权限入口收敛到最核心的两种角色。"
        tags={[`${users.length} 个账号`, 'admin / user']}
      />
      <Card className="glass-card admin-form-card">
        <div className="panel-title-row">
          <Typography.Title level={4} className="panel-title">
            新增用户
          </Typography.Title>
        </div>
        <Form
          layout="vertical"
          className="admin-grid-form"
          onFinish={async (values) => {
            await apiClient.post('/users', values);
            message.success('创建成功');
            await load();
          }}
        >
          <Form.Item name="email" label="邮箱" rules={[{ required: true }]}>
            <Input placeholder="邮箱" />
          </Form.Item>
          <Form.Item name="name" label="姓名" rules={[{ required: true }]}>
            <Input placeholder="姓名" />
          </Form.Item>
          <Form.Item name="password" label="密码" rules={[{ required: true }]}>
            <Input.Password placeholder="密码" />
          </Form.Item>
          <Form.Item name="role" label="角色" initialValue="user">
            <Select
              options={[
                { label: 'user', value: 'user' },
                { label: 'admin', value: 'admin' },
              ]}
            />
          </Form.Item>
          <Button htmlType="submit" type="primary">
            新增用户
          </Button>
        </Form>
      </Card>
      <Card className="glass-card data-table-card">
        <Table
          rowKey="id"
          dataSource={users}
          columns={[
            { title: '邮箱', dataIndex: 'email' },
            { title: '姓名', dataIndex: 'name' },
            {
              title: '角色',
              render: (_, record) => <Tag className="soft-tag">{record.role}</Tag>,
            },
            {
              title: '启用',
              render: (_, record) => (
                <Switch
                  checked={record.isActive}
                  onChange={async (checked) => {
                    await apiClient.patch(`/users/${record.id}`, { isActive: checked });
                    await load();
                  }}
                />
              ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
