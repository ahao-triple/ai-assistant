import { Button, Card, Form, Input, Select, Switch, Table, Tag, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { PageHeader } from '../components/PageHeader';
import type { Prompt } from '../types';

export function AdminPromptsPage() {
  const [prompts, setPrompts] = useState<Prompt[]>([]);

  async function load() {
    const response = await apiClient.get('/prompts');
    setPrompts(response.data);
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Admin / Prompts"
        title="Prompt 管理"
        description="把规则拆成更稳定的层：全局、角色、任务、风格和安全边界，方便后续组合复用。"
        tags={[`${prompts.length} 条 Prompt`, 'Layered Prompting']}
      />
      <Card className="glass-card admin-form-card">
        <div className="panel-title-row">
          <Typography.Title level={4} className="panel-title">
            新增 Prompt
          </Typography.Title>
        </div>
        <Form
          layout="vertical"
          onFinish={async (values) => {
            await apiClient.post('/prompts', values);
            message.success('创建成功');
            await load();
          }}
        >
          <div className="admin-grid-form">
            <Form.Item name="name" label="名称" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item name="type" label="类型" rules={[{ required: true }]}>
              <Select
                options={['global', 'persona', 'task', 'style', 'safety'].map((value) => ({
                  label: value,
                  value,
                }))}
              />
            </Form.Item>
          </div>
          <Form.Item name="content" label="内容" rules={[{ required: true }]}>
            <Input.TextArea rows={5} />
          </Form.Item>
          <Button htmlType="submit" type="primary">
            新增 Prompt
          </Button>
        </Form>
      </Card>

      <Card className="glass-card data-table-card">
        <Table
          rowKey="id"
          dataSource={prompts}
          columns={[
            { title: '名称', dataIndex: 'name' },
            {
              title: '类型',
              render: (_, record) => <Tag className="soft-tag">{record.type}</Tag>,
            },
            { title: '内容', dataIndex: 'content' },
            {
              title: '启用',
              render: (_, record) => (
                <Switch
                  checked={record.isActive}
                  onChange={async (checked) => {
                    await apiClient.patch(`/prompts/${record.id}`, { isActive: checked });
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
