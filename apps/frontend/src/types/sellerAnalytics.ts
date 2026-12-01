export type AnalyticsRangeDays = 7 | 14 | 30;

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
  dayOfWeekIndex: number; // 1 (Mon) .. 7 (Sun)
}

export interface DailyRevenuePoint {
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

export interface LivestreamRevenueRow {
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

export interface TopProductPerformance {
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

export interface SlowProductItem {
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
  dailySeries: DailyRevenuePoint[];
  livestreamReport: LivestreamRevenueRow[];
  topProducts: TopProductPerformance[];
  slowProducts: SlowProductItem[];
}
