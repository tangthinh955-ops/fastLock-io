import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ChatMode, MessageSource, Role } from '@prisma/client';
import { validateSync } from 'class-validator';
import { PrismaService } from '../../core/prisma/prisma.service';
import { AiService } from '../ai/ai.service';
import {
  DirectMessageService,
  isHumanHandoffRequest,
} from './direct-message.service';
import { DirectMessageController } from './direct-message.controller';
import { UpdateConversationModeDto } from './dto/update-conversation-mode.dto';
import { DirectMessageEvents } from './direct-message.events';
import { TelegramNotifierService } from './telegram-notifier.service';

describe('DirectMessageService AI history', () => {
  const prisma = {
    user: { findFirst: jest.fn(), findMany: jest.fn() },
    order: { findUnique: jest.fn() },
    directMessage: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
    },
    conversation: {
      findUnique: jest.fn(),
      upsert: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
    },
    $transaction: jest.fn(),
  };
  const ai = { generateReply: jest.fn() };
  const events = {
    publishMessage: jest.fn(),
    publishConversationMode: jest.fn(),
  };
  const telegramNotifier = {
    notifyHumanHandoff: jest.fn().mockResolvedValue(true),
  };
  let service: DirectMessageService;

  beforeEach(() => {
    jest.resetAllMocks();
    telegramNotifier.notifyHumanHandoff.mockResolvedValue(true);
    prisma.user.findFirst.mockResolvedValue({ id: 'shop-a', name: 'Shop A' });
    prisma.directMessage.findMany.mockResolvedValue([]);
    prisma.directMessage.findFirst.mockResolvedValue({
      id: 'existing-message',
    });
    prisma.directMessage.create.mockImplementation(({ data }) =>
      Promise.resolve(data),
    );
    prisma.conversation.upsert.mockResolvedValue({
      id: 'conversation-a',
      mode: ChatMode.AI,
      version: 1,
    });
    prisma.conversation.updateMany.mockResolvedValue({ count: 1 });
    prisma.conversation.findUnique.mockResolvedValue({
      mode: ChatMode.HUMAN,
      version: 2,
    });
    prisma.$transaction.mockImplementation(
      async (callback: (tx: typeof prisma) => Promise<unknown>) =>
        callback(prisma),
    );
    ai.generateReply.mockResolvedValue('Shop gợi ý size M.');
    service = new DirectMessageService(
      prisma as unknown as PrismaService,
      ai as unknown as AiService,
      events as unknown as DirectMessageEvents,
      telegramNotifier as unknown as TelegramNotifierService,
    );
  });

  it.each([
    ['buyer-a', 'shop-a'],
    ['buyer-a', 'shop-b'],
    ['buyer-b', 'shop-a'],
  ])(
    'scopes history to %s and %s, excluding QR messages',
    async (buyerId, sellerId) => {
      await service.sendChatMessage(buyerId, sellerId, 'Vậy size nào?');

      // Kiểm tra toàn bộ điều kiện để tránh lấy nhầm hội thoại hoặc tin VietQR.
      expect(prisma.directMessage.findMany).toHaveBeenCalledWith({
        where: {
          OR: [
            { senderId: buyerId, receiverId: sellerId },
            { senderId: sellerId, receiverId: buyerId },
          ],
          qrUrl: null,
          source: { not: MessageSource.SYSTEM },
        },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        take: 10,
        select: { senderId: true, content: true },
      });
      expect(ai.generateReply).toHaveBeenCalledWith(
        sellerId,
        'Vậy size nào?',
        [],
      );
      expect(prisma.conversation.upsert).toHaveBeenCalledWith({
        where: { buyerId_sellerId: { buyerId, sellerId } },
        create: { buyerId, sellerId },
        update: { buyerId },
      });
    },
  );

  it('reads history before saving, restores chronological roles and saves both new messages', async () => {
    prisma.directMessage.findMany.mockResolvedValue([
      { senderId: 'shop-a', content: 'Shop có bảng size SP01.' },
      { senderId: 'buyer-a', content: 'SP01, mình nặng 65kg.' },
    ]);
    const result = await service.sendChatMessage(
      'buyer-a',
      'shop-a',
      'Vậy size nào?',
    );

    expect(
      prisma.directMessage.findMany.mock.invocationCallOrder[0],
    ).toBeLessThan(prisma.directMessage.create.mock.invocationCallOrder[0]);
    expect(ai.generateReply).toHaveBeenCalledWith('shop-a', 'Vậy size nào?', [
      { role: 'user', content: 'SP01, mình nặng 65kg.' },
      { role: 'assistant', content: 'Shop có bảng size SP01.' },
    ]);
    expect(prisma.directMessage.create).toHaveBeenCalledTimes(2);
    expect(result).toEqual({
      buyerMessage: {
        senderId: 'buyer-a',
        receiverId: 'shop-a',
        content: 'Vậy size nào?',
        source: MessageSource.BUYER,
      },
      aiMessage: {
        senderId: 'shop-a',
        receiverId: 'buyer-a',
        content: 'Shop gợi ý size M.',
        source: MessageSource.AI,
        isRead: true,
      },
    });
  });

  it('rejects a missing seller before reading history or storing messages', async () => {
    prisma.user.findFirst.mockResolvedValueOnce(null);
    await expect(
      service.sendChatMessage('buyer-a', 'missing-shop', 'Câu mới'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.directMessage.findMany).not.toHaveBeenCalled();
    expect(prisma.directMessage.create).not.toHaveBeenCalled();
    expect(ai.generateReply).not.toHaveBeenCalled();
    expect(prisma.conversation.upsert).not.toHaveBeenCalled();
  });

  it('keeps Buyer messages but skips Groq and history in HUMAN mode', async () => {
    prisma.conversation.upsert.mockResolvedValueOnce({
      id: 'conversation-a',
      mode: ChatMode.HUMAN,
      version: 2,
    });

    const result = await service.sendChatMessage(
      'buyer-a',
      'shop-a',
      'Cảm ơn Shop',
    );

    expect(result.aiMessage).toBeNull();
    expect(result.buyerMessage.source).toBe(MessageSource.BUYER);
    expect(prisma.directMessage.create).toHaveBeenCalledTimes(1);
    expect(prisma.directMessage.findMany).not.toHaveBeenCalled();
    expect(ai.generateReply).not.toHaveBeenCalled();
    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(events.publishMessage).toHaveBeenCalledTimes(1);
    expect(events.publishMessage).toHaveBeenCalledWith(result.buyerMessage);
  });

  it('discards a pending AI reply when the mode or version changed', async () => {
    prisma.conversation.updateMany.mockResolvedValueOnce({ count: 0 });

    const result = await service.sendChatMessage(
      'buyer-a',
      'shop-a',
      'Size nào?',
    );

    expect(ai.generateReply).toHaveBeenCalledTimes(1);
    expect(result.aiMessage).toBeNull();
    expect(prisma.directMessage.create).toHaveBeenCalledTimes(1);
    expect(events.publishMessage).toHaveBeenCalledTimes(1);
    expect(events.publishMessage.mock.calls[0][0].source).toBe(
      MessageSource.BUYER,
    );
    expect(prisma.conversation.updateMany).toHaveBeenCalledWith({
      where: { id: 'conversation-a', mode: ChatMode.AI, version: 1 },
      data: { mode: ChatMode.AI },
    });
  });

  it('saves an AI reply only inside the transaction after the conditional update', async () => {
    await service.sendChatMessage('buyer-a', 'shop-a', 'Size nào?');

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(
      prisma.conversation.updateMany.mock.invocationCallOrder[0],
    ).toBeLessThan(prisma.directMessage.create.mock.invocationCallOrder[1]);
  });

  it('takes over the exact Buyer–Seller pair and saves the Seller reply in one transaction', async () => {
    prisma.conversation.upsert.mockResolvedValueOnce({
      mode: ChatMode.HUMAN,
      version: 2,
    });
    prisma.$transaction.mockImplementationOnce(async (callback) => {
      const result = await callback(prisma);
      expect(events.publishConversationMode).not.toHaveBeenCalled();
      return result;
    });
    const result = await service.sendSellerMessage(
      'shop-a',
      'buyer-a',
      'Shop hỗ trợ nhé',
    );

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.conversation.upsert).toHaveBeenCalledWith({
      where: { buyerId_sellerId: { buyerId: 'buyer-a', sellerId: 'shop-a' } },
      create: { buyerId: 'buyer-a', sellerId: 'shop-a', mode: ChatMode.HUMAN },
      update: { mode: ChatMode.HUMAN, version: { increment: 1 } },
      select: { mode: true, version: true },
    });
    expect(prisma.conversation.upsert.mock.invocationCallOrder[0]).toBeLessThan(
      prisma.directMessage.create.mock.invocationCallOrder[0],
    );
    expect(result.source).toBe(MessageSource.SELLER);
    expect(events.publishMessage).toHaveBeenCalledWith(result);
    expect(events.publishConversationMode).toHaveBeenCalledWith({
      buyerId: 'buyer-a',
      sellerId: 'shop-a',
      mode: ChatMode.HUMAN,
      version: 2,
    });
    expect(ai.generateReply).not.toHaveBeenCalled();
  });

  it('does not take over when the Seller has no existing conversation with that Buyer', async () => {
    prisma.directMessage.findFirst.mockResolvedValueOnce(null);

    await expect(
      service.sendSellerMessage('shop-a', 'buyer-a', 'Xin chào'),
    ).rejects.toBeInstanceOf(NotFoundException);

    expect(prisma.$transaction).not.toHaveBeenCalled();
    expect(prisma.conversation.upsert).not.toHaveBeenCalled();
    expect(prisma.directMessage.create).not.toHaveBeenCalled();
  });

  it('returns default AI without creating data when Buyer opens a new conversation', async () => {
    prisma.conversation.findUnique.mockResolvedValueOnce(null);
    expect(await service.getBuyerConversationMode('buyer-a', 'shop-a')).toEqual(
      {
        mode: ChatMode.AI,
        version: 0,
      },
    );
    expect(prisma.conversation.findUnique).toHaveBeenCalledWith({
      where: { buyerId_sellerId: { buyerId: 'buyer-a', sellerId: 'shop-a' } },
      select: { mode: true, version: true },
    });
    expect(prisma.conversation.upsert).not.toHaveBeenCalled();
  });

  it('rejects mode lookup for a missing Shop', async () => {
    prisma.user.findFirst.mockResolvedValueOnce(null);
    await expect(
      service.getBuyerConversationMode('buyer-a', 'missing'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.conversation.findUnique).not.toHaveBeenCalled();
  });

  it('returns stored mode to the Seller only after checking the exact pair', async () => {
    expect(
      await service.getSellerConversationMode('shop-a', 'buyer-a'),
    ).toEqual({ mode: ChatMode.HUMAN, version: 2 });
    expect(prisma.directMessage.findFirst).toHaveBeenCalledWith({
      where: {
        OR: [
          { senderId: 'shop-a', receiverId: 'buyer-a' },
          { senderId: 'buyer-a', receiverId: 'shop-a' },
        ],
      },
      select: { id: true },
    });
  });

  it.each([ChatMode.AI, ChatMode.HUMAN])(
    'changes mode to %s and invalidates old AI responses without sending messages',
    async (mode) => {
      prisma.conversation.upsert.mockResolvedValueOnce({ mode, version: 3 });
      await service.updateSellerConversationMode('shop-a', 'buyer-a', mode);
      expect(events.publishConversationMode).toHaveBeenCalledWith({
        buyerId: 'buyer-a',
        sellerId: 'shop-a',
        mode,
        version: 3,
      });
      expect(prisma.conversation.upsert).toHaveBeenCalledWith({
        where: { buyerId_sellerId: { buyerId: 'buyer-a', sellerId: 'shop-a' } },
        create: { buyerId: 'buyer-a', sellerId: 'shop-a', mode },
        update: { mode, version: { increment: 1 } },
        select: { mode: true, version: true },
      });
      expect(prisma.directMessage.create).not.toHaveBeenCalled();
      expect(ai.generateReply).not.toHaveBeenCalled();
    },
  );

  it('rejects Seller mode read and update for a Buyer with no conversation in this Shop', async () => {
    prisma.directMessage.findFirst.mockResolvedValue(null);
    await expect(
      service.getSellerConversationMode('other-shop', 'buyer-a'),
    ).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.updateSellerConversationMode(
        'other-shop',
        'buyer-a',
        ChatMode.HUMAN,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.conversation.findUnique).not.toHaveBeenCalled();
    expect(prisma.conversation.upsert).not.toHaveBeenCalled();
  });

  it('rejects a missing Buyer before changing mode', async () => {
    prisma.user.findFirst.mockResolvedValueOnce(null);
    await expect(
      service.updateSellerConversationMode('shop-a', 'missing', ChatMode.AI),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.conversation.upsert).not.toHaveBeenCalled();
  });

  it.each(['UNKNOWN', '', undefined, null])(
    'rejects invalid mode %s in the DTO',
    (mode) => {
      const dto = Object.assign(new UpdateConversationModeDto(), { mode });
      expect(validateSync(dto).length).toBeGreaterThan(0);
    },
  );

  it('restricts the mode update endpoint to Seller and the Buyer read endpoint to Buyer', () => {
    expect(
      Reflect.getMetadata(
        'roles',
        Object.getOwnPropertyDescriptor(
          DirectMessageController.prototype,
          'updateSellerConversationMode',
        )?.value,
      ),
    ).toEqual([Role.SELLER]);
    expect(
      Reflect.getMetadata(
        'roles',
        Object.getOwnPropertyDescriptor(
          DirectMessageController.prototype,
          'getBuyerConversationMode',
        )?.value,
      ),
    ).toEqual([Role.BUYER]);
  });

  it('publishes Buyer before waiting for Groq and AI only after transaction commit', async () => {
    ai.generateReply.mockImplementation(() => {
      expect(events.publishMessage).toHaveBeenCalledTimes(1);
      expect(events.publishMessage.mock.calls[0][0].source).toBe(
        MessageSource.BUYER,
      );
      return Promise.resolve('AI reply');
    });
    prisma.$transaction.mockImplementation(
      async (callback: (tx: typeof prisma) => Promise<unknown>) => {
        const result = await callback(prisma);
        expect(events.publishMessage).toHaveBeenCalledTimes(1);
        return result;
      },
    );
    const result = await service.sendChatMessage(
      'buyer-a',
      'shop-a',
      'Size nào?',
    );
    expect(events.publishMessage).toHaveBeenCalledTimes(2);
    expect(events.publishMessage).toHaveBeenNthCalledWith(2, result.aiMessage);
  });

  it('does not publish Seller when the transaction rolls back', async () => {
    prisma.$transaction.mockRejectedValueOnce(new Error('Commit failed'));
    await expect(
      service.sendSellerMessage('shop-a', 'buyer-a', 'Shop trả lời'),
    ).rejects.toThrow('Commit failed');
    expect(events.publishMessage).not.toHaveBeenCalled();
    expect(events.publishConversationMode).not.toHaveBeenCalled();
  });

  it('does not publish mode when saving the mode fails', async () => {
    prisma.conversation.upsert.mockRejectedValueOnce(new Error('Save failed'));
    await expect(
      service.updateSellerConversationMode('shop-a', 'buyer-a', ChatMode.HUMAN),
    ).rejects.toThrow('Save failed');
    expect(events.publishConversationMode).not.toHaveBeenCalled();
  });

  it('does not publish AI when its transaction fails', async () => {
    prisma.$transaction.mockRejectedValueOnce(new Error('Commit failed'));
    await expect(
      service.sendChatMessage('buyer-a', 'shop-a', 'Câu hỏi'),
    ).rejects.toThrow('Commit failed');
    expect(events.publishMessage).toHaveBeenCalledTimes(1);
    expect(events.publishMessage.mock.calls[0][0].source).toBe(
      MessageSource.BUYER,
    );
  });

  it('publishes SYSTEM with sender information while keeping the old QR response shape', async () => {
    const saved = {
      id: 'qr-a',
      source: MessageSource.SYSTEM,
      senderId: 'shop-a',
      receiverId: 'buyer-a',
      sender: { id: 'shop-a', name: 'Shop', role: Role.SELLER },
    };
    prisma.directMessage.create.mockResolvedValueOnce(saved);
    const response = await service.sendOrderMessage(
      'shop-a',
      'buyer-a',
      20000,
      'order-a',
    );
    expect(events.publishMessage).toHaveBeenCalledWith(saved);
    expect(response).not.toHaveProperty('sender');
    expect(response.id).toBe('qr-a');
    expect(prisma.directMessage.create.mock.calls[0][0].data.qrUrl).toContain(
      `addInfo=${encodeURIComponent('Thanh toan don hang order-a')}`,
    );
    expect(prisma.directMessage.create.mock.calls[0][0].data.qrUrl).toContain(
      `accountName=${encodeURIComponent('SHOP LIVEORDER')}`,
    );
  });

  it('verifies order ownership, buyer, and amount before sending VietQR via controller', async () => {
    prisma.order.findUnique.mockResolvedValueOnce({
      id: 'order-a',
      buyerId: 'buyer-a',
      totalAmount: 20000,
      livestream: { sellerId: 'shop-a' },
    });
    prisma.directMessage.create.mockResolvedValueOnce({
      id: 'qr-verified',
      source: MessageSource.SYSTEM,
      senderId: 'shop-a',
      receiverId: 'buyer-a',
      sender: { id: 'shop-a', name: 'Shop', role: Role.SELLER },
    });

    const verified = await service.sendVerifiedOrderMessage(
      'shop-a',
      'buyer-a',
      20000,
      'order-a',
    );
    expect(verified.id).toBe('qr-verified');

    prisma.order.findUnique.mockResolvedValueOnce(null);
    await expect(
      service.sendVerifiedOrderMessage('shop-a', 'buyer-a', 20000, 'missing'),
    ).rejects.toBeInstanceOf(NotFoundException);

    prisma.order.findUnique.mockResolvedValueOnce({
      id: 'order-a',
      buyerId: 'buyer-a',
      totalAmount: 20000,
      livestream: { sellerId: 'shop-other' },
    });
    await expect(
      service.sendVerifiedOrderMessage('shop-a', 'buyer-a', 20000, 'order-a'),
    ).rejects.toBeInstanceOf(ForbiddenException);

    prisma.order.findUnique.mockResolvedValueOnce({
      id: 'order-a',
      buyerId: 'buyer-other',
      totalAmount: 20000,
      livestream: { sellerId: 'shop-a' },
    });
    await expect(
      service.sendVerifiedOrderMessage('shop-a', 'buyer-a', 20000, 'order-a'),
    ).rejects.toBeInstanceOf(BadRequestException);

    prisma.order.findUnique.mockResolvedValueOnce({
      id: 'order-a',
      buyerId: 'buyer-a',
      totalAmount: 50000,
      livestream: { sellerId: 'shop-a' },
    });
    await expect(
      service.sendVerifiedOrderMessage('shop-a', 'buyer-a', 20000, 'order-a'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('orders Buyer shops by latest message in either direction, with unused shops last', async () => {
    prisma.user.findMany.mockResolvedValue([
      {
        id: 'unused',
        name: 'A',
        _count: { messagesSent: 0 },
        messagesSent: [],
        messagesRecv: [],
      },
      {
        id: 'old',
        name: 'B',
        _count: { messagesSent: 2 },
        messagesSent: [{ createdAt: new Date('2026-10-01') }],
        messagesRecv: [],
      },
      {
        id: 'new',
        name: 'Z',
        _count: { messagesSent: 1 },
        messagesSent: [],
        messagesRecv: [{ createdAt: new Date('2026-10-10') }],
      },
    ]);
    const shops = await service.getShops('buyer-a');
    expect(shops.map((shop) => shop.id)).toEqual(['new', 'old', 'unused']);
    expect(shops[0]).toEqual({ id: 'new', name: 'Z', unreadCount: 1 });
    expect(
      prisma.user.findMany.mock.calls[0][0].select.messagesSent.where,
    ).toEqual({ receiverId: 'buyer-a' });
    expect(
      prisma.user.findMany.mock.calls[0][0].select.messagesRecv.where,
    ).toEqual({ senderId: 'buyer-a' });
  });

  it('filters Buyer shops to Sellers with messages or conversations for that Buyer', async () => {
    prisma.user.findMany.mockResolvedValue([]);

    await service.getShops('buyer-a');

    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          role: Role.SELLER,
          OR: [
            { messagesSent: { some: { receiverId: 'buyer-a' } } },
            { messagesRecv: { some: { senderId: 'buyer-a' } } },
            { sellerConversations: { some: { buyerId: 'buyer-a' } } },
          ],
        },
      }),
    );
  });

  it('includes includeSellerId in the OR filter when provided to getShops', async () => {
    prisma.user.findMany.mockResolvedValue([]);

    await service.getShops('buyer-a', 'shop-c');

    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          role: Role.SELLER,
          OR: [
            { messagesSent: { some: { receiverId: 'buyer-a' } } },
            { messagesRecv: { some: { senderId: 'buyer-a' } } },
            { sellerConversations: { some: { buyerId: 'buyer-a' } } },
            { id: 'shop-c' },
          ],
        },
      }),
    );
  });

  it('omits blank includeSellerId from the getShops OR filter', async () => {
    prisma.user.findMany.mockResolvedValue([]);

    await service.getShops('buyer-a', '   ');

    expect(prisma.user.findMany.mock.calls[0][0].where).toEqual({
      role: Role.SELLER,
      OR: [
        { messagesSent: { some: { receiverId: 'buyer-a' } } },
        { messagesRecv: { some: { senderId: 'buyer-a' } } },
        { sellerConversations: { some: { buyerId: 'buyer-a' } } },
      ],
    });
  });

  it('forwards trimmed includeSellerId or undefined from DirectMessageController.getShops', async () => {
    const mockService = { getShops: jest.fn().mockResolvedValue([]) };
    const controller = new DirectMessageController(
      mockService as unknown as DirectMessageService,
    );

    await controller.getShops({ user: { userId: 'buyer-a' } }, ' shop-c ');
    await controller.getShops({ user: { userId: 'buyer-a' } }, '   ');
    await controller.getShops({ user: { userId: 'buyer-a' } });

    expect(mockService.getShops).toHaveBeenNthCalledWith(
      1,
      'buyer-a',
      'shop-c',
    );
    expect(mockService.getShops).toHaveBeenNthCalledWith(
      2,
      'buyer-a',
      undefined,
    );
    expect(mockService.getShops).toHaveBeenNthCalledWith(
      3,
      'buyer-a',
      undefined,
    );
  });

  it('orders Seller customers using only messages with the authenticated Shop', async () => {
    prisma.user.findMany.mockResolvedValue([
      {
        id: 'old',
        name: 'A',
        _count: { messagesSent: 0 },
        messagesSent: [{ createdAt: new Date('2026-10-01') }],
        messagesRecv: [],
      },
      {
        id: 'new',
        name: 'Z',
        _count: { messagesSent: 1 },
        messagesSent: [],
        messagesRecv: [{ createdAt: new Date('2026-10-10') }],
      },
    ]);
    const customers = await service.getSellerCustomers('shop-a');
    expect(customers.map((customer) => customer.id)).toEqual(['new', 'old']);
    expect(
      prisma.user.findMany.mock.calls[0][0].select.messagesSent.where,
    ).toEqual({ receiverId: 'shop-a' });
    expect(
      prisma.user.findMany.mock.calls[0][0].select.messagesRecv.where,
    ).toEqual({ senderId: 'shop-a' });
  });

  it('hands off conversation from AI to HUMAN without calling Groq when buyer requests human staff', async () => {
    expect(isHumanHandoffRequest('Cho mình gặp chủ shop nhé')).toBe(true);
    expect(isHumanHandoffRequest('Áo này còn size L không shop?')).toBe(false);

    prisma.conversation.update.mockResolvedValue({
      mode: ChatMode.HUMAN,
      version: 2,
    });

    const result = await service.sendChatMessage(
      'buyer-a',
      'shop-a',
      'Mình muốn gặp trực tiếp chủ Shop để được hỗ trợ',
    );

    expect(ai.generateReply).not.toHaveBeenCalled();
    expect(prisma.conversation.update).toHaveBeenCalledWith({
      where: { id: 'conversation-a' },
      data: { mode: ChatMode.HUMAN, version: { increment: 1 } },
      select: { mode: true, version: true },
    });
    expect(events.publishConversationMode).toHaveBeenCalledWith({
      buyerId: 'buyer-a',
      sellerId: 'shop-a',
      mode: ChatMode.HUMAN,
      version: 2,
    });
    expect(result.aiMessage?.source).toBe(MessageSource.SYSTEM);
    expect(result.aiMessage?.content).toContain('chủ Shop');
    expect(telegramNotifier.notifyHumanHandoff).toHaveBeenCalledTimes(1);
    expect(telegramNotifier.notifyHumanHandoff).toHaveBeenCalledWith(
      expect.objectContaining({
        sellerId: 'shop-a',
        sellerName: 'Shop A',
        buyerId: 'buyer-a',
        message: 'Mình muốn gặp trực tiếp chủ Shop để được hỗ trợ',
      }),
    );
  });

  it('does not trigger Telegram handoff alert for normal AI chat or when already in HUMAN mode', async () => {
    await service.sendChatMessage('buyer-a', 'shop-a', 'Áo này còn size M không?');
    expect(telegramNotifier.notifyHumanHandoff).not.toHaveBeenCalled();

    prisma.conversation.upsert.mockResolvedValue({
      id: 'conversation-a',
      mode: ChatMode.HUMAN,
      version: 2,
    });
    await service.sendChatMessage('buyer-a', 'shop-a', 'Cho mình gặp chủ shop');
    expect(telegramNotifier.notifyHumanHandoff).not.toHaveBeenCalled();
  });
});
