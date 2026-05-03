/**
 * 文件说明：后台首页，用于展示管理入口和功能概览。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { Card, Col, Row, Space, Typography } from 'antd';
import { PageHeader } from '../components/PageHeader';

const items = [
  {
    title: '用户与权限',
    text: '创建管理员与普通成员，控制谁可以访问哪些预设。',
  },
  {
    title: 'Prompt 体系',
    text: '按 global、persona、task、style、safety 组合出稳定指令链。',
  },
  {
    title: 'Preset 编排',
    text: '把模型、Prompt、知识文档和授权用户收敛成可复用入口。',
  },
  {
    title: '知识文档',
    text: '上传 txt 或 md 文档，直接注入上下文，先用最轻量的方式跑起来。',
  },
];

export function AdminHomePage() {
  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Admin Console"
        title="后台总览"
        description="这里保留了 MVP 需要的四块核心能力，结构尽量克制，方便你继续迭代。"
        tags={['Users', 'Prompts', 'Presets', 'Knowledge']}
      />
      <Row gutter={[20, 20]}>
        {items.map((item) => (
          <Col key={item.title} xs={24} md={12}>
            <Card className="glass-card metric-card">
              <Space direction="vertical" size={8}>
                <Typography.Text className="metric-label">
                  {item.title}
                </Typography.Text>
                <Typography.Paragraph className="metric-text">
                  {item.text}
                </Typography.Paragraph>
              </Space>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  );
}
