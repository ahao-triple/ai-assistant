/**
 * 文件说明：聊天页，负责加载 Preset、切换会话、发送消息以及展示 AI 回复。
 * 备注：本文件已补充中文注释，目的是帮助后续维护者快速理解职责边界与实现意图。
 */
import {
  ArrowUpOutlined,
  EditOutlined,
  ThunderboltOutlined,
  DownOutlined,
} from '@ant-design/icons';
import {
  Button,
  Card,
  Empty,
  Input,
  List,
  Select,
  Tag,
  Typography,
  message,
} from 'antd';
import { useEffect, useRef, useState } from 'react';
import { apiClient } from '../api/client';
import type { Conversation, Message, PromptPreset, User } from '../types';

function createTempMessage(role: Message['role'], content: string): Message {
  // 前端乐观更新时需要临时消息 ID，避免等待后端返回后界面才出现占位内容。
  return {
    id: `temp-${role}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    role,
    content,
    createdAt: new Date().toISOString(),
  };
}

function extractThinkParts(content: string) {
  const match = content.match(/<think>([\s\S]*?)<\/think>/i);
  if (!match) {
    return {
      hasThink: false,
      think: '',
      answer: content.trim(),
    };
  }

  const think = match[1].trim();
  const answer = content.replace(match[0], '').trim();

  return {
    hasThink: true,
    think,
    answer,
  };
}

function stripThinkTags(content: string) {
  return content.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
}

function hasThinkTags(content: string) {
  return /<think>[\s\S]*?<\/think>/i.test(content);
}

export function ChatPage({ user }: { user: User }) {
  const [presets, setPresets] = useState<PromptPreset[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [displayConversation, setDisplayConversation] = useState<Conversation | null>(null);
  const [presetId, setPresetId] = useState<string>();
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [isAssistantTyping, setIsAssistantTyping] = useState(false);
  const streamTimerRef = useRef<ReturnType<typeof window.setInterval> | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  async function loadInitial() {
    // 页面初始化时并行拉取 Preset 与会话列表，减少首屏等待时间。
    const [presetRes, conversationRes] = await Promise.all([
      apiClient.get('/presets/mine'),
      apiClient.get('/chat/conversations'),
    ]);
    setPresets(presetRes.data);
    setConversations(conversationRes.data);
    setPresetId((currentPresetId: string | undefined) => currentPresetId ?? presetRes.data[0]?.id);
  }

  function stopStreaming() {
    // 每次切换会话或组件卸载前都要清理定时器，避免旧动画继续写入状态。
    if (streamTimerRef.current) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
  }

  function renderConversation(
    conversation: Conversation,
    options?: { animateLastAssistant?: boolean },
  ) {
    stopStreaming();
    setActiveConversation(conversation);

    // 非动画场景直接展示完整消息；只有在新回复返回时才播放逐字渲染效果。
    if (!options?.animateLastAssistant) {
      setDisplayConversation(conversation);
      setIsAssistantTyping(false);
      return;
    }

    // 这里只对最后一条 assistant 消息做动画，既保留“流式感”，又不需要真正接入流式接口。
    const lastAssistantIndex = [...conversation.messages]
      .map((item, index) => ({ item, index }))
      .reverse()
      .find(({ item }) => item.role === 'assistant')?.index;

    if (lastAssistantIndex === undefined) {
      setDisplayConversation(conversation);
      setIsAssistantTyping(false);
      return;
    }

    const targetMessage = conversation.messages[lastAssistantIndex];
    const targetContainsThinkTags = hasThinkTags(targetMessage.content);
    const skeletonMessages = conversation.messages.map((item, index) =>
      index === lastAssistantIndex ? { ...item, content: '' } : item,
    );

    setDisplayConversation({ ...conversation, messages: skeletonMessages });
    setIsAssistantTyping(true);

    // 如果模型回复里包含 <think> 标签，就不要逐字显示原始内容，否则会把标签本身闪给用户看。
    if (targetContainsThinkTags) {
      window.setTimeout(() => {
        setDisplayConversation(conversation);
        setIsAssistantTyping(false);
      }, 520);
      return;
    }

    let cursor = 0;
    const fullText = targetMessage.content;
    const step = Math.max(1, Math.ceil(fullText.length / 90));

    // 使用定时器模拟逐步输出，让当前 MVP 在没有流式接口时也能保留聊天反馈感。
    streamTimerRef.current = window.setInterval(() => {
      cursor = Math.min(fullText.length, cursor + step);
      setDisplayConversation((currentConversation) => {
        if (!currentConversation) {
          return currentConversation;
        }

        return {
          ...currentConversation,
          messages: currentConversation.messages.map((item, index) =>
            index === lastAssistantIndex
              ? { ...item, content: fullText.slice(0, cursor) }
              : item,
          ),
        };
      });

      if (cursor >= fullText.length) {
        stopStreaming();
        setIsAssistantTyping(false);
      }
    }, 18);
  }

  async function openConversation(id: string) {
    // 点击左侧会话列表时，按需拉取完整消息，避免列表接口一次返回过多内容。
    const response = await apiClient.get(`/chat/conversations/${id}`);
    renderConversation(response.data);
  }

  function resetConversation() {
    // 新对话并不会立刻创建数据库记录，而是等用户真正发送消息后再建会话。
    stopStreaming();
    setActiveConversation(null);
    setDisplayConversation(null);
    setIsAssistantTyping(false);
  }

  async function sendMessage() {
    const trimmedContent = content.trim();
    if (!presetId || !trimmedContent) {
      message.warning('请选择 Preset 并输入内容');
      return;
    }

    // 先用乐观更新把用户消息和“AI 正在回复”占位展示出来，提升交互流畅度。
    const optimisticConversation: Conversation = displayConversation
      ? {
          ...displayConversation,
          messages: [
            ...displayConversation.messages,
            createTempMessage('user', trimmedContent),
            createTempMessage('assistant', ''),
          ],
          updatedAt: new Date().toISOString(),
        }
      : {
          id: 'temp-conversation',
          title: trimmedContent.slice(0, 40),
          presetId,
          updatedAt: new Date().toISOString(),
          messages: [
            createTempMessage('user', trimmedContent),
            createTempMessage('assistant', ''),
          ],
        };

    setDisplayConversation(optimisticConversation);
    setIsAssistantTyping(true);
    setContent('');
    setLoading(true);

    try {
      const response = await apiClient.post('/chat/messages', {
        presetId,
        content: trimmedContent,
        conversationId: activeConversation?.id,
      });
      // 以后端返回的真实会话为准，再触发一次逐字展示，保证状态与数据库完全一致。
      renderConversation(response.data.conversation, { animateLastAssistant: true });
      await loadInitial();
    } catch {
      message.error('发送失败，请检查 API 或模型配置');
      setDisplayConversation(activeConversation);
      setIsAssistantTyping(false);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadInitial();
    return () => {
      stopStreaming();
    };
  }, []);

  useEffect(() => {
    // 每次消息变化都把滚动条推到最底部，保证用户能立即看到最新一条对话。
    chatScrollRef.current?.scrollTo({
      top: chatScrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [displayConversation, isAssistantTyping]);

  const currentPreset = presets.find((preset) => preset.id === presetId);
  const showThink = currentPreset
    ? user.role === 'admin'
      ? currentPreset.enableAdminThink
      : currentPreset.enableUserThink
    : false;

  return (
    <div className="chat-workspace">
      <Card className="glass-card conversation-card chat-sidebar-card">
        <div className="chat-sidebar-head">
          <div>
            <div className="panel-kicker">Conversations</div>
            <Typography.Title level={4} className="panel-title">
              会话
            </Typography.Title>
          </div>
          <Button className="ghost-button" icon={<EditOutlined />} onClick={resetConversation}>
            新对话
          </Button>
        </div>
        <List
          dataSource={conversations}
          locale={{ emptyText: <Empty description="暂无会话" /> }}
          renderItem={(item) => (
            <List.Item
              onClick={() => void openConversation(item.id)}
              className={`conversation-item ${activeConversation?.id === item.id ? 'active' : ''}`}
            >
              <div>
                <Typography.Text strong>{item.title || '新会话'}</Typography.Text>
                <div className="muted">{new Date(item.updatedAt).toLocaleString()}</div>
              </div>
            </List.Item>
          )}
        />
      </Card>

      <div className="chat-main">
        <div className="chat-topbar">
          <div>
            <div className="panel-kicker">Chat</div>
            <Typography.Title level={3} className="panel-title">
              {currentPreset?.name ?? '选择一个 Preset 开始聊天'}
            </Typography.Title>
          </div>
          <div className="chat-toolbar">
            <Select
              placeholder="选择 Preset"
              className="chat-preset-select"
              value={presetId}
              onChange={setPresetId}
              options={presets.map((preset) => ({ label: preset.name, value: preset.id }))}
            />
            {currentPreset ? <Tag className="soft-tag">{currentPreset.model}</Tag> : null}
            {currentPreset ? (
              <Tag className={showThink ? 'think-tag think-tag-on' : 'think-tag'}>
                <ThunderboltOutlined />
                {showThink ? '展示 Think' : '隐藏 Think'}
              </Tag>
            ) : null}
          </div>
        </div>

        <div className="chat-thread-shell">
          <div className="chat-thread" ref={chatScrollRef}>
            <div className="chat-thread-inner">
              {(displayConversation?.messages ?? []).length > 0 ? (
                (displayConversation?.messages ?? []).map((item, index, arr) => {
                  const isPlaceholderAssistant =
                    item.role === 'assistant' &&
                    item.content.length === 0 &&
                    index === arr.length - 1 &&
                    isAssistantTyping;
                  const parsedAssistantContent =
                    item.role === 'assistant' ? extractThinkParts(item.content) : null;
                  const visibleAnswer =
                    item.role === 'assistant'
                      ? (parsedAssistantContent?.answer || stripThinkTags(item.content) || item.content)
                      : item.content;

                  return (
                    <div
                      key={item.id}
                      className={`chat-row ${item.role === 'user' ? 'user' : 'assistant'}`}
                    >
                      {item.role !== 'user' ? (
                        <div className="assistant-avatar">AI</div>
                      ) : null}
                      <div
                        className={`chat-bubble ${
                          item.role === 'user' ? 'user-bubble' : 'assistant-bubble'
                        }`}
                      >
                        {isPlaceholderAssistant ? (
                          hasThinkTags(activeConversation?.messages?.[activeConversation.messages.length - 1]?.content ?? '') ||
                          showThink ? (
                            <div className="thinking-card">
                              <div className="thinking-orbit" />
                              <div>
                                <Typography.Text strong className="thinking-title">
                                  AI 正在思考
                                </Typography.Text>
                              </div>
                            </div>
                          ) : (
                            <div className="typing-dots">
                              <span />
                              <span />
                              <span />
                            </div>
                          )
                        ) : (
                          item.role === 'assistant' ? (
                            <div className="assistant-message-stack">
                              {showThink && parsedAssistantContent?.hasThink && parsedAssistantContent.think ? (
                                <details className="think-panel">
                                  <summary className="think-panel-summary">
                                    <span className="think-panel-title">
                                      <ThunderboltOutlined />
                                      Think
                                    </span>
                                    <DownOutlined className="think-panel-arrow" />
                                  </summary>
                                  <Typography.Paragraph className="think-panel-content">
                                    {parsedAssistantContent.think}
                                  </Typography.Paragraph>
                                </details>
                              ) : null}
                              <div className="answer-panel">
                                <div className="answer-panel-label">正式回答</div>
                                <Typography.Paragraph className="message-content answer-panel-content">
                                  {visibleAnswer}
                                </Typography.Paragraph>
                              </div>
                            </div>
                          ) : (
                            <Typography.Paragraph className="message-content">
                              {item.content}
                            </Typography.Paragraph>
                          )
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="chat-empty-screen">
                  <Typography.Title level={2}>今天想让 AI 帮你处理什么？</Typography.Title>
                  <Typography.Paragraph className="page-description">
                    选择一个 Preset，输入你的需求，系统会自动带上 Prompt 分层、知识文档和历史消息。
                  </Typography.Paragraph>
                  <div className="starter-grid">
                    <div className="starter-card">帮我润色一段对外公告</div>
                    <div className="starter-card">根据知识文档总结重点</div>
                    <div className="starter-card">把一个需求拆成开发任务</div>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="composer-dock">
            <div className="composer-meta">
              <Tag className="soft-tag">{currentPreset?.name ?? '未选择 Preset'}</Tag>
              <Tag className={showThink ? 'think-tag think-tag-on' : 'think-tag'}>
                {user.role === 'admin' ? '管理员模式' : '用户模式'} ·
                {showThink ? ' 展示 Think' : ' 仅看正式回答'}
              </Tag>
              <Typography.Text className="muted">
                `Enter` 发送，`Shift + Enter` 换行
              </Typography.Text>
            </div>
            <div className="composer-surface">
              <Input.TextArea
                autoSize={{ minRows: 3, maxRows: 8 }}
                placeholder="给 AI 发送消息..."
                value={content}
                onChange={(event) => setContent(event.target.value)}
                onPressEnter={(event) => {
                  if (event.shiftKey) {
                    return;
                  }

                  event.preventDefault();
                  if (!loading) {
                    void sendMessage();
                  }
                }}
              />
              <Button
                type="primary"
                shape="circle"
                size="large"
                icon={<ArrowUpOutlined />}
                loading={loading}
                onClick={() => void sendMessage()}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
