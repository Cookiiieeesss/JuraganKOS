import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  appendConversationMessage,
  getConversationCategory,
  markAllConversationsRead,
  markConversationRead,
  normalizeConversationHistory,
  parseGameTimestamp,
  sortConversationsByLatest
} from '../src/features/chat/conversation-ledger.mjs';

const makeChat = (id, category = 'tenants') => ({
  id,
  contactId: id,
  category,
  name: id,
  isGroup: false,
  unread: 0,
  messages: []
});
const send = (chat, eventId, content, gameMinutes = 60, fields = {}) => appendConversationMessage(chat, {
  id: `message:${eventId}`,
  conversationId: chat.id,
  senderId: fields.senderId || chat.contactId,
  recipientId: fields.recipientId || 'player',
  eventId,
  sourceEventId: eventId,
  messageType: fields.messageType || 'conversation',
  gameMinutes,
  timestamp: gameMinutes,
  from: fields.from || 'them',
  sender: fields.sender || chat.name,
  text: content,
  status: 'delivered'
});

test('tanpa pesanan Ojol tidak membuat percakapan kurir', () => {
  assert.deepEqual(normalizeConversationHistory([makeChat('group', 'operations')]).filter((chat) => chat.id.startsWith('ojol-')), []);
});

test('pesanan baru tersimpan pada percakapan penyewa yang benar', () => {
  const tenant = makeChat('tenant-01');
  assert.equal(send(tenant, 'order-1:created', 'Saya pesan nasi goreng.'), true);
  assert.equal(tenant.messages[0].conversationId, 'tenant-01');
  assert.equal(tenant.messages[0].sourceEventId, 'order-1:created');
});

test('penugasan driver masuk ke kontak driver yang konsisten', () => {
  const courier = makeChat('ojol-order-1', 'services');
  send(courier, 'order-1:assigned', 'Dani ditugaskan mengantar pesanan.', 61, { sender: 'Dani', senderId: 'driver-dani' });
  assert.equal(courier.contactId, 'ojol-order-1');
  assert.equal(courier.messages[0].senderId, 'driver-dani');
  assert.equal(getConversationCategory(courier), 'services');
});

test('kedatangan di gate dapat dicatat satu kali dengan source event', () => {
  const courier = makeChat('ojol-order-2', 'services');
  assert.equal(send(courier, 'order-2:at-gate', 'Saya sampai di depan gerbang.'), true);
  assert.equal(send(courier, 'order-2:at-gate', 'Saya sampai di depan gerbang.'), false);
  assert.equal(courier.messages.length, 1);
});

test('sebelum event tiba, pesan kedatangan tidak tersimpan', () => {
  const courier = makeChat('ojol-order-3', 'services');
  send(courier, 'order-3:assigned', 'Saya berangkat ke Pos Security.');
  assert.equal(courier.messages.some((message) => message.eventId === 'order-3:at-gate'), false);
});

test('pengantaran selesai disimpan sebagai satu event', () => {
  const tenant = makeChat('tenant-02');
  assert.equal(send(tenant, 'order-4:completed', 'Pesanan sudah saya ambil.'), true);
  assert.equal(send(tenant, 'order-4:completed', 'Pesanan sudah saya ambil.'), false);
});

test('pembatalan tercatat tanpa menyamar sebagai pesanan selesai', () => {
  const courier = makeChat('ojol-order-5', 'services');
  send(courier, 'order-5:cancelled', 'Pengantaran dibatalkan.');
  assert.equal(courier.messages[0].eventId, 'order-5:cancelled');
  assert.notEqual(courier.messages[0].eventId, 'order-5:completed');
});

test('dua pesanan terpisah tidak bercampur kontak atau riwayatnya', () => {
  const first = makeChat('ojol-order-a', 'services');
  const second = makeChat('ojol-order-b', 'services');
  send(first, 'order-a:assigned', 'Dani mengantar nasi goreng.');
  send(second, 'order-b:assigned', 'Fajar mengantar bakso.');
  const history = normalizeConversationHistory([first, second]);
  assert.equal(history.length, 2);
  assert.deepEqual(history.map((chat) => chat.messages[0].text), ['Dani mengantar nasi goreng.', 'Fajar mengantar bakso.']);
});

test('daftar chat mengurutkan pesan terbaru dan memakai urutan event pada menit yang sama', () => {
  const first = makeChat('tenant-order-first');
  const second = makeChat('tenant-order-second');
  send(first, 'first:message', 'Pesan pertama.', 100);
  send(second, 'second:message', 'Pesan terbaru.', 100);
  second.messages[0].sequence = 2;
  first.messages[0].sequence = 1;
  assert.equal(sortConversationsByLatest([first, second])[0].id, 'tenant-order-second');
});

test('event sama tidak menggandakan pesan atau unread', () => {
  const chat = makeChat('tenant-03');
  if (send(chat, 'rent:day-10:reminder', 'Tagihan jatuh tempo.')) chat.unread += 1;
  if (send(chat, 'rent:day-10:reminder', 'Tagihan jatuh tempo.')) chat.unread += 1;
  assert.equal(chat.messages.length, 1);
  assert.equal(chat.unread, 1);
});

test('normalisasi setelah reload menjaga idempotency dan riwayat', () => {
  const before = makeChat('tenant-04');
  send(before, 'event:rent-paid-1', 'Pembayaran diterima.', 111);
  const reloaded = normalizeConversationHistory([structuredClone(before)])[0];
  assert.equal(send(reloaded, 'event:rent-paid-1', 'Pembayaran diterima.', 111), false);
  assert.equal(reloaded.messages.length, 1);
});

test('pesan keluhan penyewa tetap berada pada id kontak penyewa', () => {
  const tenant = makeChat('tenant-a02');
  send(tenant, 'tenant-a02:trash-reminder', 'Maaf, belum ada trash center.', 120, { sender: 'Rina' });
  assert.equal(tenant.messages[0].conversationId, 'tenant-a02');
  assert.equal(tenant.messages[0].sender, 'Rina');
});

test('membuka kontak menandai pesan masuk sudah dibaca tanpa mengubah timestamp game', () => {
  const tenant = makeChat('tenant-06');
  send(tenant, 'tenant-06:reply', 'Baik, saya mengerti.', 198, { from: 'them' });
  assert.equal(markConversationRead(tenant, 199), true);
  assert.equal(markConversationRead(tenant, 199), false);
  assert.equal(tenant.unread, 0);
  assert.equal(tenant.messages[0].status, 'read');
  assert.equal(tenant.messages[0].readAtGameMinutes, 199);
  assert.equal(tenant.messages[0].gameMinutes, 198);
});

test('chat pinjaman selalu berada dalam kategori layanan dan timestamp game', () => {
  const bank = makeChat('loan-bank-chat');
  bank.category = undefined;
  send(bank, 'loan-1:payment:30', 'Angsuran diterima.', 43, { messageType: 'service' });
  assert.equal(getConversationCategory(bank), 'services');
  assert.equal(bank.messages[0].gameMinutes, 43);
  assert.equal(bank.messages[0].timestamp, 43);
});

test('tanpa event baru, sistem ledger tidak membuat pesan acak', () => {
  const chats = [makeChat('group', 'operations')];
  assert.deepEqual(normalizeConversationHistory(chats)[0].messages, []);
});

test('riwayat lama tidak dipotong saat normalisasi atau penyusunan urutan', () => {
  const chat = makeChat('tenant-05');
  for (let i = 0; i < 75; i += 1) send(chat, `event-${i}`, `Pesan ${i}`, i + 1);
  assert.equal(normalizeConversationHistory([chat])[0].messages.length, 75);
  assert.equal(sortConversationsByLatest([chat])[0].messages.length, 75);
});

test('pesan sistem dan kontak Notifikasi Game dihapus saat normalisasi', () => {
  const oldGroup = {
    ...makeChat('group', 'operations'),
    isGroup: true,
    messages: [
      { from: 'system', sender: 'Sistem', text: 'Blok selesai dibangun.', time: 'H2 09:15' },
      { from: 'them', sender: 'Rina', text: 'Halo semua.', time: 'H2 09:20' }
    ]
  };
  const oldSystem = {
    ...makeChat('system-notifications', 'system'),
    name: 'Notifikasi Game',
    messages: [{ from: 'system', sender: 'Sistem', text: 'Selamat datang.', time: 'H1 07:00' }]
  };
  const normalized = normalizeConversationHistory([oldGroup, oldSystem]);
  assert.equal(normalized.find((chat) => chat.id === 'system-notifications'), undefined);
  assert.equal(normalized.find((chat) => chat.id === 'group').messages.length, 1);
  assert.equal(normalized.find((chat) => chat.id === 'group').messages[0].text, 'Halo semua.');
});

test('timer update suasana acak sudah tidak ada di runtime', async () => {
  const [actors, runtime] = await Promise.all([
    readFile(new URL('../src/game/sections/actors/people-and-traffic.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/game/sections/runtime/animation-loop.js', import.meta.url), 'utf8')
  ]);
  assert.equal(actors.includes('function createDailyGroupUpdate'), false);
  assert.equal(runtime.includes('createDailyGroupUpdate'), false);
});

test('markAllConversationsRead menandai seluruh chat termasuk pesan developer sudah dibaca', () => {
  const tenant = makeChat('tenant-07');
  send(tenant, 'tenant-07:msg', 'Pak, AC kurang dingin.', 200, { from: 'them' });
  tenant.unread = 2;
  const dev = makeChat('developer-support', 'services');
  send(dev, 'dev:msg', 'Update siap diuji.', 205, { from: 'them' });
  dev.unread = 1;
  dev.developerMessageRead = false;
  const clean = makeChat('tenant-08');
  send(clean, 'tenant-08:me', 'Sudah dibayar.', 206, { from: 'me' });

  assert.equal(markAllConversationsRead([tenant, dev, clean], 210), 2);
  assert.equal(tenant.unread, 0);
  assert.equal(tenant.messages[0].status, 'read');
  assert.equal(tenant.messages[0].readAtGameMinutes, 210);
  assert.equal(dev.unread, 0);
  assert.equal(dev.developerMessageRead, true);
  assert.equal(markAllConversationsRead([tenant, dev, clean], 211), 0);
});

test('Wassap menyorot chat prioritas butuh tindakan dengan tab filter dan tombol mark as read', async () => {
  const hud = await readFile(new URL('../src/game/sections/ui/hud-and-phone.js', import.meta.url), 'utf8');
  assert.equal(hud.includes('const getChatActionPriority = (chat) =>'), true);
  assert.equal(hud.includes('Prioritas (${priorityCount})'), true);
  assert.equal(hud.includes('id="wa-mark-all-read"'), true);
  assert.equal(hud.includes('data-wa-mark-read='), true);
  assert.equal(hud.includes('markAllConversationsRead(state.chats, state.gameMinutes)'), true);
  assert.equal(hud.includes('Butuh tindakan:'), true);
});

test('timestamp chat Wassap memakai format tanggal kalender game tanpa HXXX', async () => {
  assert.equal(parseGameTimestamp('Sen, 01 Jan 26 07:00'), 420);
  assert.equal(parseGameTimestamp('Rab, 01 Feb 26 09:15'), 30 * 1440 + 9 * 60 + 15);
  assert.equal(parseGameTimestamp('H2 09:15'), 1995);
  const [core, hud, people] = await Promise.all([
    readFile(new URL('../src/game/sections/core/01-errors-and-layout.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/game/sections/ui/hud-and-phone.js', import.meta.url), 'utf8'),
    readFile(new URL('../src/game/sections/actors/people-and-traffic.js', import.meta.url), 'utf8')
  ]);
  assert.equal(core.includes('const fmtChatStamp = (mins = state.gameMinutes) =>'), true);
  assert.equal(core.includes('const formatChatMessageTime = (message) =>'), true);
  assert.equal(hud.includes('escapeHtml(formatChatMessageTime(message))'), true);
  assert.equal(hud.includes('fmtShortDate(state.month, state.dayOfMonth)} • ${clockStr}'), true);
  assert.equal(people.includes('time: fmtChatStamp(gameMinutes)'), true);
});
