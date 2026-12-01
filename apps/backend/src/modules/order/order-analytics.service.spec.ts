import 'reflect-metadata';
import { LiveStatus, OrderStatus } from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { PrismaService } from '../../core/prisma/prisma.service';
import { GetSellerAnalyticsQueryDto } from './dto/get-seller-analytics-query.dto';
import { OrderAnalyticsService } from './order-analytics.service';

describe('OrderAnalyticsService', () => {
    const createService = () => {
        const mockPrisma = {
            order: {
                findMany: jest.fn(),
            },
            livestream: {
                findMany: jest.fn(),
            },
            product: {
                findMany: jest.fn(),
            },
        };

        const service = new OrderAnalyticsService(
            mockPrisma as unknown as PrismaService,
        );

        return { service, mockPrisma };
    };

    it('computes VN timezone (UTC+7) buckets, growth, WTD, top/slow products, and livestream report accurately', async () => {
        const { service, mockPrisma } = createService();
        // 2026-12-01 21:00:00+07:00 (Tuesday -> dayOfWeekIndex = 2)
        const now = new Date('2026-12-01T14:00:00.000Z');

        const products = [
            {
                id: 'prod-1',
                sku: 'SP01',
                name: 'Áo thun basic',
                imageUrl: 'https://cdn.example.com/sp01.jpg',
                price: 200000,
                stock: 3, // <= 5 -> lowStockAlert = true
            },
            {
                id: 'prod-2',
                sku: 'SP02',
                name: 'Quần jean ống rộng',
                imageUrl: null,
                price: 150000,
                stock: 12, // > 5 -> lowStockAlert = false
            },
            {
                id: 'prod-3',
                sku: 'SP03',
                name: 'Váy midi hoa nhí',
                imageUrl: null,
                price: 120000,
                stock: 20, // slow product #1 (only PENDING order)
            },
            {
                id: 'prod-4',
                sku: 'SP04',
                name: 'Mũ lưỡi trai',
                imageUrl: null,
                price: 80000,
                stock: 8, // slow product #2 (only CANCELLED order)
            },
            {
                id: 'prod-5',
                sku: 'SP05',
                name: 'Áo khoác hết hàng',
                imageUrl: null,
                price: 350000,
                stock: 0, // out-of-stock -> excluded from slowProducts
            },
        ];

        const orders = [
            // Previous 7-day period (2026-11-18..2026-11-24 VN)
            {
                id: 'ord-prev-paid',
                totalAmount: 400000,
                status: OrderStatus.PAID,
                createdAt: new Date('2026-11-20T10:00:00.000Z'),
                paidAt: new Date('2026-11-20T10:05:00.000Z'),
                livestreamId: 'stream-old',
                items: [
                    {
                        productId: 'prod-1',
                        quantity: 2,
                        unitPrice: 200000,
                        product: products[0],
                    },
                ],
            },
            {
                id: 'ord-prev-pending',
                totalAmount: 100000,
                status: OrderStatus.PENDING,
                createdAt: new Date('2026-11-21T10:00:00.000Z'),
                paidAt: null,
                livestreamId: 'stream-old',
                items: [],
            },
            // Current 7-day period: Sunday 2026-11-29 17:00 VN (in period, NOT WTD)
            {
                id: 'ord-sun-paid',
                totalAmount: 200000,
                status: OrderStatus.PAID,
                createdAt: new Date('2026-11-29T10:00:00.000Z'),
                paidAt: new Date('2026-11-29T10:02:00.000Z'),
                livestreamId: 'stream-ended-yesterday',
                items: [
                    {
                        productId: 'prod-1',
                        quantity: 1,
                        unitPrice: 200000,
                        product: products[0],
                    },
                ],
            },
            // Current 7-day period: Monday 2026-11-30 23:30 VN (in WTD, NOT Today)
            {
                id: 'ord-mon-late',
                totalAmount: 150000,
                status: OrderStatus.PAID,
                createdAt: new Date('2026-11-30T16:30:00.000Z'),
                paidAt: new Date('2026-11-30T16:35:00.000Z'),
                livestreamId: 'stream-ended-yesterday',
                items: [
                    {
                        productId: 'prod-2',
                        quantity: 1,
                        unitPrice: 150000,
                        product: products[1],
                    },
                ],
            },
            // Crosses UTC midnight: 2026-11-30T18:30:00Z = 2026-12-01 01:30 VN -> TODAY!
            {
                id: 'ord-today-utc-cross',
                totalAmount: 300000,
                status: OrderStatus.PAID,
                createdAt: new Date('2026-11-30T18:30:00.000Z'),
                paidAt: new Date('2026-11-30T18:35:00.000Z'),
                livestreamId: 'stream-live-now',
                items: [
                    {
                        productId: 'prod-1',
                        quantity: 1,
                        unitPrice: 200000,
                        product: products[0],
                    },
                    {
                        productId: 'prod-2',
                        quantity: 1,
                        unitPrice: 100000,
                        product: products[1],
                    },
                ],
            },
            // Today PENDING
            {
                id: 'ord-today-pending',
                totalAmount: 120000,
                status: OrderStatus.PENDING,
                createdAt: new Date('2026-12-01T05:00:00.000Z'),
                paidAt: null,
                livestreamId: 'stream-live-now',
                items: [
                    {
                        productId: 'prod-3',
                        quantity: 1,
                        unitPrice: 120000,
                        product: products[2],
                    },
                ],
            },
            // Today CANCELLED
            {
                id: 'ord-today-cancelled',
                totalAmount: 80000,
                status: OrderStatus.CANCELLED,
                createdAt: new Date('2026-12-01T08:00:00.000Z'),
                paidAt: null,
                livestreamId: 'stream-live-now',
                items: [
                    {
                        productId: 'prod-4',
                        quantity: 1,
                        unitPrice: 80000,
                        product: products[3],
                    },
                ],
            },
        ];

        const livestreams = [
            {
                id: 'stream-ended-today',
                title: 'Flash Sale Trưa 01/12',
                status: LiveStatus.ENDED,
                startedAt: new Date('2026-12-01T04:00:00.000Z'), // 11:00 VN (Today)
                endedAt: new Date('2026-12-01T05:30:00.000Z'), // 90 mins
                orders: [
                    {
                        id: 'ord-s1',
                        totalAmount: 200000,
                        status: OrderStatus.PAID,
                        createdAt: new Date('2026-12-01T04:15:00.000Z'),
                    },
                ],
            },
            {
                id: 'stream-live-now',
                title: 'Live Tối Săn Deal',
                status: LiveStatus.LIVE,
                startedAt: new Date('2026-12-01T13:00:00.000Z'), // 20:00 VN -> 60 mins to now
                endedAt: null,
                orders: [
                    {
                        id: 'ord-today-utc-cross',
                        totalAmount: 300000,
                        status: OrderStatus.PAID,
                        createdAt: new Date('2026-11-30T18:30:00.000Z'),
                    },
                    {
                        id: 'ord-today-pending',
                        totalAmount: 120000,
                        status: OrderStatus.PENDING,
                        createdAt: new Date('2026-12-01T05:00:00.000Z'),
                    },
                    {
                        id: 'ord-today-cancelled',
                        totalAmount: 80000,
                        status: OrderStatus.CANCELLED,
                        createdAt: new Date('2026-12-01T08:00:00.000Z'),
                    },
                ],
            },
            {
                id: 'stream-ended-yesterday',
                title: 'Xả Kho Đầu Tuần',
                status: LiveStatus.ENDED,
                startedAt: new Date('2026-11-30T12:00:00.000Z'), // 19:00 VN (Yesterday)
                endedAt: new Date('2026-11-30T12:00:20.000Z'), // 20s -> min 1 min
                orders: [
                    {
                        id: 'ord-mon-late',
                        totalAmount: 150000,
                        status: OrderStatus.PAID,
                        createdAt: new Date('2026-11-30T16:30:00.000Z'),
                    },
                ],
            },
            {
                id: 'stream-idle',
                title: 'Phiên Nháp Chưa Phát',
                status: LiveStatus.IDLE,
                startedAt: null,
                endedAt: null,
                orders: [],
            },
        ];

        mockPrisma.order.findMany.mockResolvedValue(orders);
        mockPrisma.livestream.findMany.mockResolvedValue(livestreams);
        mockPrisma.product.findMany.mockResolvedValue(products);

        const result = await service.getSellerAnalytics('seller-1', 7, now);

        expect(result.rangeDays).toBe(7);
        expect(result.timezone).toBe('Asia/Ho_Chi_Minh');
        expect(result.generatedAt).toBe(now.toISOString());
        expect(result.periodStart).toBe('2026-11-25');
        expect(result.periodEnd).toBe('2026-12-01');

        expect(result.summary).toEqual({
            paidRevenue: 650000,
            previousPaidRevenue: 400000,
            revenueGrowthPercent: 62.5,
            pendingRevenue: 120000,
            cancelledRevenue: 80000,
            todayPaidRevenue: 300000,
            todayPendingRevenue: 120000,
            todayOrdersCount: 3,
            totalOrders: 5,
            paidOrders: 3,
            pendingOrders: 1,
            cancelledOrders: 1,
            conversionRate: 60,
            averageOrderValue: 216667,
            weekToDatePaidRevenue: 450000,
            dayOfWeekIndex: 2,
        });

        // 7 daily buckets zero-filled in chronological order
        expect(result.dailySeries).toHaveLength(7);
        expect(result.dailySeries.map((d) => d.date)).toEqual([
            '2026-11-25',
            '2026-11-26',
            '2026-11-27',
            '2026-11-28',
            '2026-11-29',
            '2026-11-30',
            '2026-12-01',
        ]);

        const sundayBucket = result.dailySeries.find((d) => d.date === '2026-11-29');
        expect(sundayBucket).toEqual({
            date: '2026-11-29',
            label: 'CN 29/11',
            shortLabel: '29/11',
            isToday: false,
            paidRevenue: 200000,
            pendingRevenue: 0,
            cancelledRevenue: 0,
            paidOrders: 1,
            pendingOrders: 0,
            cancelledOrders: 0,
        });

        const mondayBucket = result.dailySeries.find((d) => d.date === '2026-11-30');
        expect(mondayBucket).toEqual({
            date: '2026-11-30',
            label: 'T2 30/11',
            shortLabel: '30/11',
            isToday: false,
            paidRevenue: 150000,
            pendingRevenue: 0,
            cancelledRevenue: 0,
            paidOrders: 1,
            pendingOrders: 0,
            cancelledOrders: 0,
        });

        const todayBucket = result.dailySeries.find((d) => d.date === '2026-12-01');
        expect(todayBucket).toEqual({
            date: '2026-12-01',
            label: 'T3 01/12',
            shortLabel: '01/12',
            isToday: true,
            paidRevenue: 300000,
            pendingRevenue: 120000,
            cancelledRevenue: 80000,
            paidOrders: 1,
            pendingOrders: 1,
            cancelledOrders: 1,
        });

        // Livestream report: LIVE first, then startedAt desc
        expect(result.livestreamReport.map((s) => s.livestreamId)).toEqual([
            'stream-live-now',
            'stream-ended-today',
            'stream-ended-yesterday',
            'stream-idle',
        ]);
        expect(result.livestreamReport[0]).toEqual({
            livestreamId: 'stream-live-now',
            title: 'Live Tối Săn Deal',
            status: 'LIVE',
            startedAt: '2026-12-01T13:00:00.000Z',
            endedAt: null,
            durationMinutes: 60,
            isToday: true,
            totalOrders: 3,
            paidOrders: 1,
            pendingOrders: 1,
            cancelledOrders: 1,
            paidRevenue: 300000,
            pendingRevenue: 120000,
            conversionRate: 33.3,
        });
        expect(result.livestreamReport[1].isToday).toBe(true);
        expect(result.livestreamReport[1].durationMinutes).toBe(90);
        expect(result.livestreamReport[2].isToday).toBe(false);
        expect(result.livestreamReport[2].durationMinutes).toBe(1);
        expect(result.livestreamReport[3].durationMinutes).toBe(0);
        expect(result.livestreamReport[3].conversionRate).toBe(0);

        // Top products sorted by paidRevenue desc
        expect(result.topProducts).toEqual([
            {
                productId: 'prod-1',
                sku: 'SP01',
                name: 'Áo thun basic',
                imageUrl: 'https://cdn.example.com/sp01.jpg',
                price: 200000,
                currentStock: 3,
                unitsSold: 2,
                paidRevenue: 400000,
                revenueSharePercent: 61.5,
                ordersCount: 2,
                lowStockAlert: true,
            },
            {
                productId: 'prod-2',
                sku: 'SP02',
                name: 'Quần jean ống rộng',
                imageUrl: null,
                price: 150000,
                currentStock: 12,
                unitsSold: 2,
                paidRevenue: 250000,
                revenueSharePercent: 38.5,
                ordersCount: 2,
                lowStockAlert: false,
            },
        ]);

        // Slow products: stock > 0 with 0 PAID sold in current period, sorted by stock desc
        expect(result.slowProducts).toEqual([
            {
                productId: 'prod-3',
                sku: 'SP03',
                name: 'Váy midi hoa nhí',
                imageUrl: null,
                price: 120000,
                currentStock: 20,
                unitsSold: 0,
            },
            {
                productId: 'prod-4',
                sku: 'SP04',
                name: 'Mũ lưỡi trai',
                imageUrl: null,
                price: 80000,
                currentStock: 8,
                unitsSold: 0,
            },
        ]);
    });

    it('handles Sunday VN date correctly for dayOfWeekIndex = 7 and weekToDatePaidRevenue', async () => {
        const { service, mockPrisma } = createService();
        // 2026-12-06 20:00:00+07:00 (Sunday -> dayOfWeekIndex = 7)
        const now = new Date('2026-12-06T13:00:00.000Z');

        mockPrisma.order.findMany.mockResolvedValue([
            // Previous Sunday 2026-11-29 23:00 VN -> NOT in WTD
            {
                id: 'ord-last-sun',
                totalAmount: 500000,
                status: OrderStatus.PAID,
                createdAt: new Date('2026-11-29T16:00:00.000Z'),
                paidAt: new Date('2026-11-29T16:05:00.000Z'),
                livestreamId: 's1',
                items: [],
            },
            // Monday 2026-11-30 00:05 VN -> IN WTD
            {
                id: 'ord-this-mon',
                totalAmount: 100000,
                status: OrderStatus.PAID,
                createdAt: new Date('2026-11-29T17:05:00.000Z'),
                paidAt: new Date('2026-11-29T17:10:00.000Z'),
                livestreamId: 's1',
                items: [],
            },
            // Sunday 2026-12-06 10:00 VN -> IN WTD & Today
            {
                id: 'ord-this-sun',
                totalAmount: 250000,
                status: OrderStatus.PAID,
                createdAt: new Date('2026-12-06T03:00:00.000Z'),
                paidAt: new Date('2026-12-06T03:02:00.000Z'),
                livestreamId: 's1',
                items: [],
            },
        ]);
        mockPrisma.livestream.findMany.mockResolvedValue([]);
        mockPrisma.product.findMany.mockResolvedValue([]);

        const result = await service.getSellerAnalytics('seller-1', 7, now);

        expect(result.summary.dayOfWeekIndex).toBe(7);
        expect(result.summary.weekToDatePaidRevenue).toBe(350000);
        expect(result.summary.todayPaidRevenue).toBe(250000);
        expect(result.summary.previousPaidRevenue).toBe(500000);
        expect(result.summary.revenueGrowthPercent).toBe(-30);
        expect(result.dailySeries[6].label).toBe('CN 06/12');
        expect(result.dailySeries[6].isToday).toBe(true);
    });

    it('returns revenueGrowthPercent = null when previousPaidRevenue is 0 even if current paidRevenue > 0', async () => {
        const { service, mockPrisma } = createService();
        const now = new Date('2026-12-01T14:00:00.000Z');

        mockPrisma.order.findMany.mockResolvedValue([
            {
                id: 'ord-current-only',
                totalAmount: 250000,
                status: OrderStatus.PAID,
                createdAt: new Date('2026-12-01T06:00:00.000Z'),
                paidAt: new Date('2026-12-01T06:05:00.000Z'),
                livestreamId: 's1',
                items: [],
            },
        ]);
        mockPrisma.livestream.findMany.mockResolvedValue([]);
        mockPrisma.product.findMany.mockResolvedValue([]);

        const result = await service.getSellerAnalytics('seller-1', 7, now);

        expect(result.summary.paidRevenue).toBe(250000);
        expect(result.summary.previousPaidRevenue).toBe(0);
        expect(result.summary.revenueGrowthPercent).toBeNull();
    });

    it('handles empty shop cleanly without NaN or Infinity across 14 and 30 day windows', async () => {
        const { service, mockPrisma } = createService();
        const now = new Date('2026-12-01T14:00:00.000Z');

        mockPrisma.order.findMany.mockResolvedValue([]);
        mockPrisma.livestream.findMany.mockResolvedValue([]);
        mockPrisma.product.findMany.mockResolvedValue([]);

        const result14 = await service.getSellerAnalytics('seller-empty', 14, now);
        expect(result14.rangeDays).toBe(14);
        expect(result14.dailySeries).toHaveLength(14);
        expect(result14.periodStart).toBe('2026-11-18');
        expect(result14.periodEnd).toBe('2026-12-01');
        expect(result14.summary).toEqual({
            paidRevenue: 0,
            previousPaidRevenue: 0,
            revenueGrowthPercent: null,
            pendingRevenue: 0,
            cancelledRevenue: 0,
            todayPaidRevenue: 0,
            todayPendingRevenue: 0,
            todayOrdersCount: 0,
            totalOrders: 0,
            paidOrders: 0,
            pendingOrders: 0,
            cancelledOrders: 0,
            conversionRate: 0,
            averageOrderValue: 0,
            weekToDatePaidRevenue: 0,
            dayOfWeekIndex: 2,
        });
        expect(result14.livestreamReport).toEqual([]);
        expect(result14.topProducts).toEqual([]);
        expect(result14.slowProducts).toEqual([]);

        // Assert no NaN or Infinity anywhere in serialized output
        const numericValues = Object.values(result14.summary).filter(
            (v): v is number => typeof v === 'number',
        );
        for (const value of numericValues) {
            expect(Number.isFinite(value)).toBe(true);
        }

        const result30 = await service.getSellerAnalytics('seller-empty', 30, now);
        expect(result30.rangeDays).toBe(30);
        expect(result30.dailySeries).toHaveLength(30);
        expect(result30.periodStart).toBe('2026-11-02');
        expect(result30.periodEnd).toBe('2026-12-01');
    });

    it('caps livestreamReport at 12 rows and topProducts/slowProducts at 10 rows', async () => {
        const { service, mockPrisma } = createService();
        const now = new Date('2026-12-01T14:00:00.000Z');

        const manyProducts = Array.from({ length: 15 }, (_, idx) => ({
            id: `prod-${idx + 1}`,
            sku: `SP${String(idx + 1).padStart(2, '0')}`,
            name: `Sản phẩm ${idx + 1}`,
            imageUrl: null,
            price: 100000,
            stock: idx + 1,
        }));

        const manyStreams = Array.from({ length: 15 }, (_, idx) => ({
            id: `stream-${idx + 1}`,
            title: `Phiên ${idx + 1}`,
            status: LiveStatus.ENDED,
            startedAt: new Date(now.getTime() - (idx + 1) * 3600 * 1000),
            endedAt: new Date(now.getTime() - idx * 3600 * 1000),
            orders: [],
        }));

        mockPrisma.order.findMany.mockResolvedValue([]);
        mockPrisma.livestream.findMany.mockResolvedValue(manyStreams);
        mockPrisma.product.findMany.mockResolvedValue(manyProducts);

        const result = await service.getSellerAnalytics('seller-1', 7, now);

        expect(result.livestreamReport).toHaveLength(12);
        expect(result.slowProducts).toHaveLength(10);
        expect(result.slowProducts[0].currentStock).toBe(15);
        expect(result.slowProducts[9].currentStock).toBe(6);
    });

    describe('GetSellerAnalyticsQueryDto validation', () => {
        it('defaults days to 7 when omitted and accepts 7, 14, 30', async () => {
            const omitted = plainToInstance(GetSellerAnalyticsQueryDto, {});
            expect(await validate(omitted)).toHaveLength(0);
            expect(omitted.days).toBe(7);

            for (const validDay of ['7', '14', '30']) {
                const dto = plainToInstance(GetSellerAnalyticsQueryDto, {
                    days: validDay,
                });
                expect(await validate(dto)).toHaveLength(0);
                expect(dto.days).toBe(Number(validDay));
            }
        });

        it('rejects unsupported days values with Vietnamese validation message', async () => {
            const invalid = plainToInstance(GetSellerAnalyticsQueryDto, {
                days: '15',
            });
            const errors = await validate(invalid);
            expect(errors).toHaveLength(1);
            expect(errors[0].constraints?.isIn).toBe(
                'Kỳ báo cáo chỉ hỗ trợ 7, 14 hoặc 30 ngày',
            );
        });
    });
});
