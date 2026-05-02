import { Button, Card, Form, Input, InputNumber, Select, Switch, Table, Tag, Typography, message } from 'antd';
import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { PageHeader } from '../components/PageHeader';
import type { KnowledgeDocument, Prompt, PromptPreset, User } from '../types';

export function AdminPresetsPage() {
  const [presets, setPresets] = useState<PromptPreset[]>([]);
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [models, setModels] = useState<string[]>([]);

  async function load() {
    const [presetRes, promptRes, userRes, docRes, modelRes] = await Promise.all([
      apiClient.get('/presets'),
      apiClient.get('/prompts'),
      apiClient.get('/users'),
      apiClient.get('/knowledge'),
      apiClient.get('/openai/models').catch(() => ({ data: [] })),
    ]);
    setPresets(presetRes.data);
    setPrompts(promptRes.data);
    setUsers(userRes.data);
    setDocuments(docRes.data);
    setModels(modelRes.data.map((item: { id: string }) => item.id));
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Admin / Presets"
        title="Preset 管理"
        description="把模型、Prompt 组合、知识文档和用户授权收敛成一个可复用的工作入口。"
        tags={[`${presets.length} 个 Preset`, `${models.length || 1} 个模型候选`]}
      />
      <Card className="glass-card admin-form-card">
        <div className="panel-title-row">
          <Typography.Title level={4} className="panel-title">
            新增 Preset
          </Typography.Title>
        </div>
        <Form
          layout="vertical"
          onFinish={async (values) => {
            await apiClient.post('/presets', values);
            message.success('创建成功');
            await load();
          }}
        >
          <div className="admin-grid-form">
            <Form.Item name="name" label="名称" rules={[{ required: true }]}>
              <Input />
            </Form.Item>
            <Form.Item name="description" label="描述">
              <Input />
            </Form.Item>
            <Form.Item name="model" label="模型" initialValue="gpt-4o">
              <Select
                showSearch
                options={
                  models.length > 0
                    ? models.map((model) => ({ label: model, value: model }))
                    : [{ label: 'gpt-4o', value: 'gpt-4o' }]
                }
              />
            </Form.Item>
            <Form.Item name="temperature" label="温度" initialValue={0.7}>
              <InputNumber min={0} max={2} step={0.1} style={{ width: '100%' }} />
            </Form.Item>
          </div>
          <Form.Item name="promptIds" label="绑定 Prompt">
            <Select
              mode="multiple"
              options={prompts.map((item) => ({
                label: `${item.name} (${item.type})`,
                value: item.id,
              }))}
            />
          </Form.Item>
          <Form.Item name="userIds" label="授权用户">
            <Select
              mode="multiple"
              options={users.map((item) => ({
                label: `${item.name} (${item.email})`,
                value: item.id,
              }))}
            />
          </Form.Item>
          <Form.Item name="knowledgeDocumentIds" label="绑定知识文档">
            <Select
              mode="multiple"
              options={documents.map((item) => ({ label: item.name, value: item.id }))}
            />
          </Form.Item>
          <Button htmlType="submit" type="primary">
            新增 Preset
          </Button>
        </Form>
      </Card>

      <Card className="glass-card data-table-card">
        <Table
          rowKey="id"
          dataSource={presets}
          columns={[
            { title: '名称', dataIndex: 'name' },
            { title: '模型', dataIndex: 'model' },
            { title: '温度', dataIndex: 'temperature' },
            { title: 'Prompt 数量', render: (_, record) => record.promptLinks.length },
            { title: '用户数量', render: (_, record) => record.userLinks.length },
            {
              title: '状态',
              render: (_, record) => (
                <Tag className="soft-tag">{record.isActive ? 'active' : 'paused'}</Tag>
              ),
            },
            {
              title: '启用',
              render: (_, record) => (
                <Switch
                  checked={record.isActive}
                  onChange={async (checked) => {
                    await apiClient.patch(`/presets/${record.id}`, { isActive: checked });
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
