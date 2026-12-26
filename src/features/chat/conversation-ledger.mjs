const CHAT_CATEGORIES = new Set(['operations', 'tenants', 'services', 'system']);

export function getConversationCategory(chat = {}) {
  if (CHAT_CATEGORIES.has(chat.category)) return chat.category;
  if (chat.id === 'system-notifications' || chat.id === 'system') return 'system';
  if (chat.isGroup || chat.id === 'developer-support' || chat.id === 'trash-collector') return 'operations';
  if (/^(?:loan-|ojol-|service-)/.test(String(chat.id || ''))) return 'services';
  return 'tenants';
}

const SHORT_MONTH_MAP = {
  jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, jun: 6,
  jul: 7, agu: 8, sep: 9, okt: 10, nov: 11, des: 12
};

export function parseGameTimestamp(value) {
  if (Number.isFinite(Number(value))) return Number(value);
  const text = String(value || '').trim();
  const legacyMatch = text.match(/^H(\d+)\s+(\d{1,2}):(\d{2})$/);
  if (legacyMatch) {
    const day = Math.max(1, Number(legacyMatch[1]));
    const hour = Number(legacyMatch[2]);
    const minute = Number(legacyMatch[3]);
    if (hour > 23 || minute > 59) return null;
    return (day - 1) * 1440 + hour * 60 + minute;
  }
  const dateMatch = text.match(/^(?:[A-Za-z]{3},\s*)?(\d{1,2})\s+([A-Za-z]{3})\s+(\d{2})(?:\s+(\d{1,2}):(\d{2}))?$/);
  if (dateMatch) {
    const dayOfMonth = Math.max(1, Number(dateMatch[1]));
    const monthInYear = SHORT_MONTH_MAP[dateMatch[2].toLowerCase()];
    const yearShort = Number(dateMatch[3]);
    const hour = dateMatch[4] !== undefined ? Number(dateMatch[4]) : 0;
    const minute = dateMatch[5] !== undefined ? Number(dateMatch[5]) : 0;
    if (!monthInYear || hour > 23 || minute > 59 || yearShort < 26) return null;
    const totalMonths = (yearShort - 26) * 12 + (monthInYear - 1);
    const day = totalMonths * 30 + dayOfMonth;
    return (day - 1) * 1440 + hour * 60 + minute;
  }
  return null;
}

function legacyMessageId(chatId, message, index) {
  const source = `${chatId}|${index}|${message.from || ''}|${message.sender || ''}|${message.time || ''}|${message.text || ''}`;
  let hash = 2166136261;
  for (let i = 0; i < source.length; i += 1) hash = Math.imul(hash ^ source.charCodeAt(i), 16777619);
  return `legacy-${String(chatId)}-${index}-${(hash >>> 0).toString(36)}`;
}

export function normalizeConversation(chat, { idFactory = () => `legacy-message-${Math.random().toString(36).slice(2)}` } = {}) {
  if (!chat || typeof chat !== 'object' || typeof chat.id !== 'string') return null;
  const normalized = {
    ...chat,
    category: getConversationCategory(chat),
    contactId: String(chat.contactId || chat.id),
    unread: Math.max(0, Number(chat.unread) || 0),
    messages: Array.isArray(chat.messages) ? chat.messages.map((message, index) => {
      const legacy = message && typeof message === 'object' ? message : {};
      const gameMinutes = parseGameTimestamp(legacy.gameMinutes ?? legacy.timestamp ?? legacy.time);
      const id = String(legacy.id || idFactory(legacy, index));
      const eventId = String(legacy.eventId || legacy.sourceEventId || `legacy:${id}`);
      return {
        ...legacy,
        id,
        conversationId: String(legacy.conversationId || chat.id),
        senderId: String(legacy.senderId || (legacy.from === 'me' ? 'player' : legacy.from === 'system' ? 'system' : chat.contactId || chat.id)),
        recipientId: String(legacy.recipientId || (legacy.from === 'me' ? chat.id : 'player')),
        eventId,
        sourceEventId: String(legacy.sourceEventId || eventId),
        messageType: String(legacy.messageType || legacy.type || (legacy.from === 'system' ? 'system' : legacy.from === 'me' ? 'outgoing' : chat.isGroup ? 'group' : 'conversation')),
        gameMinutes,
        timestamp: gameMinutes,
        sequence: Math.max(0, Number(legacy.sequence) || 0),
        status: String(legacy.status || (legacy.from === 'me' ? 'sent' : 'delivered'))
      };
    }) : []
  };
  return normalized;
}

export function appendConversationMessage(chat, message) {
  if (!chat || !message || typeof message !== 'object') return false;
  if (!Array.isArray(chat.messages)) chat.messages = [];
  const eventId = String(message.eventId || message.sourceEventId || '');
  if (eventId && chat.messages.some((entry) => entry.eventId === eventId || entry.sourceEventId === eventId)) return false;
  chat.messages.push({
    ...message,
    eventId: eventId || String(message.id),
    sourceEventId: String(message.sourceEventId || eventId || message.id),
    conversationId: String(message.conversationId || chat.id),
    senderId: String(message.senderId || 'unknown'),
    recipientId: String(message.recipientId || 'player'),
    messageType: String(message.messageType || 'conversation'),
    status: String(message.status || 'delivered')
  });
  return true;
}

export function normalizeConversationHistory(chats = []) {
  const byId = new Map();
  for (const raw of Array.isArray(chats) ? chats : []) {
    const chat = normalizeConversation(raw, { idFactory: (message, index) => legacyMessageId(raw.id, message, index) });
    if (!chat) continue;
    const existing = byId.get(chat.id);
    if (!existing) {
      byId.set(chat.id, chat);
      continue;
    }
    const known = new Set(existing.messages.flatMap((message) => [message.id, message.eventId, message.sourceEventId]));
    const previousLatest = Number(existing.messages.at(-1)?.gameMinutes) || -1;
    const incomingLatest = Number(chat.messages.at(-1)?.gameMinutes) || -1;
    for (const message of chat.messages) {
      if (known.has(message.id) || known.has(message.eventId) || known.has(message.sourceEventId)) continue;
      existing.messages.push(message);
      known.add(message.id);
      known.add(message.eventId);
      known.add(message.sourceEventId);
    }
    existing.unread = Math.max(existing.unread, chat.unread);
    if (chat.name && (!existing.name || incomingLatest > previousLatest)) {
      existing.name = chat.name;
      existing.avatar = chat.avatar || existing.avatar;
    }
  }
  const conversations = [...byId.values()].filter((chat) => chat.id !== 'system-notifications');
  let nextSequence = conversations.reduce((max, chat) => chat.messages.reduce(
    (messageMax, message) => Math.max(messageMax, Number(message.sequence) || 0), max
  ), 0);
  for (const chat of conversations) {
    chat.messages = chat.messages.filter((message) => message.from !== 'system');
    for (const message of chat.messages) {
      if (!message.sequence) message.sequence = ++nextSequence;
    }
  }
  return conversations;
}

export function sortConversationsByLatest(chats = []) {
  return [...(Array.isArray(chats) ? chats : [])].map((chat, index) => ({ chat, index })).sort((a, b) => {
    const lastA = a.chat.messages?.at(-1);
    const lastB = b.chat.messages?.at(-1);
    const timeA = Number(lastA?.gameMinutes ?? lastA?.timestamp) || parseGameTimestamp(lastA?.time) || -1;
    const timeB = Number(lastB?.gameMinutes ?? lastB?.timestamp) || parseGameTimestamp(lastB?.time) || -1;
    const sequenceA = Number(lastA?.sequence) || 0;
    const sequenceB = Number(lastB?.sequence) || 0;
    return timeB - timeA || sequenceB - sequenceA || a.index - b.index;
  }).map(({ chat }) => chat);
}

export function markConversationRead(chat, gameMinutes = null) {
  if (!chat) return false;
  let changed = chat.unread > 0;
  chat.unread = 0;
  if (chat.id === 'developer-support' && !chat.developerMessageRead) {
    chat.developerMessageRead = true;
    changed = true;
  }
  for (const message of chat.messages || []) {
    if ((message.from === 'them' || message.from === 'system') && message.status !== 'read') {
      message.status = 'read';
      message.readAtGameMinutes = Number.isFinite(Number(gameMinutes)) ? Number(gameMinutes) : null;
      changed = true;
    }
  }
  return changed;
}

export function markAllConversationsRead(chats = [], gameMinutes = null) {
  let updatedCount = 0;
  for (const chat of Array.isArray(chats) ? chats : []) {
    if (markConversationRead(chat, gameMinutes)) updatedCount += 1;
  }
  return updatedCount;
}
