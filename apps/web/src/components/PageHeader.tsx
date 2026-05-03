/**
 * 文件说明：页面头部组件，用于统一后台页面标题、副标题和右侧操作区样式。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import { Space, Tag, Typography } from 'antd';

export function PageHeader({
  eyebrow,
  title,
  description,
  tags,
  extra,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  tags?: string[];
  extra?: React.ReactNode;
}) {
  return (
    <div className="page-header">
      <div>
        {eyebrow ? <div className="page-eyebrow">{eyebrow}</div> : null}
        <Typography.Title level={2} className="page-title">
          {title}
        </Typography.Title>
        <Typography.Paragraph className="page-description">
          {description}
        </Typography.Paragraph>
        {tags?.length ? (
          <Space wrap>
            {tags.map((tag) => (
              <Tag key={tag} className="soft-tag">
                {tag}
              </Tag>
            ))}
          </Space>
        ) : null}
      </div>
      {extra ? <div className="page-header-extra">{extra}</div> : null}
    </div>
  );
}
