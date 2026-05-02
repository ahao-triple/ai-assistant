import {
  ArrowUpOutlined,
  EditOutlined,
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
  return {
    id: `temp-${role}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    role,
    content,
    createdAt: new Date().toISOString(),
  };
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
    const [presetRes, conversationRes] = await Promise.all([
      apiClient.get('/presets/mine'),
      apiClient.get('/chat/conversations'),
    ]);
    setPresets(presetRes.data);
    setConversations(conversationRes.data);
    setPresetId((currentPresetId: string | undefined) => currentPresetId ?? presetRes.data[0]?.id);
  }

  function stopStreaming() {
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

    if (!options?.animateLastAssistant) {
      setDisplayConversation(conversation);
      setIsAssistantTyping(false);
      return;
    }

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
    const skeletonMessages = conversation.messages.map((item, index) =>
      index === lastAssistantIndex ? { ...item, content: '' } : item,
    );

    setDisplayConversation({ ...conversation, messages: skeletonMessages });
    setIsAssistantTyping(true);

    let cursor = 0;
    const fullText = targetMessage.content;
    const step = Math.max(1, Math.ceil(fullText.length / 90));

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
    const response = await apiClient.get(`/chat/conversations/${id}`);
    renderConversation(response.data);
  }

  function resetConversation() {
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
    chatScrollRef.current?.scrollTo({
      top: chatScrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [displayConversation, isAssistantTyping]);

  const currentPreset = presets.find((preset) => preset.id === presetId);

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
                          <div className="typing-dots">
                            <span />
                            <span />
                            <span />
                          </div>
                        ) : (
                          <Typography.Paragraph className="message-content">
                            {item.content}
                          </Typography.Paragraph>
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
              <Typography.Text className="muted">
                `Enter` 换行，发送请点右侧按钮
              </Typography.Text>
            </div>
            <div className="composer-surface">
              <Input.TextArea
                autoSize={{ minRows: 3, maxRows: 8 }}
                placeholder="给 AI 发送消息..."
                value={content}
                onChange={(event) => setContent(event.target.value)}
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
