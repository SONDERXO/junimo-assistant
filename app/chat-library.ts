import type { ChatMessage } from './chat-message';

export type Chat = {
  id: string;
  messages: ChatMessage[];
  updatedAt: number;
  title?: string;
  pinned?: boolean;
  group?: string;
  error?: string;
};

export function chatTitle(chat: Chat) {
  return chat.title ?? chat.messages[0].content;
}

export const chatStorageKey = 'junimo-assistant.chats.v1';

export function readChats(): Chat[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(chatStorageKey) ?? '[]');
    if (!Array.isArray(saved)) return [];

    return saved.filter((chat): chat is Chat =>
      chat && typeof chat.id === 'string' && Number.isFinite(chat.updatedAt) &&
      (chat.title === undefined || typeof chat.title === 'string') &&
      (chat.group === undefined || typeof chat.group === 'string') &&
      (chat.pinned === undefined || typeof chat.pinned === 'boolean') &&
      Array.isArray(chat.messages) && chat.messages.length > 0 &&
      chat.messages[0]?.role === 'user' &&
      chat.messages.every((message: unknown) =>
        typeof message === 'object' && message !== null && 'role' in message &&
        (message.role === 'user' || message.role === 'assistant') &&
        'content' in message && typeof message.content === 'string',
      ),
    );
  } catch {
    return [];
  }
}
