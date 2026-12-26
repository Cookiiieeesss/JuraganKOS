export function createSerialOperationQueue() {
  let pending = Promise.resolve();
  return (operation) => {
    const result = pending.then(operation);
    pending = result.catch(() => undefined);
    return result;
  };
}

export function computeSaveProgressScore(save) {
  if (!save || typeof save !== 'object') return 0;
  const day = Math.max(1, Math.floor(Number(save.time?.day) || 1));
  const rooms = Array.isArray(save.rooms) ? save.rooms : [];
  const totalRooms = rooms.length;
  const occupiedRooms = rooms.filter((room) => room?.tenant).length;
  const totalUpgrades = rooms.reduce((sum, room) => {
    if (!room?.upgrades || typeof room.upgrades !== 'object') return sum;
    return sum + Object.values(room.upgrades).reduce((inner, val) => inner + Math.max(0, Number(val) || 0), 0);
  }, 0);
  const boughtPlots = Array.isArray(save.kavlingPlots)
    ? save.kavlingPlots.filter((plot) => plot && plot.status && plot.status !== 'owned_npc').length
    : 0;
  const securityLevel = Math.max(0, Math.floor(Number(save.security?.securityLevel) || 0));
  const transactionsCount = Array.isArray(save.economy?.transactions) ? save.economy.transactions.length : 0;
  const xp = Math.max(0, Number(save.progression?.xp) || 0);
  const builtBlocksRooms = Array.isArray(save.blocks)
    ? save.blocks.reduce((sum, block) => sum + Math.max(0, Math.floor(Number(block?.roomCount) || 0)), 0)
    : 0;
  const effectiveRooms = Math.max(totalRooms, builtBlocksRooms);
  return (
    Math.max(0, day - 1) * 20
    + Math.max(0, effectiveRooms - 4) * 40
    + occupiedRooms * 25
    + totalUpgrades * 12
    + boughtPlots * 80
    + securityLevel * 30
    + Math.min(transactionsCount, 40) * 2
    + Math.floor(xp / 25)
  );
}

export function isSuspiciousProgressReset(incomingSave, existingSave) {
  if (!incomingSave || !existingSave || typeof incomingSave !== 'object' || typeof existingSave !== 'object') {
    return false;
  }
  const existingRunId = typeof existingSave.time?.gameRunId === 'string' ? existingSave.time.gameRunId : '';
  const incomingRunId = typeof incomingSave.time?.gameRunId === 'string' ? incomingSave.time.gameRunId : '';
  const existingScore = computeSaveProgressScore(existingSave);
  const incomingScore = computeSaveProgressScore(incomingSave);
  if (existingScore < 20) return false;
  const existingDay = Math.max(1, Math.floor(Number(existingSave.time?.day) || 1));
  const incomingDay = Math.max(1, Math.floor(Number(incomingSave.time?.day) || 1));
  const existingRooms = Array.isArray(existingSave.rooms) ? existingSave.rooms : [];
  const incomingRooms = Array.isArray(incomingSave.rooms) ? incomingSave.rooms : [];
  const incomingOccupied = incomingRooms.filter((room) => room?.tenant).length;
  const incomingPlots = Array.isArray(incomingSave.kavlingPlots)
    ? incomingSave.kavlingPlots.filter((plot) => plot && plot.status && plot.status !== 'owned_npc').length
    : 0;
  const incomingTx = Array.isArray(incomingSave.economy?.transactions) ? incomingSave.economy.transactions.length : 0;
  const incomingSecurity = Math.max(0, Math.floor(Number(incomingSave.security?.securityLevel) || 0));
  const looksFresh = incomingDay <= 1
    && incomingRooms.length <= 4
    && incomingOccupied === 0
    && incomingPlots === 0
    && incomingSecurity === 0
    && incomingTx <= 2;
  if (looksFresh && existingScore >= 20) return true;
  if (existingRunId && incomingRunId && existingRunId === incomingRunId) {
    if (incomingDay + 2 < existingDay) return true;
    if (existingRooms.length >= 6 && incomingRooms.length <= 4) return true;
  }
  if (existingScore >= 100 && incomingScore < existingScore * 0.25) return true;
  return false;
}

export function shouldPreferIncomingSave(incomingSave, existingSave) {
  if (!incomingSave || typeof incomingSave !== 'object') return false;
  if (!existingSave || typeof existingSave !== 'object') return true;
  if (isSuspiciousProgressReset(incomingSave, existingSave)) return false;
  const incomingMs = Date.parse(incomingSave.savedAt || '') || 0;
  const existingMs = Date.parse(existingSave.savedAt || '') || 0;
  if (incomingMs > existingMs) return true;
  if (incomingMs === existingMs && computeSaveProgressScore(incomingSave) > computeSaveProgressScore(existingSave)) {
    return true;
  }
  return false;
}

export function compactSaveForStorage(save, { dropRecoveryBackup = false, maxChatsMessages = 40 } = {}) {
  if (!save || typeof save !== 'object') return null;
  const cloned = JSON.parse(JSON.stringify(save));
  if (dropRecoveryBackup) delete cloned.recoveryBackup;
  if (Array.isArray(cloned.chats)) {
    cloned.chats = cloned.chats.map((chat) => {
      if (!chat || typeof chat !== 'object') return chat;
      const nextChat = { ...chat };
      if (typeof nextChat.avatar === 'string' && nextChat.avatar.length > 200) {
        nextChat.avatar = '';
      }
      if (Array.isArray(nextChat.messages) && nextChat.messages.length > maxChatsMessages) {
        nextChat.messages = nextChat.messages.slice(-maxChatsMessages);
      }
      return nextChat;
    });
  }
  if (cloned.economy && Array.isArray(cloned.economy.transactions) && cloned.economy.transactions.length > 25) {
    cloned.economy.transactions = cloned.economy.transactions.slice(0, 25);
  }
  return cloned;
}
