import React, { useMemo, useRef, useState } from 'react';
import {
  Box,
  Chip,
  Divider,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import BarChartOutlinedIcon from '@mui/icons-material/BarChartOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import { surfaceTokens } from '../../theme';
import type {
  AnalyticsRangeDays,
  DailyRevenuePoint,
  SellerAnalyticsSummary,
} from '../../types/sellerAnalytics';

interface RevenueWeeklyChartProps {
  dailySeries: DailyRevenuePoint[];
  summary: SellerAnalyticsSummary;
  rangeDays: AnalyticsRangeDays;
}

const SVG_WIDTH = 720;
const SVG_HEIGHT = 276;
const PADDING = { top: 20, right: 16, bottom: 42, left: 62 } as const;
const PLOT_WIDTH = SVG_WIDTH - PADDING.left - PADDING.right;
const PLOT_HEIGHT = SVG_HEIGHT - PADDING.top - PADDING.bottom;
const Y_TICK_COUNT = 4;

const formatVnd = (value: number): string =>
  `${Math.round(value).toLocaleString('vi-VN')} ₫`;

const formatCompactVnd = (value: number): string => {
  if (value <= 0) return '0';
  if (value >= 1_000_000_000) {
    const billions = value / 1_000_000_000;
    return `${Number(billions.toFixed(1))}tỷ`;
  }
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    return `${Number(millions.toFixed(1))}tr`;
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}k`;
  }
  return String(Math.round(value));
};

const computeNiceMax = (rawMax: number): number => {
  if (rawMax <= 0) return 1_000_000;
  const rawStep = rawMax / Y_TICK_COUNT;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const normalized = rawStep / magnitude;
  let niceNormalized = 1;
  if (normalized <= 1) niceNormalized = 1;
  else if (normalized <= 2) niceNormalized = 2;
  else if (normalized <= 2.5) niceNormalized = 2.5;
  else if (normalized <= 5) niceNormalized = 5;
  else niceNormalized = 10;

  return niceNormalized * magnitude * Y_TICK_COUNT;
};

const pickDefaultPoint = (
  series: DailyRevenuePoint[],
): DailyRevenuePoint | null => {
  if (series.length === 0) return null;
  const todayPoint = series.find((point) => point.isToday);
  if (
    todayPoint &&
    (todayPoint.paidRevenue > 0 || todayPoint.pendingRevenue > 0)
  ) {
    return todayPoint;
  }

  let bestPoint = todayPoint ?? series[series.length - 1];
  let bestRevenue =
    bestPoint.paidRevenue + bestPoint.pendingRevenue;
  for (const point of series) {
    const total = point.paidRevenue + point.pendingRevenue;
    if (total > bestRevenue) {
      bestRevenue = total;
      bestPoint = point;
    }
  }
  return bestPoint;
};

export const RevenueWeeklyChart: React.FC<RevenueWeeklyChartProps> = ({
  dailySeries,
  summary,
  rangeDays,
}) => {
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const barRefs = useRef<Array<SVGGElement | null>>([]);

  const activePoint = useMemo(() => {
    if (selectedDate) {
      const matched = dailySeries.find((point) => point.date === selectedDate);
      if (matched) return matched;
    }
    return pickDefaultPoint(dailySeries);
  }, [dailySeries, selectedDate]);

  const { maxRevenue, niceMax, yTicks, hasAnyRevenue, hasTodayInSeries } =
    useMemo(() => {
      let peak = 0;
      let hasToday = false;
      for (const point of dailySeries) {
        if (point.isToday) hasToday = true;
        if (point.paidRevenue > peak) peak = point.paidRevenue;
        if (point.pendingRevenue > peak) peak = point.pendingRevenue;
      }
      const ceiling = computeNiceMax(peak);
      const ticks = Array.from({ length: Y_TICK_COUNT + 1 }, (_, index) => {
        const value = (ceiling / Y_TICK_COUNT) * index;
        const y = PADDING.top + PLOT_HEIGHT - (value / ceiling) * PLOT_HEIGHT;
        return { value, y };
      });
      return {
        maxRevenue: peak,
        niceMax: ceiling,
        yTicks: ticks,
        hasAnyRevenue: peak > 0,
        hasTodayInSeries: hasToday,
      };
    }, [dailySeries]);

  const count = dailySeries.length;
  const slotWidth = count > 0 ? PLOT_WIDTH / count : PLOT_WIDTH;
  const barGap = count <= 7 ? 4 : count <= 14 ? 3 : 2;
  const maxBarWidth = count <= 7 ? 20 : count <= 14 ? 13 : 7;
  const barWidth = Math.max(
    4,
    Math.min(maxBarWidth, Math.floor((slotWidth - barGap - 8) / 2)),
  );
  const labelStep = count <= 7 ? 1 : count <= 14 ? 2 : 5;

  const totalOrders = summary.totalOrders;
  const paidOrderPct =
    totalOrders > 0 ? (summary.paidOrders / totalOrders) * 100 : 0;
  const pendingOrderPct =
    totalOrders > 0 ? (summary.pendingOrders / totalOrders) * 100 : 0;
  const cancelledOrderPct =
    totalOrders > 0 ? (summary.cancelledOrders / totalOrders) * 100 : 0;

  const funnelRows = [
    {
      key: 'paid',
      label: 'Đã thanh toán',
      count: summary.paidOrders,
      percent: paidOrderPct,
      revenue: summary.paidRevenue,
      dotColor: surfaceTokens.successMain,
      valueColor: surfaceTokens.successMain,
    },
    {
      key: 'pending',
      label: 'Chờ VietQR',
      count: summary.pendingOrders,
      percent: pendingOrderPct,
      revenue: summary.pendingRevenue,
      dotColor: surfaceTokens.warningMain,
      valueColor: surfaceTokens.warningMain,
    },
    {
      key: 'cancelled',
      label: 'Đã hủy / Hết hạn',
      count: summary.cancelledOrders,
      percent: cancelledOrderPct,
      revenue: summary.cancelledRevenue,
      dotColor: surfaceTokens.liveRed,
      valueColor: surfaceTokens.textSecondary,
    },
  ];

  const handleBarKeyDown = (
    event: React.KeyboardEvent<SVGGElement>,
    index: number,
  ) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setSelectedDate(dailySeries[index].date);
    } else if (event.key === 'ArrowRight' && index < dailySeries.length - 1) {
      event.preventDefault();
      setSelectedDate(dailySeries[index + 1].date);
      barRefs.current[index + 1]?.focus();
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      setSelectedDate(dailySeries[index - 1].date);
      barRefs.current[index - 1]?.focus();
    }
  };

  return (
    <Paper
      variant="outlined"
      sx={{
        p: { xs: 2, sm: 3 },
        borderRadius: 3,
        bgcolor: 'background.paper',
      }}
    >
      <Grid container spacing={3}>
        {/* Left: Grouped Bar Chart */}
        <Grid size={{ xs: 12, lg: 8 }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{
              justifyContent: 'space-between',
              alignItems: { xs: 'flex-start', sm: 'center' },
              mb: 2,
            }}
          >
            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
              <Box
                sx={{
                  width: 38,
                  height: 38,
                  borderRadius: 2,
                  bgcolor: surfaceTokens.primarySoft,
                  color: surfaceTokens.primaryMain,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <BarChartOutlinedIcon fontSize="small" />
              </Box>
              <Box>
                <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
                  Biểu đồ doanh thu {rangeDays} ngày
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Di chuột hoặc dùng phím Tab vào từng cột ngày để xem chi tiết
                </Typography>
              </Box>
            </Stack>

            {/* Color + Text Legend */}
            <Stack
              direction="row"
              spacing={2}
              sx={{ flexWrap: 'wrap', rowGap: 0.75, alignItems: 'center' }}
            >
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                <Box
                  aria-hidden="true"
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: 0.75,
                    bgcolor: surfaceTokens.successMain,
                    flexShrink: 0,
                  }}
                />
                <Typography
                  variant="caption"
                  sx={{ fontWeight: 600, color: 'text.secondary' }}
                >
                  Thực nhận (PAID)
                </Typography>
              </Stack>
              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                <Box
                  aria-hidden="true"
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: 0.75,
                    bgcolor: surfaceTokens.warningMain,
                    flexShrink: 0,
                  }}
                />
                <Typography
                  variant="caption"
                  sx={{ fontWeight: 600, color: 'text.secondary' }}
                >
                  Chờ thanh toán
                </Typography>
              </Stack>
              {hasTodayInSeries && (
                <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                  <Box
                    aria-hidden="true"
                    sx={{
                      width: 10,
                      height: 10,
                      borderRadius: 0.75,
                      bgcolor: surfaceTokens.primarySoft,
                      border: `1px solid ${surfaceTokens.primaryMain}`,
                      flexShrink: 0,
                    }}
                  />
                  <Typography
                    variant="caption"
                    sx={{ fontWeight: 600, color: 'text.secondary' }}
                  >
                    Hôm nay
                  </Typography>
                </Stack>
              )}
            </Stack>
          </Stack>

          {/* Detail Inspection Strip (Reserved Height — Zero CLS) */}
          <Box
            aria-live="polite"
            sx={{
              p: 1.5,
              mb: 2,
              borderRadius: 2,
              bgcolor: surfaceTokens.pageBg,
              border: `1px solid ${surfaceTokens.borderSubtle}`,
              minHeight: 58,
              display: 'flex',
              flexDirection: { xs: 'column', sm: 'row' },
              alignItems: { xs: 'flex-start', sm: 'center' },
              justifyContent: 'space-between',
              gap: 1.25,
            }}
          >
            {activePoint ? (
              <>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                  <Typography
                    variant="body2"
                    sx={{ fontWeight: 700, color: 'text.primary' }}
                  >
                    {activePoint.label}
                  </Typography>
                  {activePoint.isToday && (
                    <Chip
                      label="Hôm nay"
                      size="small"
                      sx={{
                        height: 22,
                        fontSize: '0.75rem',
                        bgcolor: surfaceTokens.primarySoft,
                        color: surfaceTokens.primaryMain,
                      }}
                    />
                  )}
                </Stack>

                <Stack
                  direction="row"
                  spacing={{ xs: 1.5, sm: 2.5 }}
                  sx={{ flexWrap: 'wrap', rowGap: 0.5, alignItems: 'center' }}
                >
                  <Box>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: 'block', lineHeight: 1.2 }}
                    >
                      Thực nhận (PAID)
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 800,
                        color: surfaceTokens.successMain,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {formatVnd(activePoint.paidRevenue)}
                    </Typography>
                  </Box>

                  <Box>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: 'block', lineHeight: 1.2 }}
                    >
                      Chờ thanh toán
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 700,
                        color: surfaceTokens.warningMain,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {formatVnd(activePoint.pendingRevenue)}
                    </Typography>
                  </Box>

                  <Box>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ display: 'block', lineHeight: 1.2 }}
                    >
                      Số đơn (TT / Chờ / Hủy)
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 700,
                        color: 'text.primary',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {activePoint.paidOrders} / {activePoint.pendingOrders} /{' '}
                      {activePoint.cancelledOrders}
                    </Typography>
                  </Box>
                </Stack>
              </>
            ) : (
              <Typography variant="body2" color="text.secondary">
                Chưa có dữ liệu theo ngày trong khoảng thời gian này.
              </Typography>
            )}
          </Box>

          {/* Responsive Custom SVG Grouped Bar Chart */}
          <Box sx={{ width: '100%', overflow: 'hidden' }}>
            <svg
              viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
              width="100%"
              role="group"
              aria-label={`Biểu đồ cột doanh thu ${rangeDays} ngày qua, doanh thu thực nhận cao nhất ${formatVnd(maxRevenue)}`}
              style={{ display: 'block', height: 'auto', minHeight: 210 }}
            >
              {/* Horizontal Gridlines & Y-Axis Ticks */}
              {yTicks.map((tick) => (
                <g key={tick.value}>
                  <line
                    x1={PADDING.left}
                    y1={tick.y}
                    x2={SVG_WIDTH - PADDING.right}
                    y2={tick.y}
                    stroke={
                      tick.value === 0
                        ? surfaceTokens.borderStrong
                        : surfaceTokens.borderSubtle
                    }
                    strokeWidth={1}
                    strokeDasharray={tick.value === 0 ? undefined : '4 4'}
                  />
                  <text
                    x={PADDING.left - 10}
                    y={tick.y + 4}
                    textAnchor="end"
                    fill={surfaceTokens.textSecondary}
                    fontSize={11}
                    fontWeight={500}
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {formatCompactVnd(tick.value)}
                  </text>
                </g>
              ))}

              {/* Daily Grouped Bars */}
              {dailySeries.map((point, index) => {
                const slotX = PADDING.left + index * slotWidth;
                const centerX = slotX + slotWidth / 2;
                const isSelected = activePoint?.date === point.date;

                const paidHeight =
                  point.paidRevenue > 0
                    ? Math.max(3, (point.paidRevenue / niceMax) * PLOT_HEIGHT)
                    : 0;
                const pendingHeight =
                  point.pendingRevenue > 0
                    ? Math.max(
                        3,
                        (point.pendingRevenue / niceMax) * PLOT_HEIGHT,
                      )
                    : 0;

                const pairTotalWidth = barWidth * 2 + barGap;
                const paidX = centerX - pairTotalWidth / 2;
                const pendingX = paidX + barWidth + barGap;
                const baselineY = PADDING.top + PLOT_HEIGHT;

                const showXAxisLabel =
                  (dailySeries.length - 1 - index) % labelStep === 0;

                return (
                  <g
                    key={point.date}
                    ref={(el) => {
                      barRefs.current[index] = el;
                    }}
                    role="button"
                    tabIndex={0}
                    aria-pressed={isSelected}
                    aria-label={`${point.label}${point.isToday ? ' (Hôm nay)' : ''}: Thực nhận ${formatVnd(point.paidRevenue)}, chờ thanh toán ${formatVnd(point.pendingRevenue)}, ${point.paidOrders} đơn đã thanh toán, ${point.pendingOrders} đơn chờ, ${point.cancelledOrders} đơn hủy`}
                    onMouseEnter={() => setSelectedDate(point.date)}
                    onFocus={() => setSelectedDate(point.date)}
                    onClick={() => setSelectedDate(point.date)}
                    onKeyDown={(e) => handleBarKeyDown(e, index)}
                    style={{ cursor: 'pointer' }}
                  >
                    {/* Today Band */}
                    {point.isToday && (
                      <rect
                        x={slotX + 2}
                        y={PADDING.top}
                        width={Math.max(4, slotWidth - 4)}
                        height={PLOT_HEIGHT}
                        rx={6}
                        fill={surfaceTokens.primarySoft}
                        stroke={surfaceTokens.primaryBorder}
                        strokeWidth={1}
                        strokeDasharray="3 3"
                      />
                    )}

                    {/* Active / Hovered Slot Highlight */}
                    {isSelected && !point.isToday && (
                      <rect
                        x={slotX + 2}
                        y={PADDING.top}
                        width={Math.max(4, slotWidth - 4)}
                        height={PLOT_HEIGHT}
                        rx={6}
                        fill={surfaceTokens.mutedBg}
                        opacity={0.75}
                      />
                    )}

                    {/* Selected Indicator Top Bar */}
                    {isSelected && (
                      <rect
                        x={slotX + 6}
                        y={PADDING.top}
                        width={Math.max(4, slotWidth - 12)}
                        height={3}
                        rx={1.5}
                        fill={surfaceTokens.primaryMain}
                      />
                    )}

                    {/* Full-slot Interactive Hit Area */}
                    <rect
                      x={slotX}
                      y={PADDING.top}
                      width={slotWidth}
                      height={PLOT_HEIGHT + PADDING.bottom}
                      fill="transparent"
                    />

                    {/* Paid Revenue Bar */}
                    {paidHeight > 0 && (
                      <rect
                        x={paidX}
                        y={baselineY - paidHeight}
                        width={barWidth}
                        height={paidHeight}
                        rx={3}
                        fill={surfaceTokens.successMain}
                        opacity={isSelected ? 1 : 0.88}
                      />
                    )}

                    {/* Pending Revenue Bar */}
                    {pendingHeight > 0 && (
                      <rect
                        x={pendingX}
                        y={baselineY - pendingHeight}
                        width={barWidth}
                        height={pendingHeight}
                        rx={3}
                        fill={surfaceTokens.warningMain}
                        opacity={isSelected ? 1 : 0.85}
                      />
                    )}

                    {/* X-axis Tick Label */}
                    {showXAxisLabel && (
                      <text
                        x={centerX}
                        y={baselineY + 20}
                        textAnchor="middle"
                        fill={
                          point.isToday || isSelected
                            ? surfaceTokens.primaryMain
                            : surfaceTokens.textSecondary
                        }
                        fontSize={11}
                        fontWeight={point.isToday || isSelected ? 700 : 500}
                        style={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        {point.shortLabel}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </Box>

          {/* Graceful Empty State Hint */}
          {!hasAnyRevenue && (
            <Stack
              direction="row"
              spacing={1}
              sx={{
                mt: 1.5,
                p: 1.5,
                borderRadius: 2,
                bgcolor: surfaceTokens.mutedBg,
                alignItems: 'center',
              }}
            >
              <InfoOutlinedIcon
                fontSize="small"
                sx={{ color: surfaceTokens.textSecondary, flexShrink: 0 }}
              />
              <Typography variant="body2" color="text.secondary">
                Chưa có doanh thu phát sinh trong {rangeDays} ngày qua. Biểu đồ sẽ
                tự động cập nhật khi có đơn hàng chốt qua Livestream.
              </Typography>
            </Stack>
          )}
        </Grid>

        {/* Right: Order Status Funnel */}
        <Grid size={{ xs: 12, lg: 4 }}>
          <Box
            sx={{
              p: 2.25,
              borderRadius: 2.5,
              bgcolor: surfaceTokens.pageBg,
              border: `1px solid ${surfaceTokens.borderSubtle}`,
              height: '100%',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 0.25 }}>
                Phân bổ trạng thái đơn hàng
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{ display: 'block', mb: 2, fontVariantNumeric: 'tabular-nums' }}
              >
                Tổng {totalOrders.toLocaleString('vi-VN')} đơn hàng trong{' '}
                {rangeDays} ngày qua
              </Typography>

              {/* Stacked Horizontal Bar */}
              <Box
                role="img"
                aria-label={`Phân bổ đơn hàng: ${summary.paidOrders} đã thanh toán (${paidOrderPct.toFixed(1)}%), ${summary.pendingOrders} chờ VietQR (${pendingOrderPct.toFixed(1)}%), ${summary.cancelledOrders} đã hủy (${cancelledOrderPct.toFixed(1)}%)`}
                sx={{
                  height: 12,
                  borderRadius: 6,
                  overflow: 'hidden',
                  bgcolor: surfaceTokens.borderSubtle,
                  display: 'flex',
                  mb: 2.5,
                }}
              >
                {paidOrderPct > 0 && (
                  <Box
                    sx={{
                      width: `${paidOrderPct}%`,
                      bgcolor: surfaceTokens.successMain,
                    }}
                  />
                )}
                {pendingOrderPct > 0 && (
                  <Box
                    sx={{
                      width: `${pendingOrderPct}%`,
                      bgcolor: surfaceTokens.warningMain,
                    }}
                  />
                )}
                {cancelledOrderPct > 0 && (
                  <Box
                    sx={{
                      width: `${cancelledOrderPct}%`,
                      bgcolor: surfaceTokens.liveRed,
                    }}
                  />
                )}
              </Box>

              {/* 3 Funnel Breakdown Rows */}
              <Stack spacing={1.75}>
                {funnelRows.map((row) => (
                  <Box
                    key={row.key}
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor: surfaceTokens.cardBg,
                      border: `1px solid ${surfaceTokens.borderSubtle}`,
                    }}
                  >
                    <Stack
                      direction="row"
                      sx={{
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        mb: 0.5,
                      }}
                    >
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ alignItems: 'center' }}
                      >
                        <Box
                          aria-hidden="true"
                          sx={{
                            width: 10,
                            height: 10,
                            borderRadius: '50%',
                            bgcolor: row.dotColor,
                            flexShrink: 0,
                          }}
                        />
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {row.label}
                        </Typography>
                      </Stack>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{
                          fontWeight: 700,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {row.count.toLocaleString('vi-VN')} đơn (
                        {row.percent.toFixed(0)}%)
                      </Typography>
                    </Stack>

                    <Typography
                      variant="subtitle2"
                      sx={{
                        fontWeight: 800,
                        color: row.valueColor,
                        fontVariantNumeric: 'tabular-nums',
                        pl: 2.25,
                      }}
                    >
                      {formatVnd(row.revenue)}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            </Box>

            <Box sx={{ mt: 2 }}>
              <Divider sx={{ mb: 1.5 }} />
              <Stack
                direction="row"
                sx={{ justifyContent: 'space-between', alignItems: 'center' }}
              >
                <Typography variant="caption" color="text.secondary">
                  Giá trị đơn TB (AOV)
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    fontWeight: 700,
                    color: 'text.primary',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {formatVnd(summary.averageOrderValue)}
                </Typography>
              </Stack>
            </Box>
          </Box>
        </Grid>
      </Grid>
    </Paper>
  );
};
