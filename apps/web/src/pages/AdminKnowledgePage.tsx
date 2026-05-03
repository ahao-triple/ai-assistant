/**
 * 文件说明：知识库管理页，负责上传、查看、编辑和删除知识文档。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { Button, Card, Form, Table, Tag, Typography, Upload, message } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import { useEffect, useState } from 'react';
import { apiClient } from '../api/client';
import { PageHeader } from '../components/PageHeader';
import type { KnowledgeDocument } from '../types';

export function AdminKnowledgePage() {
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [fileList, setFileList] = useState<File[]>([]);

  async function load() {
    const response = await apiClient.get('/knowledge');
    setDocuments(response.data);
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <div className="page-stack">
      <PageHeader
        eyebrow="Admin / Knowledge"
        title="知识文档"
        description="先用最轻量的文档注入方式管理上下文，不做向量检索，保证 MVP 路径保持干净。"
        tags={[`${documents.length} 份文档`, 'txt / md', '50KB limit']}
      />
      <Card className="glass-card admin-form-card">
        <div className="panel-title-row">
          <Typography.Title level={4} className="panel-title">
            上传文档
          </Typography.Title>
        </div>
        <Form
          onFinish={async () => {
            if (!fileList[0]) {
              message.warning('请选择文件');
              return;
            }
            const formData = new FormData();
            formData.append('file', fileList[0]);
            await apiClient.post('/knowledge/upload', formData, {
              headers: { 'Content-Type': 'multipart/form-data' },
            });
            message.success('上传成功');
            setFileList([]);
            await load();
          }}
        >
          <Upload
            beforeUpload={(file) => {
              setFileList([file]);
              return false;
            }}
            fileList={fileList as never[]}
            onRemove={() => setFileList([])}
          >
            <Button icon={<UploadOutlined />} className="ghost-button">
              选择 txt / md 文件
            </Button>
          </Upload>
          <Button type="primary" htmlType="submit" style={{ marginTop: 16 }}>
            上传知识文档
          </Button>
        </Form>
      </Card>

      <Card className="glass-card data-table-card">
        <Table
          rowKey="id"
          dataSource={documents}
          columns={[
            { title: '文件名', dataIndex: 'name' },
            {
              title: '类型',
              render: (_, record) => <Tag className="soft-tag">{record.mimeType}</Tag>,
            },
            { title: '大小', dataIndex: 'size' },
          ]}
        />
      </Card>
    </div>
  );
}
