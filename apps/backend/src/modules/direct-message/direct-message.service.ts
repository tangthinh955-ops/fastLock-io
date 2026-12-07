import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { ChatMode, MessageSource, Role } from '@prisma/client';
import { PrismaService } from '../../core/prisma/prisma.service';
import {
  AiService,
  AI_HISTORY_MESSAGE_LIMIT,
  type ConversationMessage,
} from '../ai/ai.service';
import { DirectMessageEvents } from './direct-message.events';
import { TelegramNotifierService } from './telegram-notifier.service';

const HUMAN_HANDOFF_PATTERNS = [
  /(gap|noi chuyen|chat|ket noi|chuyen|tu van|ho tro)\s+(truc tiep\s+)?(voi\s+|sang\s+|den\s+)?(chu shop|nhan vien|nguoi that|tu van vien|cskh|seller)/i,
  /\b(yeu cau|muon|can|cho minh|cho em|cho toi)\s+(gap\s+|noi chuyen\s+voi\s+)?(chu shop|nhan vien|nguoi that|ho tro truc tiep)\b/i,
  /\b(human agent|real person|talk to (a )?human|live agent|support agent)\b/i,
];

export function isHumanHandoffRequest(text: string): boolean {
  const normalized = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();

  if (!normalized) return false;
  return HUMAN_HANDOFF_PATTERNS.some((pattern) => pattern.test(normalized));
}

@Injectable()
export class DirectMessageService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aiService: AiService,
    private readonly events: DirectMessageEvents,
    @Optional() private readonly telegramNotifier?: TelegramNotifierService,
  ) {}

  private async requireSellerConversation(sellerId: string, buyerId: string) {
    const buyer = await this.prisma.user.findFirst({
      where: { id: buyerId, role: Role.BUYER },
      select: { id: true },
    });
    if (!buyer) throw new NotFoundException('Khách hàng không tồn tại.');

    const message = await this.prisma.directMessage.findFirst({
      where: {
        OR: [
          { senderId: sellerId, receiverId: buyerId },
          { senderId: buyerId, receiverId: sellerId },
        ],
      },
      select: { id: true },
    });
    if (!message) throw new NotFoundException('Cuộc trò chuyện không tồn tại.');
  }

  private async readConversationMode(buyerId: string, sellerId: string) {
    const status = await this.prisma.conversation.findUnique({
      where: { buyerId_sellerId: { buyerId, sellerId } },
      select: { mode: true, version: true },
    });
    // GET không tạo dữ liệu: cặp chưa có bản ghi sử dụng chế độ AI mặc định.
    return status ?? { mode: ChatMode.AI, version: 0 };
  }

  async getBuyerConversationMode(buyerId: string, sellerId: string) {
    const seller = await this.prisma.user.findFirst({
      where: { id: sellerId, role: Role.SELLER },
      select: { id: true },
    });
    if (!seller) throw new NotFoundException('Shop không tồn tại.');
    return this.readConversationMode(buyerId, sellerId);
  }

  async getSellerConversationMode(sellerId: string, buyerId: string) {
    await this.requireSellerConversation(sellerId, buyerId);
    return this.readConversationMode(buyerId, sellerId);
  }

  async updateSellerConversationMode(
    sellerId: string,
    buyerId: string,
    mode: ChatMode,
  ) {
    await this.requireSellerConversation(sellerId, buyerId);
    const status = await this.prisma.conversation.upsert({
      where: { buyerId_sellerId: { buyerId, sellerId } },
      create: { buyerId, sellerId, mode },
      update: { mode, version: { increment: 1 } },
      select: { mode: true, version: true },
    });
    this.events.publishConversationMode({ buyerId, sellerId, ...status });
    return status;
  }

  // Chỉ trả thông tin cần thiết để hiển thị danh sách shop đã tương tác trong Inbox.
  async getShops(buyerId: string, includeSellerId?: string) {
    const requestedSellerId = includeSellerId?.trim() || undefined;
    const shops = await this.prisma.user.findMany({
      where: {
        role: Role.SELLER,
        OR: [
          { messagesSent: { some: { receiverId: buyerId } } },
          { messagesRecv: { some: { senderId: buyerId } } },
          { sellerConversations: { some: { buyerId } } },
          ...(requestedSellerId ? [{ id: requestedSellerId }] : []),
        ],
      },
      select: {
        id: true,
        name: true,
        messagesSent: {
          where: { receiverId: buyerId },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { createdAt: true },
        },
        messagesRecv: {
          where: { senderId: buyerId },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { createdAt: true },
        },
        _count: {
          select: {
            messagesSent: {
              where: { receiverId: buyerId, isRead: false },
            },
          },
        },
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });

    return this.sortInboxContacts(
      shops.map(({ _count, messagesSent, messagesRecv, ...shop }) => ({
        ...shop,
        unreadCount: _count.messagesSent,
        lastMessageAt: Math.max(
          messagesSent[0]?.createdAt.getTime() ?? 0,
          messagesRecv[0]?.createdAt.getTime() ?? 0,
        ),
      })),
    );
  }

  // Lấy danh sách Buyer đã gửi hoặc nhận tin nhắn với Seller.
  async getSellerCustomers(sellerId: string) {
    const buyers = await this.prisma.user.findMany({
      where: {
        role: Role.BUYER,
        OR: [
          { messagesSent: { some: { receiverId: sellerId } } },
          { messagesRecv: { some: { senderId: sellerId } } },
        ],
      },
      select: {
        id: true,
        name: true,
        messagesSent: {
          where: { receiverId: sellerId },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { createdAt: true },
        },
        messagesRecv: {
          where: { senderId: sellerId },
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { createdAt: true },
        },
        _count: {
          select: {
            messagesSent: {
              where: { receiverId: sellerId, isRead: false },
            },
          },
        },
      },
      orderBy: [{ name: 'asc' }, { id: 'asc' }],
    });

    return this.sortInboxContacts(
      buyers.map(({ _count, messagesSent, messagesRecv, ...buyer }) => ({
        ...buyer,
        unreadCount: _count.messagesSent,
        lastMessageAt: Math.max(
          messagesSent[0]?.createdAt.getTime() ?? 0,
          messagesRecv[0]?.createdAt.getTime() ?? 0,
        ),
      })),
    );
  }

  private sortInboxContacts(
    contacts: {
      id: string;
      name: string;
      unreadCount: number;
      lastMessageAt: number;
    }[],
  ) {
    return contacts
      .sort(
        (a, b) =>
          b.lastMessageAt - a.lastMessageAt ||
          a.name.localeCompare(b.name) ||
          a.id.localeCompare(b.id),
      )
      .map(({ lastMessageAt, ...contact }) => {
        void lastMessageAt;
        return contact;
      });
  }

  // Seller lấy lịch sử hai chiều với đúng tài khoản Buyer được chọn (Mặc định 5 tin mới nhất).
  async getSellerConversation(
    sellerId: string,
    buyerId: string,
    limit: number = 5,
    skip: number = 0,
  ) {
    const buyer = await this.prisma.user.findFirst({
      where: { id: buyerId, role: Role.BUYER },
      select: { id: true },
    });

    if (!buyer) {
      throw new NotFoundException('Khách hàng không tồn tại.');
    }

    const messages = await this.prisma.directMessage.findMany({
      where: {
        OR: [
          { senderId: sellerId, receiverId: buyerId },
          { senderId: buyerId, receiverId: sellerId },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: skip,
      include: {
        sender: {
          select: { id: true, name: true, role: true },
        },
      },
    });

    return messages.reverse();
  }

  async markSellerConversationRead(sellerId: string, buyerId: string) {
    const buyer = await this.prisma.user.findFirst({
      where: { id: buyerId, role: Role.BUYER },
      select: { id: true },
    });

    if (!buyer) {
      throw new NotFoundException('Khách hàng không tồn tại.');
    }

    const result = await this.prisma.directMessage.updateMany({
      where: {
        senderId: buyerId,
        receiverId: sellerId,
        isRead: false,
      },
      data: { isRead: true },
    });

    return { updatedCount: result.count };
  }

  // Seller chỉ được gửi trả lời cho Buyer đã có cuộc trò chuyện với shop này.
  async sendSellerMessage(sellerId: string, buyerId: string, message: string) {
    const buyer = await this.prisma.user.findFirst({
      where: { id: buyerId, role: Role.BUYER },
      select: { id: true },
    });

    if (!buyer) {
      throw new NotFoundException('Khách hàng không tồn tại.');
    }

    const conversation = await this.prisma.directMessage.findFirst({
      where: {
        OR: [
          { senderId: sellerId, receiverId: buyerId },
          { senderId: buyerId, receiverId: sellerId },
        ],
      },
      select: { id: true },
    });

    if (!conversation) {
      throw new NotFoundException('Cuộc trò chuyện không tồn tại.');
    }

    const { sellerMessage, status } = await this.prisma.$transaction(
      async (tx) => {
        const status = await tx.conversation.upsert({
          where: { buyerId_sellerId: { buyerId, sellerId } },
          create: { buyerId, sellerId, mode: ChatMode.HUMAN },
          update: { mode: ChatMode.HUMAN, version: { increment: 1 } },
          select: { mode: true, version: true },
        });

        const sellerMessage = await tx.directMessage.create({
          data: {
            senderId: sellerId,
            receiverId: buyerId,
            content: message,
            source: MessageSource.SELLER,
          },
          include: {
            sender: {
              select: { id: true, name: true, role: true },
            },
          },
        });
        return { sellerMessage, status };
      },
    );
    this.events.publishConversationMode({ buyerId, sellerId, ...status });
    this.events.publishMessage(sellerMessage);
    return sellerMessage;
  }

  // Lấy tin nhắn theo cả hai chiều giữa một Buyer và một Seller (Mặc định 5 tin mới nhất).
  async getConversation(
    buyerId: string,
    sellerId: string,
    limit: number = 5,
    skip: number = 0,
  ) {
    const seller = await this.prisma.user.findFirst({
      where: { id: sellerId, role: Role.SELLER },
      select: { id: true },
    });

    if (!seller) {
      throw new NotFoundException('Shop không tồn tại.');
    }

    const messages = await this.prisma.directMessage.findMany({
      where: {
        OR: [
          { senderId: buyerId, receiverId: sellerId },
          { senderId: sellerId, receiverId: buyerId },
        ],
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: skip,
      include: {
        sender: {
          select: { id: true, name: true, role: true },
        },
      },
    });

    return messages.reverse();
  }

  async markBuyerConversationRead(buyerId: string, sellerId: string) {
    const seller = await this.prisma.user.findFirst({
      where: { id: sellerId, role: Role.SELLER },
      select: { id: true },
    });

    if (!seller) {
      throw new NotFoundException('Shop không tồn tại.');
    }

    const result = await this.prisma.directMessage.updateMany({
      where: {
        senderId: sellerId,
        receiverId: buyerId,
        isRead: false,
      },
      data: { isRead: true },
    });

    return { updatedCount: result.count };
  }

  // Lưu tin nhắn Buyer gửi đến đúng tài khoản Seller.
  async sendChatMessage(buyerId: string, sellerId: string, message: string) {
    const seller = await this.prisma.user.findFirst({
      where: { id: sellerId, role: Role.SELLER },
      select: { id: true, name: true },
    });

    if (!seller) {
      throw new NotFoundException('Shop không tồn tại.');
    }

    const conversation = await this.prisma.conversation.upsert({
      where: { buyerId_sellerId: { buyerId, sellerId } },
      create: { buyerId, sellerId },
      // Không đặt lại mode: hội thoại HUMAN phải giữ nguyên sau khi tải lại.
      update: { buyerId },
    });

    // Đọc trước khi lưu câu hỏi mới để không gửi câu hỏi hai lần cho AI.
    const previousMessages =
      conversation.mode === ChatMode.AI
        ? await this.prisma.directMessage.findMany({
            where: {
              OR: [
                { senderId: buyerId, receiverId: sellerId },
                { senderId: sellerId, receiverId: buyerId },
              ],
              qrUrl: null,
              source: { not: MessageSource.SYSTEM },
            },
            orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
            take: AI_HISTORY_MESSAGE_LIMIT,
            select: { senderId: true, content: true },
          })
        : [];
    const history: ConversationMessage[] = previousMessages
      .reverse()
      .map((entry) => ({
        role: entry.senderId === buyerId ? 'user' : 'assistant',
        content: entry.content,
      }));

    const buyerMessage = await this.prisma.directMessage.create({
      data: {
        senderId: buyerId,
        receiverId: sellerId,
        content: message,
        source: MessageSource.BUYER,
      },
      include: {
        sender: {
          select: { id: true, name: true, role: true },
        },
      },
    });
    this.events.publishMessage(buyerMessage);

    if (conversation.mode === ChatMode.HUMAN) {
      return { buyerMessage, aiMessage: null };
    }

    if (isHumanHandoffRequest(message)) {
      const updatedConversation = await this.prisma.conversation.update({
        where: { id: conversation.id },
        data: { mode: ChatMode.HUMAN, version: { increment: 1 } },
        select: { mode: true, version: true },
      });
      this.events.publishConversationMode({
        buyerId,
        sellerId,
        ...updatedConversation,
      });

      const handoffMessage = await this.prisma.directMessage.create({
        data: {
          senderId: sellerId,
          receiverId: buyerId,
          content:
            'Đã chuyển yêu cầu của bạn đến chủ Shop. Trợ lý AI tạm dừng để chủ Shop hoặc nhân viên trực tiếp hỗ trợ bạn ngay!',
          source: MessageSource.SYSTEM,
          isRead: true,
        },
        include: {
          sender: {
            select: { id: true, name: true, role: true },
          },
        },
      });
      this.events.publishMessage(handoffMessage);
      void this.telegramNotifier?.notifyHumanHandoff({
        sellerId,
        sellerName: seller.name,
        buyerId,
        buyerName: buyerMessage.sender?.name,
        message,
        createdAt: buyerMessage.createdAt,
      });
      return { buyerMessage, aiMessage: handoffMessage };
    }

    const reply = await this.aiService.generateReply(
      sellerId,
      message,
      history,
    );

    // Không giữ transaction trong lúc chờ Groq. UPDATE có điều kiện khóa dòng
    // đến khi lưu xong tin AI, tránh Seller tiếp quản giữa kiểm tra và CREATE.
    const aiMessage = await this.prisma.$transaction(async (tx) => {
      const allowed = await tx.conversation.updateMany({
        where: {
          id: conversation.id,
          mode: ChatMode.AI,
          version: conversation.version,
        },
        data: { mode: ChatMode.AI },
      });

      if (allowed.count === 0) return null;

      return tx.directMessage.create({
        data: {
          senderId: sellerId,
          receiverId: buyerId,
          content: reply,
          source: MessageSource.AI,
          isRead: true,
        },
        include: {
          sender: {
            select: { id: true, name: true, role: true },
          },
        },
      });
    });

    if (aiMessage) this.events.publishMessage(aiMessage);
    return { buyerMessage, aiMessage };
  }

  // Xác thực đơn hàng thật thuộc đúng Seller/Buyer/số tiền khi gọi qua HTTP API
  async sendVerifiedOrderMessage(
    senderId: string,
    receiverId: string,
    amount: number,
    orderId: string,
  ) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        buyerId: true,
        totalAmount: true,
        livestream: {
          select: { sellerId: true },
        },
      },
    });

    if (!order) {
      throw new NotFoundException('Không tìm thấy đơn hàng để gửi mã VietQR.');
    }

    if (order.livestream?.sellerId !== senderId) {
      throw new ForbiddenException(
        'Bạn không có quyền gửi mã VietQR cho đơn hàng của shop khác.',
      );
    }

    if (order.buyerId !== receiverId) {
      throw new BadRequestException(
        'Người nhận không khớp với khách hàng của đơn hàng.',
      );
    }

    if (order.totalAmount !== amount) {
      throw new BadRequestException(
        'Số tiền thanh toán không khớp với tổng giá trị đơn hàng.',
      );
    }

    return this.sendOrderMessage(senderId, receiverId, amount, orderId);
  }

  // 1. Tạo tin nhắn chứa mã VietQR (ưu tiên dữ liệu payOS thật nếu có)
  async sendOrderMessage(
    senderId: string,
    receiverId: string,
    amount: number,
    orderId: string,
    productName?: string,
    productSku?: string,
    paymentInfo?: {
      qrUrl?: string;
      checkoutUrl?: string;
      orderCode?: number;
      expiresAt?: Date | null;
    },
  ) {
    const buyer = await this.prisma.user.findFirst({
      where: { id: receiverId, role: Role.BUYER },
      select: { id: true },
    });

    if (!buyer) {
      throw new NotFoundException('Khách hàng nhận VietQR không tồn tại.');
    }

    // Fallback VietQR mặc định khi máy chủ chưa cấu hình payOS
    const bank = 'BIDV';
    const account = '0334897940';
    const template = 'compact';
    const description = `Thanh toan don hang ${orderId}`;

    const qrUrl =
      paymentInfo?.qrUrl ||
      `https://img.vietqr.io/image/${bank}-${account}-${template}.png?amount=${amount}&addInfo=${encodeURIComponent(description)}&accountName=${encodeURIComponent('SHOP LIVEORDER')}`;
    const orderCode = orderId.slice(0, 8).toUpperCase();
    const formattedAmount = amount.toLocaleString('vi-VN');
    const productDetail = productName
      ? `sản phẩm ${productName}${productSku ? ` (SKU: ${productSku})` : ''}`
      : 'đơn hàng';
    const deadlineText = paymentInfo?.expiresAt
      ? ` Vui lòng thanh toán trước ${paymentInfo.expiresAt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' })} (quá hạn đơn sẽ tự hủy và hoàn lại kho).`
      : '';
    const checkoutLine = paymentInfo?.checkoutUrl
      ? `\nLink thanh toán payOS: ${paymentInfo.checkoutUrl}`
      : '';
    const content = `🎉 Bạn đã chốt thành công ${productDetail}. Tổng thanh toán: ${formattedAmount}đ. Mã đơn: ${orderCode}.${deadlineText} Vui lòng quét mã QR bên dưới để thanh toán nhé!${checkoutLine}`;

    // Lưu vào Database
    const systemMessage = await this.prisma.directMessage.create({
      data: {
        senderId,
        receiverId,
        content,
        qrUrl,
        source: MessageSource.SYSTEM,
      },
      include: {
        sender: { select: { id: true, name: true, role: true } },
      },
    });
    this.events.publishMessage(systemMessage);
    // Giữ response VietQR như cũ; thông tin sender chỉ cần cho sự kiện Inbox.
    const { sender, ...response } = systemMessage;
    void sender;
    return response;
  }

  // 2. Gửi thông báo SYSTEM xác nhận thanh toán thành công (sau khi Webhook/Sync payOS xác thực)
  async sendPaymentConfirmedMessage(
    senderId: string,
    receiverId: string,
    amount: number,
    orderId: string,
    paymentRef?: string,
    productName?: string,
    productSku?: string,
  ) {
    const buyer = await this.prisma.user.findFirst({
      where: { id: receiverId, role: Role.BUYER },
      select: { id: true },
    });

    if (!buyer) {
      throw new NotFoundException('Khách hàng nhận thông báo thanh toán không tồn tại.');
    }

    const orderCode = orderId.slice(0, 8).toUpperCase();
    const formattedAmount = amount.toLocaleString('vi-VN');
    const productDetail = productName
      ? ` (${productName}${productSku ? ` - ${productSku}` : ''})`
      : '';
    const refText = paymentRef ? ` Mã giao dịch: ${paymentRef}.` : '';
    const content = `Đã xác nhận thanh toán thành công ${formattedAmount}đ cho đơn hàng #${orderCode}${productDetail}.${refText} Shop sẽ chuẩn bị giao hàng sớm nhất!`;

    const systemMessage = await this.prisma.directMessage.create({
      data: {
        senderId,
        receiverId,
        content,
        qrUrl: null,
        source: MessageSource.SYSTEM,
      },
      include: {
        sender: { select: { id: true, name: true, role: true } },
      },
    });
    this.events.publishMessage(systemMessage);
    const { sender, ...response } = systemMessage;
    void sender;
    return response;
  }

  // 3. Gửi thông báo SYSTEM khi đơn hàng hết hạn thanh toán và đã tự động hoàn kho
  async sendOrderExpiredMessage(
    senderId: string,
    receiverId: string,
    orderId: string,
    productName?: string,
    productSku?: string,
  ) {
    const buyer = await this.prisma.user.findFirst({
      where: { id: receiverId, role: Role.BUYER },
      select: { id: true },
    });

    if (!buyer) {
      return null;
    }

    const orderCode = orderId.slice(0, 8).toUpperCase();
    const productDetail = productName
      ? ` (${productName}${productSku ? ` - ${productSku}` : ''})`
      : '';
    const content = `Đơn hàng #${orderCode}${productDetail} đã tự động hủy do quá thời hạn thanh toán. Sản phẩm đã được hoàn lại kho, bạn có thể đặt lại trên phiên Live nếu vẫn còn hàng.`;

    const systemMessage = await this.prisma.directMessage.create({
      data: {
        senderId,
        receiverId,
        content,
        qrUrl: null,
        source: MessageSource.SYSTEM,
      },
      include: {
        sender: { select: { id: true, name: true, role: true } },
      },
    });
    this.events.publishMessage(systemMessage);
    const { sender, ...response } = systemMessage;
    void sender;
    return response;
  }
}
