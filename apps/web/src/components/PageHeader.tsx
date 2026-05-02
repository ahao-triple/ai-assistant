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
