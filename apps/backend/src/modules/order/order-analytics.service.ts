import { Injectable } from '@nestjs/common';
import { LiveStatus, OrderStatus } from '@prisma/client';
import { PrismaService } from '../../core/prisma/prisma.service';
import type { AnalyticsRangeDays } from './dto/get-seller-analytics-query.dto';

export type { AnalyticsRangeDays };

export interface SellerAnalyticsSummary {
    paidRevenue: number;
    previousPaidRevenue: number;
    revenueGrowthPercent: number | null;
    pendingRevenue: number;
    cancelledRevenue: number;
    todayPaidRevenue: number;
    todayPendingRevenue: number;
    todayOrdersCount: number;
    totalOrders: number;
    paidOrders: number;
    pendingOrders: number;
    cancelledOrders: number;
    conversionRate: number;
    averageOrderValue: number;
    weekToDatePaidRevenue: number;
    dayOfWeekIndex: number;
}

export interface SellerAnalyticsDailyPoint {
    date: string;
    label: string;
    shortLabel: string;
    isToday: boolean;
    paidRevenue: number;
    pendingRevenue: number;
    cancelledRevenue: number;
    paidOrders: number;
    pendingOrders: number;
    cancelledOrders: number;
}

export interface SellerAnalyticsLivestreamItem {
    livestreamId: string;
    title: string;
    status: 'IDLE' | 'LIVE' | 'ENDED';
    startedAt: string | null;
    endedAt: string | null;
    durationMinutes: number;
    isToday: boolean;
    totalOrders: number;
    paidOrders: number;
    pendingOrders: number;
    cancelledOrders: number;
    paidRevenue: number;
    pendingRevenue: number;
    conversionRate: number;
}

export interface SellerAnalyticsTopProduct {
    productId: string;
    sku: string;
    name: string;
    imageUrl: string | null;
    price: number;
    currentStock: number;
    unitsSold: number;
    paidRevenue: number;
    revenueSharePercent: number;
    ordersCount: number;
    lowStockAlert: boolean;
}

export interface SellerAnalyticsSlowProduct {
    productId: string;
    sku: string;
    name: string;
    imageUrl: string | null;
    price: number;
    currentStock: number;
    unitsSold: number;
}

export interface SellerAnalyticsResponse {
    rangeDays: AnalyticsRangeDays;
    timezone: 'Asia/Ho_Chi_Minh';
    generatedAt: string;
    periodStart: string;
    periodEnd: string;
    summary: SellerAnalyticsSummary;
    dailySeries: SellerAnalyticsDailyPoint[];
    livestreamReport: SellerAnalyticsLivestreamItem[];
    topProducts: SellerAnalyticsTopProduct[];
    slowProducts: SellerAnalyticsSlowProduct[];
}

const VN_TIMEZONE = 'Asia/Ho_Chi_Minh' as const;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const VN_WEEKDAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'] as const;
const LOW_STOCK_THRESHOLD = 5;
const MAX_LIVESTREAM_ROWS = 12;
const MAX_PRODUCT_ROWS = 10;

interface VnDateParts {
    year: number;
    month: number;
    day: number;
    utcDay: number;
}

function getVnDateParts(date: Date): VnDateParts {
    const shifted = new Date(date.getTime() + VN_OFFSET_MS);
    return {
        year: shifted.getUTCFullYear(),
        month: shifted.getUTCMonth() + 1,
        day: shifted.getUTCDate(),
        utcDay: shifted.getUTCDay(),
    };
}

function formatVnDateKey(date: Date): string {
    const { year, month, day } = getVnDateParts(date);
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getVnStartOfDayUtc(date: Date): Date {
    const { year, month, day } = getVnDateParts(date);
    return new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0) - VN_OFFSET_MS);
}

function formatVnDayLabels(date: Date): {
    date: string;
    label: string;
    shortLabel: string;
} {
    const { year, month, day, utcDay } = getVnDateParts(date);
    const dd = String(day).padStart(2, '0');
    const mm = String(month).padStart(2, '0');
    const shortLabel = `${dd}/${mm}`;
    return {
        date: `${year}-${mm}-${dd}`,
        shortLabel,
        label: `${VN_WEEKDAY_LABELS[utcDay]} ${shortLabel}`,
    };
}

function roundOneDecimal(value: number): number {
    if (!Number.isFinite(value)) {
        return 0;
    }
    const rounded = Math.round(value * 10) / 10;
    return Object.is(rounded, -0) ? 0 : rounded;
}

@Injectable()
export class OrderAnalyticsService {
    constructor(private readonly prisma: PrismaService) { }

    async getSellerAnalytics(
        sellerId: string,
        days: AnalyticsRangeDays = 7,
        now: Date = new Date(),
    ): Promise<SellerAnalyticsResponse> {
        const rangeDays: AnalyticsRangeDays = days === 14 || days === 30 ? days : 7;
        const nowMs = now.getTime();
        const todayParts = getVnDateParts(now);
        const dayOfWeekIndex = todayParts.utcDay === 0 ? 7 : todayParts.utcDay;

        const todayStartUtc = getVnStartOfDayUtc(now);
        const todayStartMs = todayStartUtc.getTime();
        const todayDateKey = formatVnDateKey(now);

        const currentPeriodStartUtc = new Date(todayStartMs - (rangeDays - 1) * DAY_MS);
        const currentPeriodStartMs = currentPeriodStartUtc.getTime();

        const previousPeriodStartUtc = new Date(currentPeriodStartMs - rangeDays * DAY_MS);
        const previousPeriodStartMs = previousPeriodStartUtc.getTime();

        const weekStartUtc = new Date(todayStartMs - (dayOfWeekIndex - 1) * DAY_MS);
        const weekStartMs = weekStartUtc.getTime();

        const earliestNeededDate = new Date(
            Math.min(previousPeriodStartMs, weekStartMs),
        );

        const periodStart = formatVnDateKey(currentPeriodStartUtc);
        const periodEnd = todayDateKey;

        const [orders, livestreams, products] = await Promise.all([
            this.prisma.order.findMany({
                where: {
                    livestream: { sellerId },
                    createdAt: {
                        gte: earliestNeededDate,
                        lte: now,
                    },
                },
                select: {
                    id: true,
                    totalAmount: true,
                    status: true,
                    createdAt: true,
                    paidAt: true,
                    livestreamId: true,
                    items: {
                        select: {
                            productId: true,
                            quantity: true,
                            unitPrice: true,
                            product: {
                                select: {
                                    id: true,
                                    sku: true,
                                    name: true,
                                    imageUrl: true,
                                    price: true,
                                    stock: true,
                                },
                            },
                        },
                    },
                },
            }),
            this.prisma.livestream.findMany({
                where: { sellerId },
                orderBy: [{ startedAt: { sort: 'desc', nulls: 'last' } }],
                take: 20,
                select: {
                    id: true,
                    title: true,
                    status: true,
                    startedAt: true,
                    endedAt: true,
                    orders: {
                        select: {
                            id: true,
                            totalAmount: true,
                            status: true,
                            createdAt: true,
                        },
                    },
                },
            }),
            this.prisma.product.findMany({
                where: { sellerId },
                select: {
                    id: true,
                    sku: true,
                    name: true,
                    imageUrl: true,
                    price: true,
                    stock: true,
                },
            }),
        ]);

        const productMap = new Map(products.map((product) => [product.id, product]));

        const dailySeries: SellerAnalyticsDailyPoint[] = [];
        const dailyMap = new Map<string, SellerAnalyticsDailyPoint>();
        for (let offset = 0; offset < rangeDays; offset += 1) {
            const slotDate = new Date(currentPeriodStartMs + offset * DAY_MS);
            const labels = formatVnDayLabels(slotDate);
            const point: SellerAnalyticsDailyPoint = {
                date: labels.date,
                label: labels.label,
                shortLabel: labels.shortLabel,
                isToday: labels.date === todayDateKey,
                paidRevenue: 0,
                pendingRevenue: 0,
                cancelledRevenue: 0,
                paidOrders: 0,
                pendingOrders: 0,
                cancelledOrders: 0,
            };
            dailySeries.push(point);
            dailyMap.set(point.date, point);
        }

        let paidRevenue = 0;
        let previousPaidRevenue = 0;
        let pendingRevenue = 0;
        let cancelledRevenue = 0;
        let todayPaidRevenue = 0;
        let todayPendingRevenue = 0;
        let todayOrdersCount = 0;
        let totalOrders = 0;
        let paidOrders = 0;
        let pendingOrders = 0;
        let cancelledOrders = 0;
        let weekToDatePaidRevenue = 0;

        interface ProductAggregate {
            productId: string;
            sku: string;
            name: string;
            imageUrl: string | null;
            price: number;
            currentStock: number;
            unitsSold: number;
            paidRevenue: number;
            orderIds: Set<string>;
        }

        const productAggMap = new Map<string, ProductAggregate>();
        const fallbackOrdersByLivestream = new Map<
            string,
            Array<{ totalAmount: number; status: OrderStatus; createdAt?: Date }>
        >();

        for (const order of orders) {
            const createdAt =
                order.createdAt instanceof Date
                    ? order.createdAt
                    : new Date(order.createdAt);
            const createdMs = createdAt.getTime();
            if (!Number.isFinite(createdMs) || createdMs > nowMs) {
                continue;
            }

            const amount = Number(order.totalAmount) || 0;

            if (order.livestreamId) {
                const list = fallbackOrdersByLivestream.get(order.livestreamId) ?? [];
                list.push({
                    totalAmount: amount,
                    status: order.status,
                    createdAt,
                });
                fallbackOrdersByLivestream.set(order.livestreamId, list);
            }

            if (order.status === OrderStatus.PAID && createdMs >= weekStartMs) {
                weekToDatePaidRevenue += amount;
            }

            if (createdMs >= previousPeriodStartMs && createdMs < currentPeriodStartMs) {
                if (order.status === OrderStatus.PAID) {
                    previousPaidRevenue += amount;
                }
                continue;
            }

            if (createdMs < currentPeriodStartMs) {
                continue;
            }

            totalOrders += 1;
            const isOrderToday = createdMs >= todayStartMs;
            if (isOrderToday) {
                todayOrdersCount += 1;
            }

            const dateKey = formatVnDateKey(createdAt);
            const bucket = dailyMap.get(dateKey);

            if (order.status === OrderStatus.PAID) {
                paidRevenue += amount;
                paidOrders += 1;
                if (isOrderToday) {
                    todayPaidRevenue += amount;
                }
                if (bucket) {
                    bucket.paidRevenue += amount;
                    bucket.paidOrders += 1;
                }

                for (const item of order.items ?? []) {
                    const qty = Number(item.quantity) || 0;
                    if (qty <= 0) {
                        continue;
                    }
                    const unitPrice = Number(item.unitPrice) || 0;
                    const lineRevenue = qty * unitPrice;
                    const catalogProduct =
                        productMap.get(item.productId) ?? item.product;

                    let entry = productAggMap.get(item.productId);
                    if (!entry) {
                        entry = {
                            productId: item.productId,
                            sku: catalogProduct?.sku ?? 'N/A',
                            name: catalogProduct?.name ?? 'Sản phẩm',
                            imageUrl: catalogProduct?.imageUrl ?? null,
                            price: catalogProduct?.price ?? unitPrice,
                            currentStock: catalogProduct?.stock ?? 0,
                            unitsSold: 0,
                            paidRevenue: 0,
                            orderIds: new Set<string>(),
                        };
                        productAggMap.set(item.productId, entry);
                    }

                    entry.unitsSold += qty;
                    entry.paidRevenue += lineRevenue;
                    entry.orderIds.add(order.id);
                }
            } else if (order.status === OrderStatus.PENDING) {
                pendingRevenue += amount;
                pendingOrders += 1;
                if (isOrderToday) {
                    todayPendingRevenue += amount;
                }
                if (bucket) {
                    bucket.pendingRevenue += amount;
                    bucket.pendingOrders += 1;
                }
            } else if (order.status === OrderStatus.CANCELLED) {
                cancelledRevenue += amount;
                cancelledOrders += 1;
                if (bucket) {
                    bucket.cancelledRevenue += amount;
                    bucket.cancelledOrders += 1;
                }
            }
        }

        const revenueGrowthPercent =
            previousPaidRevenue === 0
                ? null
                : roundOneDecimal(
                      ((paidRevenue - previousPaidRevenue) / previousPaidRevenue) * 100,
                  );

        const conversionRate =
            totalOrders === 0
                ? 0
                : roundOneDecimal((paidOrders / totalOrders) * 100);

        const averageOrderValue =
            paidOrders === 0 ? 0 : Math.round(paidRevenue / paidOrders);

        const topProducts: SellerAnalyticsTopProduct[] = Array.from(
            productAggMap.values(),
        )
            .sort((a, b) => {
                if (b.paidRevenue !== a.paidRevenue) {
                    return b.paidRevenue - a.paidRevenue;
                }
                if (b.unitsSold !== a.unitsSold) {
                    return b.unitsSold - a.unitsSold;
                }
                return a.sku.localeCompare(b.sku);
            })
            .slice(0, MAX_PRODUCT_ROWS)
            .map((entry) => ({
                productId: entry.productId,
                sku: entry.sku,
                name: entry.name,
                imageUrl: entry.imageUrl,
                price: entry.price,
                currentStock: entry.currentStock,
                unitsSold: entry.unitsSold,
                paidRevenue: entry.paidRevenue,
                revenueSharePercent:
                    paidRevenue > 0
                        ? roundOneDecimal((entry.paidRevenue / paidRevenue) * 100)
                        : 0,
                ordersCount: entry.orderIds.size,
                lowStockAlert:
                    entry.unitsSold > 0 && entry.currentStock <= LOW_STOCK_THRESHOLD,
            }));

        const slowProducts: SellerAnalyticsSlowProduct[] = products
            .filter((product) => product.stock > 0 && !productAggMap.has(product.id))
            .sort((a, b) => {
                if (b.stock !== a.stock) {
                    return b.stock - a.stock;
                }
                if (b.price !== a.price) {
                    return b.price - a.price;
                }
                return a.sku.localeCompare(b.sku);
            })
            .slice(0, MAX_PRODUCT_ROWS)
            .map((product) => ({
                productId: product.id,
                sku: product.sku,
                name: product.name,
                imageUrl: product.imageUrl ?? null,
                price: product.price,
                currentStock: product.stock,
                unitsSold: 0,
            }));

        const livestreamReport: SellerAnalyticsLivestreamItem[] = [...livestreams]
            .sort((a, b) => {
                const aLive = a.status === LiveStatus.LIVE ? 1 : 0;
                const bLive = b.status === LiveStatus.LIVE ? 1 : 0;
                if (aLive !== bLive) {
                    return bLive - aLive;
                }
                const aStart = a.startedAt ? new Date(a.startedAt).getTime() : -1;
                const bStart = b.startedAt ? new Date(b.startedAt).getTime() : -1;
                return bStart - aStart;
            })
            .slice(0, MAX_LIVESTREAM_ROWS)
            .map((stream) => {
                const startedAt = stream.startedAt ? new Date(stream.startedAt) : null;
                const endedAt = stream.endedAt ? new Date(stream.endedAt) : null;
                const streamOrders = Array.isArray(stream.orders)
                    ? stream.orders
                    : (fallbackOrdersByLivestream.get(stream.id) ?? []);

                let streamTotalOrders = 0;
                let streamPaidOrders = 0;
                let streamPendingOrders = 0;
                let streamCancelledOrders = 0;
                let streamPaidRevenue = 0;
                let streamPendingRevenue = 0;

                for (const order of streamOrders) {
                    if (order.createdAt) {
                        const orderCreatedMs = new Date(order.createdAt).getTime();
                        if (Number.isFinite(orderCreatedMs) && orderCreatedMs > nowMs) {
                            continue;
                        }
                    }
                    const amount = Number(order.totalAmount) || 0;
                    streamTotalOrders += 1;
                    if (order.status === OrderStatus.PAID) {
                        streamPaidOrders += 1;
                        streamPaidRevenue += amount;
                    } else if (order.status === OrderStatus.PENDING) {
                        streamPendingOrders += 1;
                        streamPendingRevenue += amount;
                    } else if (order.status === OrderStatus.CANCELLED) {
                        streamCancelledOrders += 1;
                    }
                }

                const durationMinutes = startedAt
                    ? Math.max(
                          1,
                          Math.round(
                              Math.max(
                                  0,
                                  (endedAt ? endedAt.getTime() : nowMs) -
                                      startedAt.getTime(),
                              ) / MINUTE_MS,
                          ),
                      )
                    : 0;

                const isToday =
                    stream.status === LiveStatus.LIVE ||
                    (startedAt !== null && formatVnDateKey(startedAt) === todayDateKey);

                return {
                    livestreamId: stream.id,
                    title: stream.title,
                    status: stream.status,
                    startedAt: startedAt ? startedAt.toISOString() : null,
                    endedAt: endedAt ? endedAt.toISOString() : null,
                    durationMinutes,
                    isToday,
                    totalOrders: streamTotalOrders,
                    paidOrders: streamPaidOrders,
                    pendingOrders: streamPendingOrders,
                    cancelledOrders: streamCancelledOrders,
                    paidRevenue: streamPaidRevenue,
                    pendingRevenue: streamPendingRevenue,
                    conversionRate:
                        streamTotalOrders > 0
                            ? roundOneDecimal(
                                  (streamPaidOrders / streamTotalOrders) * 100,
                              )
                            : 0,
                };
            });

        return {
            rangeDays,
            timezone: VN_TIMEZONE,
            generatedAt: now.toISOString(),
            periodStart,
            periodEnd,
            summary: {
                paidRevenue,
                previousPaidRevenue,
                revenueGrowthPercent,
                pendingRevenue,
                cancelledRevenue,
                todayPaidRevenue,
                todayPendingRevenue,
                todayOrdersCount,
                totalOrders,
                paidOrders,
                pendingOrders,
                cancelledOrders,
                conversionRate,
                averageOrderValue,
                weekToDatePaidRevenue,
                dayOfWeekIndex,
            },
            dailySeries,
            livestreamReport,
            topProducts,
            slowProducts,
        };
    }
}
