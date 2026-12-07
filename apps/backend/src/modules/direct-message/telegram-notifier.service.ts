import { Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const TELEGRAM_API_BASE = 'https://api.telegram.org';
const TELEGRAM_TIMEOUT_MS = 5_000;
const MAX_MESSAGE_PREVIEW_CHARS = 400;

export interface HumanHandoffNotificationPayload {
  buyerId: string;
  buyerName?: string | null;
  sellerId: string;
  sellerName?: string | null;
  message: string;
  createdAt?: Date | string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function truncatePreview(value: string, maxChars: number): string {
  const normalized = value.replace(/\r\n/g, '\n').trim();
  if (normalized.length <= maxChars) return normalized;
  return `${normalized.slice(0, maxChars).trimEnd()}…`;
}

function formatVietnamTime(date: Date): string {
  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour12: false,
  }).format(date);
}

function normalizeHttpOrigin(raw: string): string | null {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

function supportsTelegramUrlButton(url: string): boolean {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    return host !== 'localhost' && host !== '127.0.0.1' && host !== '::1';
  } catch {
    return false;
  }
}

function redactToken(text: string, token: string): string {
  if (!token) return text;
  return text.split(token).join('[REDACTED]');
}

@Injectable()
export class TelegramNotifierService {
  private readonly logger = new Logger(TelegramNotifierService.name);

  constructor(@Optional() private readonly config?: ConfigService) {}

  private readEnv(key: string): string {
    const value = this.config?.get<string>(key) ?? process.env[key];
    return typeof value === 'string' ? value.trim() : '';
  }

  private resolveFrontendOrigin(): string | null {
    const explicit = normalizeHttpOrigin(this.readEnv('FRONTEND_URL'));
    if (explicit) return explicit;

    const corsRaw = this.readEnv('CORS_ORIGINS');
    if (!corsRaw) return null;

    const origins = corsRaw
      .split(',')
      .map((item) => normalizeHttpOrigin(item))
      .filter((item): item is string => Boolean(item));

    if (origins.length === 0) return null;
    return (
      origins.find((origin) => origin.startsWith('https://')) ?? origins[0]
    );
  }

  async notifyHumanHandoff(
    payload: HumanHandoffNotificationPayload,
  ): Promise<boolean> {
    const botToken = this.readEnv('TELEGRAM_BOT_TOKEN');
    const chatId = this.readEnv('TELEGRAM_CHAT_ID');

    if (!botToken || !chatId) {
      this.logger.debug(
        'Bỏ qua thông báo Telegram: chưa cấu hình TELEGRAM_BOT_TOKEN hoặc TELEGRAM_CHAT_ID.',
      );
      return false;
    }

    const sellerName = escapeHtml(
      (payload.sellerName ?? '').trim() || 'Shop LiveOrder',
    );
    const buyerName = escapeHtml(
      (payload.buyerName ?? '').trim() || 'Khách hàng',
    );
    const parsedCreatedAt = payload.createdAt
      ? new Date(payload.createdAt)
      : new Date();
    const safeDate = Number.isNaN(parsedCreatedAt.getTime())
      ? new Date()
      : parsedCreatedAt;
    const timeLabel = escapeHtml(formatVietnamTime(safeDate));
    const preview = escapeHtml(
      truncatePreview(payload.message, MAX_MESSAGE_PREVIEW_CHARS) ||
        '(Không có nội dung)',
    );

    const frontendOrigin = this.resolveFrontendOrigin();
    const inboxUrl = frontendOrigin
      ? `${frontendOrigin}/seller/inbox?buyerId=${encodeURIComponent(payload.buyerId)}`
      : null;
    const useInlineButton = Boolean(
      inboxUrl && supportsTelegramUrlButton(inboxUrl),
    );

    const lines = [
      '🔔 <b>Khách cần gặp chủ Shop</b>',
      '',
      `🏪 <b>Shop:</b> ${sellerName}`,
      `👤 <b>Khách:</b> ${buyerName}`,
      `🕒 <b>Thời gian:</b> ${timeLabel}`,
      '💬 <b>Nội dung:</b>',
      `<blockquote>${preview}</blockquote>`,
    ];

    if (inboxUrl && !useInlineButton) {
      lines.push('', `🔗 <b>Mở chat:</b> ${escapeHtml(inboxUrl)}`);
    }

    const body: Record<string, unknown> = {
      chat_id: chatId,
      text: lines.join('\n'),
      parse_mode: 'HTML',
      link_preview_options: { is_disabled: true },
    };

    if (useInlineButton && inboxUrl) {
      body.reply_markup = {
        inline_keyboard: [
          [{ text: '💬 Mở khung chat trả lời', url: inboxUrl }],
        ],
      };
    }

    try {
      const response = await fetch(
        `${TELEGRAM_API_BASE}/bot${botToken}/sendMessage`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(TELEGRAM_TIMEOUT_MS),
        },
      );

      if (!response.ok) {
        const errorBody = (await response.json().catch(() => null)) as {
          description?: unknown;
        } | null;
        const rawDescription =
          typeof errorBody?.description === 'string'
            ? errorBody.description
            : '';
        const safeDescription = rawDescription
          ? `: ${redactToken(rawDescription, botToken)}`
          : '';
        this.logger.warn(
          `Gửi thông báo Telegram thất bại (HTTP ${response.status}${safeDescription}).`,
        );
        return false;
      }

      return true;
    } catch (error) {
      const rawMessage =
        error instanceof Error ? error.message : 'Lỗi không xác định';
      this.logger.warn(
        `Không thể gửi thông báo Telegram: ${redactToken(rawMessage, botToken)}`,
      );
      return false;
    }
  }
}
