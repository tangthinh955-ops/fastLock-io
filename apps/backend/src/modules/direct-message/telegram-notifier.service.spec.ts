import { Logger } from '@nestjs/common';
import { TelegramNotifierService } from './telegram-notifier.service';

describe('TelegramNotifierService', () => {
  const originalEnv = process.env;
  const originalFetch = global.fetch;
  let fetchMock: jest.Mock;
  let warnSpy: jest.SpyInstance;
  let service: TelegramNotifierService;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.TELEGRAM_BOT_TOKEN;
    delete process.env.TELEGRAM_CHAT_ID;
    delete process.env.FRONTEND_URL;
    delete process.env.CORS_ORIGINS;

    fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: jest.fn().mockResolvedValue({ ok: true }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;
    warnSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => {});

    service = new TelegramNotifierService();
  });

  afterEach(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('bỏ qua an toàn khi thiếu TELEGRAM_BOT_TOKEN hoặc TELEGRAM_CHAT_ID', async () => {
    const result = await service.notifyHumanHandoff({
      buyerId: 'buyer-1',
      buyerName: 'Nguyễn An',
      sellerId: 'seller-1',
      sellerName: 'LiveOrder Shop',
      message: 'Cho mình gặp chủ shop',
    });

    expect(result).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('gửi tin nhắn HTML đã escape, cắt gọn 400 ký tự và gắn inline button cho HTTPS URL', async () => {
    process.env.TELEGRAM_BOT_TOKEN = '123456:secret-token-xyz';
    process.env.TELEGRAM_CHAT_ID = '987654321';
    process.env.FRONTEND_URL = 'https://liveorder-six.vercel.app/';

    const longMessage = `<script>alert("x")</script> & ${'a'.repeat(450)}`;
    const sent = await service.notifyHumanHandoff({
      buyerId: 'buyer 1/2',
      buyerName: 'An <VIP> & Co',
      sellerId: 'seller-1',
      sellerName: 'Nàng & Boutique',
      message: longMessage,
      createdAt: new Date('2026-12-07T06:30:00.000Z'), // 13:30 UTC+7
    });

    expect(sent).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe(
      'https://api.telegram.org/bot123456:secret-token-xyz/sendMessage',
    );
    expect(init.method).toBe('POST');
    expect(init.signal).toBeDefined();

    const parsedBody = JSON.parse(String(init.body)) as {
      chat_id: string;
      text: string;
      parse_mode: string;
      reply_markup?: {
        inline_keyboard: Array<Array<{ text: string; url: string }>>;
      };
    };

    expect(parsedBody.chat_id).toBe('987654321');
    expect(parsedBody.parse_mode).toBe('HTML');
    expect(parsedBody.text).toContain('Nàng &amp; Boutique');
    expect(parsedBody.text).toContain('An &lt;VIP&gt; &amp; Co');
    expect(parsedBody.text).toContain('13:30');
    expect(parsedBody.text).toContain('&lt;script&gt;alert("x")&lt;/script&gt;');
    expect(parsedBody.text).toContain('…</blockquote>');
    expect(parsedBody.reply_markup?.inline_keyboard).toEqual([
      [
        {
          text: '💬 Mở khung chat trả lời',
          url: 'https://liveorder-six.vercel.app/seller/inbox?buyerId=buyer%201%2F2',
        },
      ],
    ]);
  });

  it('không gắn inline_keyboard cho http://localhost mà chèn link dạng text thường', async () => {
    process.env.TELEGRAM_BOT_TOKEN = '123456:token';
    process.env.TELEGRAM_CHAT_ID = '987654321';
    process.env.FRONTEND_URL = 'http://localhost:5173';

    const sent = await service.notifyHumanHandoff({
      buyerId: 'buyer-local',
      buyerName: 'Minh',
      sellerId: 'seller-1',
      sellerName: 'Shop Local',
      message: 'Cho gặp nhân viên',
    });

    expect(sent).toBe(true);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const parsedBody = JSON.parse(String(init.body)) as {
      text: string;
      reply_markup?: unknown;
    };

    expect(parsedBody.reply_markup).toBeUndefined();
    expect(parsedBody.text).toContain(
      'http://localhost:5173/seller/inbox?buyerId=buyer-local',
    );
  });

  it('tự fallback lấy origin HTTPS từ CORS_ORIGINS khi không có FRONTEND_URL', async () => {
    process.env.TELEGRAM_BOT_TOKEN = '123456:token';
    process.env.TELEGRAM_CHAT_ID = '987654321';
    process.env.CORS_ORIGINS =
      'http://localhost:5173, https://liveorder-six.vercel.app';

    await service.notifyHumanHandoff({
      buyerId: 'buyer-2',
      buyerName: 'Lan',
      sellerId: 'seller-1',
      sellerName: 'Shop A',
      message: 'Gặp chủ shop',
    });

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const parsedBody = JSON.parse(String(init.body)) as {
      reply_markup?: {
        inline_keyboard: Array<Array<{ url: string }>>;
      };
    };

    expect(parsedBody.reply_markup?.inline_keyboard[0][0].url).toBe(
      'https://liveorder-six.vercel.app/seller/inbox?buyerId=buyer-2',
    );
  });

  it('không throw và ẩn bot token khi Telegram trả HTTP lỗi hoặc timeout', async () => {
    const secretToken = '999999:SUPER-SECRET-TOKEN';
    process.env.TELEGRAM_BOT_TOKEN = secretToken;
    process.env.TELEGRAM_CHAT_ID = '987654321';

    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 400,
      json: jest.fn().mockResolvedValue({
        ok: false,
        description: `Bad Request for ${secretToken}`,
      }),
    });

    const res1 = await service.notifyHumanHandoff({
      buyerId: 'buyer-1',
      buyerName: 'An',
      sellerId: 'seller-1',
      sellerName: 'Shop',
      message: 'Gặp nhân viên',
    });
    expect(res1).toBe(false);
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(String(warnSpy.mock.calls[0][0])).not.toContain(secretToken);
    expect(String(warnSpy.mock.calls[0][0])).toContain('HTTP 400');

    fetchMock.mockRejectedValueOnce(
      new Error(`fetch failed https://api.telegram.org/bot${secretToken}/sendMessage`),
    );

    const res2 = await service.notifyHumanHandoff({
      buyerId: 'buyer-1',
      buyerName: 'An',
      sellerId: 'seller-1',
      sellerName: 'Shop',
      message: 'Gặp nhân viên',
    });
    expect(res2).toBe(false);
    expect(warnSpy).toHaveBeenCalledTimes(2);
    expect(String(warnSpy.mock.calls[1][0])).not.toContain(secretToken);
    expect(String(warnSpy.mock.calls[1][0])).toContain('[REDACTED]');
  });
});
