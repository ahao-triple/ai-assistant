/**
 * 文件说明：Prompt 管理页，负责 Prompt 的创建、编辑和状态管理。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { QuestionCircleOutlined } from '@ant-design/icons';
import {
  Button,
  Card,
  Form,
  Input,
  Modal,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { PageHeader } from '../components/PageHeader';
import type { Prompt } from '../types';

const PROMPT_TYPE_OPTIONS = [
  {
    value: 'global',
    label: 'global',
    title: '全局规则',
    description: '最顶层的统一约束。适合放系统身份、基础行为准则、回复语言、整体工作方式等长期稳定要求。',
  },
  {
    value: 'persona',
    label: 'persona',
    title: '角色设定',
    description: '定义 AI 扮演什么角色。适合放“你是产品经理助手”“你是法务审阅助手”这类身份与语气定位。',
  },
  {
    value: 'task',
    label: 'task',
    title: '任务规则',
    description: '约束当前 Preset 主要解决什么问题。适合放翻译、润色、总结、需求拆解、方案生成等具体任务要求。',
  },
  {
    value: 'style',
    label: 'style',
    title: '输出风格',
    description: '控制结果怎么表达。适合放“简洁”“分点输出”“默认中文”“先结论后步骤”这类呈现规则。',
  },
  {
    value: 'safety',
    label: 'safety',
    title: '安全边界',
    description: '限制不要做什么，或者遇到什么情况必须保守处理。适合放禁止事项、敏感内容边界、风险提醒规则。',
  },
] as const;

const PROMPT_TYPE_LABEL_MAP = Object.fromEntries(
  PROMPT_TYPE_OPTIONS.map((item) => [
    item.value,
    `${item.label} · ${item.title}`,
  ]),
) as Record<Prompt['type'], string>;

export function AdminPromptsPage() {
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [helpOpen, setHelpOpen] = useState(false);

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
        extra={(
          <Button
            className="ghost-button"
            icon={<QuestionCircleOutlined />}
            onClick={() => setHelpOpen(true)}
          >
            提示词说明
          </Button>
        )}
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
                options={PROMPT_TYPE_OPTIONS.map((item) => ({
                  label: `${item.label} · ${item.title}`,
                  value: item.value,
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
              render: (_, record) => (
                <Tag className="soft-tag">{PROMPT_TYPE_LABEL_MAP[record.type]}</Tag>
              ),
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

      <Modal
        title="提示词功能说明"
        open={helpOpen}
        onCancel={() => setHelpOpen(false)}
        footer={[
          <Button key="close" type="primary" onClick={() => setHelpOpen(false)}>
            我知道了
          </Button>,
        ]}
        width={760}
      >
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <Typography.Paragraph>
            这个项目里的提示词功能已经有具体实现，不是摆设。管理员创建的 Prompt
            不会自动对所有聊天生效，而是要先被绑定到某个 Preset 上，并且 Prompt
            本身处于启用状态，用户在聊天时选择了这个 Preset，系统才会真正把它带进模型上下文。
          </Typography.Paragraph>

          <Typography.Paragraph>
            当前后端真实生效逻辑是：
            聊天接口会先校验用户是否有权限使用目标 Preset，再读取这个 Preset
            绑定的有效 Prompt，按固定顺序拼接成 system prompt，然后再拼上知识文档内容和用户输入，一起发送给模型。
          </Typography.Paragraph>

          <Card size="small" className="glass-card">
            <Typography.Title level={5}>实际生效顺序</Typography.Title>
            <Typography.Paragraph style={{ marginBottom: 0 }}>
              global → persona → task → style → safety → knowledge context → user input
            </Typography.Paragraph>
          </Card>

          <div>
            <Typography.Title level={5}>每种提示词的作用</Typography.Title>
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
              {PROMPT_TYPE_OPTIONS.map((item) => (
                <Card key={item.value} size="small" className="glass-card">
                  <Space direction="vertical" size={6} style={{ width: '100%' }}>
                    <div>
                      <Tag className="soft-tag">{item.label}</Tag>
                      <Typography.Text strong>{item.title}</Typography.Text>
                    </div>
                    <Typography.Paragraph style={{ marginBottom: 0 }}>
                      {item.description}
                    </Typography.Paragraph>
                  </Space>
                </Card>
              ))}
            </Space>
          </div>

          <div>
            <Typography.Title level={5}>使用建议</Typography.Title>
            <Typography.Paragraph>
              `global` 适合放长期不变的底层规则，不要写一次性任务。
            </Typography.Paragraph>
            <Typography.Paragraph>
              `persona` 负责决定助手身份，避免同时塞太多互相冲突的人设。
            </Typography.Paragraph>
            <Typography.Paragraph>
              `task` 负责定义这个 Preset 主要做什么，是最适合做业务场景拆分的一层。
            </Typography.Paragraph>
            <Typography.Paragraph>
              `style` 负责输出格式和表达方式，适合放“默认中文”“分点输出”“先结论后步骤”。
            </Typography.Paragraph>
            <Typography.Paragraph style={{ marginBottom: 0 }}>
              `safety` 负责限制边界，适合放禁止编造、敏感内容谨慎回答、缺少信息时先说明不确定等规则。
            </Typography.Paragraph>
          </div>

          <div>
            <Typography.Title level={5}>当前范围限制</Typography.Title>
            <Typography.Paragraph style={{ marginBottom: 0 }}>
              现在的 Prompt 功能是“分层拼接 + Preset 绑定”模式，
              还没有做自动评分、条件触发、变量模板、工作流编排或向量检索增强。
              也就是说，它已经能稳定影响模型行为，但还不是复杂的 Agent Prompt 系统。
            </Typography.Paragraph>
          </div>
        </Space>
      </Modal>
    </div>
  );
}
