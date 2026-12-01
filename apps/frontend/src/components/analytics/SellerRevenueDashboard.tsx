import React, { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Grid,
  LinearProgress,
  Paper,
  Skeleton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import TrendingDownIcon from '@mui/icons-material/TrendingDown';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import TodayOutlinedIcon from '@mui/icons-material/TodayOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import HourglassEmptyOutlinedIcon from '@mui/icons-material/HourglassEmptyOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import FlagOutlinedIcon from '@mui/icons-material/FlagOutlined';
import TrackChangesOutlinedIcon from '@mui/icons-material/TrackChangesOutlined';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import { surfaceTokens } from '../../theme';
import { useSellerAnalytics } from '../../hooks/useSellerAnalytics';
import type { AnalyticsRangeDays } from '../../types/sellerAnalytics';
import { RevenueWeeklyChart } from './RevenueWeeklyChart';
import { LivestreamRevenueTable } from './LivestreamRevenueTable';
import { ProductPerformancePanel } from './ProductPerformancePanel';

interface SellerRevenueDashboardProps {
  sellerId: string;
  enabled: boolean;
  onSwitchToOrders?: () => void;
}

const RANGE_OPTIONS: ReadonlyArray<{
  value: AnalyticsRangeDays;
  label: string;
}> = [
  { value: 7, label: '7 ngày (Tuần)' },
  { value: 14, label: '14 ngày' },
  { value: 30, label: '30 ngày' },
];

const formatVnd = (value: number): string =>
  `${Math.round(value).toLocaleString('vi-VN')} ₫`;

const formatPeriodDate = (raw: string): string => {
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim());
  if (dateOnlyMatch) {
    return `${dateOnlyMatch[3]}/${dateOnlyMatch[2]}/${dateOnlyMatch[1]}`;
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh',
  });
};

const parseTargetAmount = (raw: string): number => {
  const digitsOnly = raw.replace(/[\s.,]/g, '');
  if (!/^\d+$/.test(digitsOnly)) return Number.NaN;
  return Number(digitsOnly);
};

export const SellerRevenueDashboard: React.FC<SellerRevenueDashboardProps> = ({
  sellerId,
  enabled,
  onSwitchToOrders,
}) => {
  const {
    days,
    setDays,
    data,
    loading,
    error,
    weeklyTarget,
    setWeeklyTarget,
    refresh,
  } = useSellerAnalytics({ sellerId, enabled });

  const [dismissedErrorMsg, setDismissedErrorMsg] = useState<string | null>(
    null,
  );
  const [editingTarget, setEditingTarget] = useState<boolean>(false);
  const [targetInput, setTargetInput] = useState<string>('');
  const [targetError, setTargetError] = useState<string>('');

  const showErrorAlert = Boolean(error) && dismissedErrorMsg !== error;

  const handleRefresh = () => {
    setDismissedErrorMsg(null);
    refresh();
  };

  const handleOpenEditTarget = () => {
    setTargetInput(String(weeklyTarget));
    setTargetError('');
    setEditingTarget(true);
  };

  const handleCancelEditTarget = () => {
    setEditingTarget(false);
    setTargetError('');
  };

  const handleSaveTarget = (event: React.FormEvent) => {
    event.preventDefault();
    const parsed = parseTargetAmount(targetInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setTargetError('Vui lòng nhập mục tiêu doanh thu lớn hơn 0 ₫.');
      return;
    }
    setWeeklyTarget(parsed);
    setEditingTarget(false);
    setTargetError('');
  };

  const summary = data?.summary ?? null;

  const clampedDayIndex = summary
    ? Math.min(7, Math.max(1, summary.dayOfWeekIndex))
    : 1;
  const expectedPacePercent = (clampedDayIndex / 7) * 100;
  const weekProgressPercent =
    summary && weeklyTarget > 0
      ? (summary.weekToDatePaidRevenue / weeklyTarget) * 100
      : 0;
  const weekBarWidth = Math.min(100, Math.max(0, weekProgressPercent));

  const getWeeklyPaceStatus = () => {
    if (
      weekProgressPercent >= 100 ||
      weekProgressPercent >= expectedPacePercent + 5
    ) {
      return {
        label: 'Vượt tiến độ',
        bgcolor: surfaceTokens.successSoft,
        color: surfaceTokens.successText,
        barColor: surfaceTokens.successMain,
        icon: <TrendingUpIcon sx={{ fontSize: 16 }} />,
      };
    }
    if (weekProgressPercent >= expectedPacePercent - 10) {
      return {
        label: 'Đúng tiến độ',
        bgcolor: surfaceTokens.primarySoft,
        color: surfaceTokens.primaryMain,
        barColor: surfaceTokens.primaryMain,
        icon: <TrackChangesOutlinedIcon sx={{ fontSize: 16 }} />,
      };
    }
    return {
      label: 'Cần đẩy thêm',
      bgcolor: surfaceTokens.warningSoft,
      color: surfaceTokens.warningText,
      barColor: surfaceTokens.warningMain,
      icon: <FlagOutlinedIcon sx={{ fontSize: 16 }} />,
    };
  };

  const paceStatus = getWeeklyPaceStatus();

  const renderGrowthChip = (growth: number | null) => {
    if (growth === null) {
      return (
        <Chip
          label="Kỳ đầu tiên"
          size="small"
          sx={{
            height: 24,
            fontSize: '0.75rem',
            bgcolor: surfaceTokens.mutedBg,
            color: surfaceTokens.textSecondary,
          }}
        />
      );
    }
    const isPositive = growth >= 0;
    return (
      <Chip
        icon={
          isPositive ? (
            <TrendingUpIcon
              sx={{
                fontSize: 15,
                color: `${surfaceTokens.successText} !important`,
              }}
            />
          ) : (
            <TrendingDownIcon
              sx={{
                fontSize: 15,
                color: `${surfaceTokens.liveRedText} !important`,
              }}
            />
          )
        }
        label={`${isPositive ? '+' : ''}${growth.toFixed(1)}%`}
        size="small"
        sx={{
          height: 24,
          fontSize: '0.75rem',
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          bgcolor: isPositive
            ? surfaceTokens.successSoft
            : surfaceTokens.liveRedSoft,
          color: isPositive
            ? surfaceTokens.successText
            : surfaceTokens.liveRedText,
        }}
      />
    );
  };

  return (
    <Stack spacing={3}>
      {/* Header Bar */}
      <Paper
        variant="outlined"
        sx={{
          p: { xs: 2, sm: 3 },
          borderRadius: 3,
          bgcolor: 'background.paper',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {loading && Boolean(data) && (
          <LinearProgress
            aria-label="Đang cập nhật báo cáo doanh thu"
            sx={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3 }}
          />
        )}

        <Stack
          direction={{ xs: 'column', lg: 'row' }}
          spacing={2}
          sx={{
            justifyContent: 'space-between',
            alignItems: { xs: 'stretch', lg: 'center' },
          }}
        >
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start' }}>
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: 2.5,
                bgcolor: surfaceTokens.primarySoft,
                color: surfaceTokens.primaryMain,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <AssessmentOutlinedIcon />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="h5"
                sx={{
                  fontWeight: 800,
                  color: 'text.primary',
                  fontSize: { xs: '1.25rem', sm: '1.5rem' },
                  mb: 0.5,
                }}
              >
                Quản lý Doanh thu & Báo cáo ERP
              </Typography>
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {data
                  ? `${formatPeriodDate(data.periodStart)} → ${formatPeriodDate(data.periodEnd)} · Giờ Việt Nam`
                  : 'Theo dõi doanh thu thực nhận, hiệu quả phiên Live và tốc độ bán theo SKU · Giờ Việt Nam'}
              </Typography>
            </Box>
          </Stack>

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.25}
            sx={{ alignItems: { xs: 'stretch', sm: 'center' }, flexShrink: 0 }}
          >
            {/* Segmented Range Selector */}
            <Box
              role="group"
              aria-label="Chọn khoảng thời gian báo cáo"
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gap: 0.5,
                p: 0.5,
                borderRadius: 2.5,
                bgcolor: surfaceTokens.mutedBg,
                border: `1px solid ${surfaceTokens.borderSubtle}`,
              }}
            >
              {RANGE_OPTIONS.map((option) => {
                const isActive = days === option.value;
                return (
                  <Button
                    key={option.value}
                    size="small"
                    aria-pressed={isActive}
                    onClick={() => setDays(option.value)}
                    sx={{
                      px: { xs: 1, sm: 1.75 },
                      py: 0.75,
                      minHeight: { xs: 44, md: 36 },
                      borderRadius: 2,
                      fontSize: '0.8125rem',
                      fontWeight: isActive ? 700 : 600,
                      whiteSpace: 'nowrap',
                      bgcolor: isActive ? surfaceTokens.cardBg : 'transparent',
                      color: isActive
                        ? surfaceTokens.primaryMain
                        : surfaceTokens.textSecondary,
                      border: '1px solid',
                      borderColor: isActive
                        ? surfaceTokens.borderSubtle
                        : 'transparent',
                      '&:hover': {
                        bgcolor: isActive
                          ? surfaceTokens.cardBg
                          : surfaceTokens.borderSubtle,
                      },
                    }}
                  >
                    {option.label}
                  </Button>
                );
              })}
            </Box>

            <Button
              variant="outlined"
              color="inherit"
              startIcon={<RefreshIcon />}
              disabled={loading}
              onClick={handleRefresh}
              sx={{
                minHeight: 44,
                borderRadius: 2,
                borderColor: 'divider',
                color: 'text.primary',
                fontWeight: 600,
                flexShrink: 0,
              }}
            >
              Làm mới
            </Button>
          </Stack>
        </Stack>
      </Paper>

      {/* Dismissible Error Alert */}
      {showErrorAlert && (
        <Alert
          severity="error"
          onClose={() => setDismissedErrorMsg(error)}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={handleRefresh}
              sx={{ fontWeight: 700 }}
            >
              Thử lại
            </Button>
          }
          sx={{ borderRadius: 2.5 }}
        >
          {error}
        </Alert>
      )}

      {/* Initial Loading Skeletons (Reserved Space — Zero CLS) */}
      {loading && !data ? (
        <Stack spacing={3}>
          <Grid container spacing={2}>
            {[0, 1, 2, 3].map((slot) => (
              <Grid key={slot} size={{ xs: 12, sm: 6, lg: 3 }}>
                <Paper
                  variant="outlined"
                  sx={{ p: 2.5, borderRadius: 3, bgcolor: 'background.paper' }}
                >
                  <Skeleton variant="text" width="55%" height={20} />
                  <Skeleton
                    variant="text"
                    width="75%"
                    height={38}
                    sx={{ my: 1 }}
                  />
                  <Skeleton variant="text" width="85%" height={18} />
                </Paper>
              </Grid>
            ))}
          </Grid>

          <Paper
            variant="outlined"
            sx={{ p: 3, borderRadius: 3, bgcolor: 'background.paper' }}
          >
            <Skeleton variant="text" width="35%" height={26} />
            <Skeleton
              variant="rounded"
              height={16}
              sx={{ my: 2, borderRadius: 2 }}
            />
            <Skeleton variant="text" width="50%" height={18} />
          </Paper>

          <Paper
            variant="outlined"
            sx={{ p: 3, borderRadius: 3, bgcolor: 'background.paper' }}
          >
            <Skeleton variant="text" width="30%" height={28} sx={{ mb: 2 }} />
            <Skeleton variant="rounded" height={240} sx={{ borderRadius: 2 }} />
          </Paper>
        </Stack>
      ) : data && summary ? (
        <>
          {/* 4 KPI Cards */}
          <Grid container spacing={2}>
            {/* KPI 1: Paid Revenue */}
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <Paper
                variant="outlined"
                sx={{
                  p: { xs: 2, sm: 2.5 },
                  borderRadius: 3,
                  bgcolor: 'background.paper',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <Stack
                  direction="row"
                  sx={{
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 1.5,
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 600,
                      color: 'text.secondary',
                      fontSize: '0.8125rem',
                    }}
                  >
                    Doanh thu thực nhận (PAID)
                  </Typography>
                  <Box
                    sx={{
                      width: 34,
                      height: 34,
                      borderRadius: 2,
                      bgcolor: surfaceTokens.successSoft,
                      color: surfaceTokens.successMain,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <PaymentsOutlinedIcon sx={{ fontSize: 20 }} />
                  </Box>
                </Stack>

                <Typography
                  variant="h4"
                  sx={{
                    fontWeight: 800,
                    color: surfaceTokens.successMain,
                    fontVariantNumeric: 'tabular-nums',
                    fontSize: { xs: '1.375rem', sm: '1.55rem' },
                    mb: 1,
                  }}
                >
                  {formatVnd(summary.paidRevenue)}
                </Typography>

                <Stack
                  direction="row"
                  spacing={1}
                  sx={{
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    rowGap: 0.5,
                  }}
                >
                  {renderGrowthChip(summary.revenueGrowthPercent)}
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    Kỳ trước: {formatVnd(summary.previousPaidRevenue)}
                  </Typography>
                </Stack>
              </Paper>
            </Grid>

            {/* KPI 2: Today Revenue */}
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <Paper
                variant="outlined"
                sx={{
                  p: { xs: 2, sm: 2.5 },
                  borderRadius: 3,
                  bgcolor: 'background.paper',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <Stack
                  direction="row"
                  sx={{
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 1.5,
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 600,
                      color: 'text.secondary',
                      fontSize: '0.8125rem',
                    }}
                  >
                    Doanh thu hôm nay
                  </Typography>
                  <Box
                    sx={{
                      width: 34,
                      height: 34,
                      borderRadius: 2,
                      bgcolor: surfaceTokens.primarySoft,
                      color: surfaceTokens.primaryMain,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <TodayOutlinedIcon sx={{ fontSize: 20 }} />
                  </Box>
                </Stack>

                <Typography
                  variant="h4"
                  sx={{
                    fontWeight: 800,
                    color: surfaceTokens.primaryMain,
                    fontVariantNumeric: 'tabular-nums',
                    fontSize: { xs: '1.375rem', sm: '1.55rem' },
                    mb: 1,
                  }}
                >
                  {formatVnd(summary.todayPaidRevenue)}
                </Typography>

                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  Chờ TT: {formatVnd(summary.todayPendingRevenue)} ·{' '}
                  {summary.todayOrdersCount.toLocaleString('vi-VN')} đơn hôm nay
                </Typography>
              </Paper>
            </Grid>

            {/* KPI 3: Conversion Rate */}
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <Paper
                variant="outlined"
                sx={{
                  p: { xs: 2, sm: 2.5 },
                  borderRadius: 3,
                  bgcolor: 'background.paper',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <Stack
                  direction="row"
                  sx={{
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 1.5,
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 600,
                      color: 'text.secondary',
                      fontSize: '0.8125rem',
                    }}
                  >
                    Tỷ lệ thanh toán thành công
                  </Typography>
                  <Box
                    sx={{
                      width: 34,
                      height: 34,
                      borderRadius: 2,
                      bgcolor: surfaceTokens.mutedBg,
                      color: surfaceTokens.textPrimary,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <CheckCircleOutlinedIcon sx={{ fontSize: 20 }} />
                  </Box>
                </Stack>

                <Typography
                  variant="h4"
                  sx={{
                    fontWeight: 800,
                    color: 'text.primary',
                    fontVariantNumeric: 'tabular-nums',
                    fontSize: { xs: '1.375rem', sm: '1.55rem' },
                    mb: 1,
                  }}
                >
                  {summary.conversionRate.toFixed(1)}%
                </Typography>

                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {summary.paidOrders}/{summary.totalOrders} đơn · AOV:{' '}
                  {formatVnd(summary.averageOrderValue)}
                </Typography>
              </Paper>
            </Grid>

            {/* KPI 4: Pending Revenue */}
            <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
              <Paper
                variant="outlined"
                sx={{
                  p: { xs: 2, sm: 2.5 },
                  borderRadius: 3,
                  bgcolor: 'background.paper',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <Stack
                  direction="row"
                  sx={{
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 1.5,
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 600,
                      color: 'text.secondary',
                      fontSize: '0.8125rem',
                    }}
                  >
                    Doanh thu chờ thanh toán
                  </Typography>
                  <Box
                    sx={{
                      width: 34,
                      height: 34,
                      borderRadius: 2,
                      bgcolor: surfaceTokens.warningSoft,
                      color: surfaceTokens.warningMain,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <HourglassEmptyOutlinedIcon sx={{ fontSize: 20 }} />
                  </Box>
                </Stack>

                <Typography
                  variant="h4"
                  sx={{
                    fontWeight: 800,
                    color: surfaceTokens.warningMain,
                    fontVariantNumeric: 'tabular-nums',
                    fontSize: { xs: '1.375rem', sm: '1.55rem' },
                    mb: 1,
                  }}
                >
                  {formatVnd(summary.pendingRevenue)}
                </Typography>

                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  Đơn hủy/hết hạn: {formatVnd(summary.cancelledRevenue)} (
                  {summary.cancelledOrders} đơn)
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          {/* Weekly Target Bullet Progress Card */}
          <Paper
            variant="outlined"
            sx={{
              p: { xs: 2, sm: 3 },
              borderRadius: 3,
              bgcolor: 'background.paper',
            }}
          >
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              sx={{
                justifyContent: 'space-between',
                alignItems: { xs: 'flex-start', sm: 'center' },
                mb: 2,
              }}
            >
              <Box>
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.75 }}
                >
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>
                    Tiến độ mục tiêu doanh thu tuần này
                  </Typography>
                  <Chip
                    icon={paceStatus.icon}
                    label={paceStatus.label}
                    size="small"
                    sx={{
                      bgcolor: paceStatus.bgcolor,
                      color: paceStatus.color,
                      fontWeight: 700,
                      '& .MuiChip-icon': { color: 'inherit' },
                    }}
                  />
                </Stack>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ mt: 0.25, fontVariantNumeric: 'tabular-nums' }}
                >
                  Doanh thu thực nhận từ Thứ 2 đến hôm nay (Ngày{' '}
                  {clampedDayIndex}/7 trong tuần)
                </Typography>
              </Box>

              {!editingTarget && (
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<EditOutlinedIcon />}
                  onClick={handleOpenEditTarget}
                  sx={{
                    borderColor: 'divider',
                    color: 'text.primary',
                    flexShrink: 0,
                  }}
                >
                  Sửa mục tiêu
                </Button>
              )}
            </Stack>

            {/* Inline Weekly Target Editor */}
            {editingTarget && (
              <Box
                component="form"
                onSubmit={handleSaveTarget}
                noValidate
                sx={{
                  p: 2,
                  mb: 2,
                  borderRadius: 2,
                  bgcolor: surfaceTokens.pageBg,
                  border: `1px solid ${surfaceTokens.borderSubtle}`,
                }}
              >
                <Stack
                  direction={{ xs: 'column', sm: 'row' }}
                  spacing={1.25}
                  sx={{ alignItems: { xs: 'stretch', sm: 'flex-start' } }}
                >
                  <TextField
                    label="Mục tiêu tuần (VNĐ)"
                    size="small"
                    value={targetInput}
                    onChange={(e) => {
                      setTargetInput(e.target.value);
                      if (targetError) setTargetError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') {
                        handleCancelEditTarget();
                      }
                    }}
                    error={Boolean(targetError)}
                    helperText={
                      targetError ||
                      'Ví dụ: 5000000 (lưu riêng trên trình duyệt cho tài khoản shop này)'
                    }
                    slotProps={{
                      htmlInput: {
                        inputMode: 'numeric',
                        'aria-label': 'Mục tiêu doanh thu tuần theo VNĐ',
                      },
                    }}
                    sx={{ flex: 1, maxWidth: { sm: 320 } }}
                  />
                  <Stack direction="row" spacing={1}>
                    <Button
                      type="submit"
                      variant="contained"
                      color="primary"
                      startIcon={<CheckIcon />}
                      sx={{ minHeight: 40 }}
                    >
                      Lưu
                    </Button>
                    <Button
                      type="button"
                      variant="outlined"
                      color="inherit"
                      startIcon={<CloseIcon />}
                      onClick={handleCancelEditTarget}
                      sx={{
                        minHeight: 40,
                        borderColor: 'divider',
                        color: 'text.primary',
                      }}
                    >
                      Hủy
                    </Button>
                  </Stack>
                </Stack>
              </Box>
            )}

            {/* Numeric Ratio + Remaining Summary */}
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              sx={{
                justifyContent: 'space-between',
                alignItems: { xs: 'flex-start', sm: 'baseline' },
                mb: 1.5,
              }}
            >
              <Stack
                direction="row"
                spacing={0.75}
                sx={{
                  alignItems: 'baseline',
                  flexWrap: 'wrap',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <Typography
                  variant="h5"
                  sx={{
                    fontWeight: 800,
                    color: 'text.primary',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {formatVnd(summary.weekToDatePaidRevenue)}
                </Typography>
                <Typography
                  variant="body2"
                  color="text.secondary"
                  sx={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  / {formatVnd(weeklyTarget)}
                </Typography>
              </Stack>

              <Typography
                variant="body2"
                sx={{
                  fontWeight: 700,
                  color: paceStatus.color,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {weekProgressPercent.toFixed(1)}% mục tiêu
                {summary.weekToDatePaidRevenue >= weeklyTarget
                  ? ` (+${formatVnd(summary.weekToDatePaidRevenue - weeklyTarget)})`
                  : ` · Còn thiếu ${formatVnd(weeklyTarget - summary.weekToDatePaidRevenue)}`}
              </Typography>
            </Stack>

            {/* Bullet Progress Bar with Expected-Pace Marker */}
            <Box
              role="progressbar"
              aria-label={`Tiến độ mục tiêu tuần đạt ${weekProgressPercent.toFixed(1)}%, mốc kỳ vọng theo ngày ${clampedDayIndex}/7 là ${expectedPacePercent.toFixed(0)}%`}
              aria-valuenow={Math.round(weekProgressPercent)}
              aria-valuemin={0}
              aria-valuemax={100}
              sx={{
                position: 'relative',
                height: 16,
                borderRadius: 8,
                bgcolor: surfaceTokens.mutedBg,
                border: `1px solid ${surfaceTokens.borderSubtle}`,
                mb: 1.5,
              }}
            >
              <Box
                sx={{
                  height: '100%',
                  width: `${weekBarWidth}%`,
                  borderRadius: 8,
                  bgcolor: paceStatus.barColor,
                  transition: 'width 240ms ease-out',
                }}
              />
              {/* Expected Pace Vertical Marker */}
              <Box
                aria-hidden="true"
                sx={{
                  position: 'absolute',
                  top: -5,
                  bottom: -5,
                  left: `${expectedPacePercent}%`,
                  width: 3,
                  borderRadius: 1,
                  bgcolor: surfaceTokens.textPrimary,
                  transform: 'translateX(-50%)',
                }}
              />
            </Box>

            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1}
              sx={{
                justifyContent: 'space-between',
                alignItems: { xs: 'flex-start', sm: 'center' },
              }}
            >
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Box
                  aria-hidden="true"
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: 0.75,
                    bgcolor: paceStatus.barColor,
                    flexShrink: 0,
                  }}
                />
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  Thực đạt tuần này: <strong>{weekProgressPercent.toFixed(1)}%</strong>
                </Typography>
              </Stack>

              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <Box
                  aria-hidden="true"
                  sx={{
                    width: 3,
                    height: 12,
                    borderRadius: 1,
                    bgcolor: surfaceTokens.textPrimary,
                    flexShrink: 0,
                  }}
                />
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  Mốc tiến độ kỳ vọng (ngày {clampedDayIndex}/7):{' '}
                  <strong>{expectedPacePercent.toFixed(0)}%</strong>
                </Typography>
              </Stack>
            </Stack>
          </Paper>

          {/* Daily Grouped Bar Chart + Order Status Funnel */}
          <RevenueWeeklyChart
            dailySeries={data.dailySeries}
            summary={summary}
            rangeDays={data.rangeDays}
          />

          {/* Livestream Session Revenue Breakdown */}
          <LivestreamRevenueTable
            rows={data.livestreamReport}
            onViewOrders={onSwitchToOrders}
          />

          {/* Top Products & Slow-Moving Inventory */}
          <ProductPerformancePanel
            topProducts={data.topProducts}
            slowProducts={data.slowProducts}
            rangeDays={data.rangeDays}
          />
        </>
      ) : null}
    </Stack>
  );
};
