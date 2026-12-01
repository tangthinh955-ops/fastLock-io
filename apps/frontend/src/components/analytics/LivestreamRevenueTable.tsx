import React from 'react';
import {
  Box,
  Button,
  Chip,
  Grid,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import VideocamOutlinedIcon from '@mui/icons-material/VideocamOutlined';
import VideocamOffOutlinedIcon from '@mui/icons-material/VideocamOffOutlined';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { surfaceTokens } from '../../theme';
import type { LivestreamRevenueRow } from '../../types/sellerAnalytics';

interface LivestreamRevenueTableProps {
  rows: LivestreamRevenueRow[];
  onViewOrders?: () => void;
}

const formatVnd = (value: number): string =>
  `${Math.round(value).toLocaleString('vi-VN')} ₫`;

const formatDateTime = (iso: string | null): string => {
  if (!iso) return 'Chưa bắt đầu';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Chưa bắt đầu';
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
};

const formatDuration = (minutes: number, startedAt: string | null): string => {
  if (!startedAt) return '—';
  if (!Number.isFinite(minutes) || minutes <= 0) return '< 1 phút';
  const rounded = Math.round(minutes);
  if (rounded < 60) return `${rounded} phút`;
  const hours = Math.floor(rounded / 60);
  const remain = rounded % 60;
  return remain > 0 ? `${hours}h ${remain}p` : `${hours}h`;
};

const getConversionChipColors = (rate: number, totalOrders: number) => {
  if (totalOrders === 0) {
    return {
      bgcolor: surfaceTokens.mutedBg,
      color: surfaceTokens.textSecondary,
    };
  }
  if (rate >= 70) {
    return {
      bgcolor: surfaceTokens.successSoft,
      color: surfaceTokens.successText,
    };
  }
  if (rate >= 40) {
    return {
      bgcolor: surfaceTokens.warningSoft,
      color: surfaceTokens.warningText,
    };
  }
  return {
    bgcolor: surfaceTokens.liveRedSoft,
    color: surfaceTokens.liveRedText,
  };
};

const renderSessionBadge = (row: LivestreamRevenueRow) => {
  if (row.status === 'LIVE') {
    return (
      <Chip
        label="ĐANG LIVE"
        color="error"
        size="small"
        variant="filled"
        sx={{ height: 22, fontSize: '0.7rem', fontWeight: 700 }}
      />
    );
  }
  if (row.isToday) {
    return (
      <Chip
        label="Hôm nay"
        size="small"
        sx={{
          height: 22,
          fontSize: '0.75rem',
          fontWeight: 700,
          bgcolor: surfaceTokens.primarySoft,
          color: surfaceTokens.primaryMain,
        }}
      />
    );
  }
  if (row.status === 'IDLE') {
    return (
      <Chip
        label="Chưa phát"
        size="small"
        sx={{
          height: 22,
          fontSize: '0.75rem',
          bgcolor: surfaceTokens.mutedBg,
          color: surfaceTokens.textSecondary,
        }}
      />
    );
  }
  return null;
};

export const LivestreamRevenueTable: React.FC<LivestreamRevenueTableProps> = ({
  rows,
  onViewOrders,
}) => {
  const renderEmptyState = () => (
    <Stack
      spacing={1}
      sx={{ py: 5, px: 2, textAlign: 'center', alignItems: 'center' }}
    >
      <VideocamOffOutlinedIcon
        sx={{ fontSize: 40, color: surfaceTokens.textMuted }}
      />
      <Typography variant="body1" sx={{ fontWeight: 600, color: 'text.primary' }}>
        Chưa có phiên Livestream nào trong kỳ báo cáo
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420 }}>
        Các phiên phát sóng trực tiếp cùng doanh thu chốt đơn theo từng phiên sẽ
        hiển thị tại đây.
      </Typography>
    </Stack>
  );

  return (
    <Paper
      variant="outlined"
      sx={{
        p: { xs: 2, sm: 3 },
        borderRadius: 3,
        bgcolor: 'background.paper',
      }}
    >
      {/* Header */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{
          mb: 2.5,
          justifyContent: 'space-between',
          alignItems: { xs: 'stretch', sm: 'center' },
        }}
      >
        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center' }}>
          <Box
            sx={{
              width: 38,
              height: 38,
              borderRadius: 2,
              bgcolor: surfaceTokens.liveRedSoft,
              color: surfaceTokens.liveRed,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <VideocamOutlinedIcon fontSize="small" />
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
              Hiệu quả theo phiên Livestream
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Doanh thu thực nhận và tỷ lệ thanh toán của từng phiên phát sóng
            </Typography>
          </Box>
        </Stack>

        {onViewOrders && (
          <Button
            variant="outlined"
            color="primary"
            size="small"
            endIcon={<ArrowForwardIcon />}
            onClick={onViewOrders}
            sx={{ alignSelf: { xs: 'stretch', sm: 'center' }, flexShrink: 0 }}
          >
            Xem đơn hàng
          </Button>
        )}
      </Stack>

      {rows.length === 0 ? (
        renderEmptyState()
      ) : (
        <>
          {/* Desktop Table */}
          <Box sx={{ display: { xs: 'none', md: 'block' } }}>
            <TableContainer>
              <Table>
                <TableHead sx={{ bgcolor: surfaceTokens.pageBg }}>
                  <TableRow>
                    <TableCell
                      sx={{
                        fontWeight: 700,
                        color: 'text.secondary',
                        fontSize: '0.8125rem',
                      }}
                    >
                      PHIÊN LIVESTREAM
                    </TableCell>
                    <TableCell
                      align="center"
                      sx={{
                        fontWeight: 700,
                        color: 'text.secondary',
                        fontSize: '0.8125rem',
                      }}
                    >
                      ĐƠN CHỐT (TT/TỔNG)
                    </TableCell>
                    <TableCell
                      align="center"
                      sx={{
                        fontWeight: 700,
                        color: 'text.secondary',
                        fontSize: '0.8125rem',
                      }}
                    >
                      TỶ LỆ THU TIỀN
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{
                        fontWeight: 700,
                        color: 'text.secondary',
                        fontSize: '0.8125rem',
                      }}
                    >
                      DOANH THU CHỜ TT
                    </TableCell>
                    <TableCell
                      align="right"
                      sx={{
                        fontWeight: 700,
                        color: 'text.secondary',
                        fontSize: '0.8125rem',
                      }}
                    >
                      DOANH THU THỰC NHẬN (PAID)
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((row) => {
                    const convStyle = getConversionChipColors(
                      row.conversionRate,
                      row.totalOrders,
                    );
                    const rowHighlightBg =
                      row.status === 'LIVE'
                        ? surfaceTokens.liveRedSoft
                        : row.isToday
                          ? surfaceTokens.primarySoft
                          : undefined;

                    return (
                      <TableRow
                        key={row.livestreamId}
                        hover
                        sx={{
                          bgcolor: rowHighlightBg,
                        }}
                      >
                        <TableCell>
                          <Stack
                            direction="row"
                            spacing={1}
                            sx={{
                              alignItems: 'center',
                              flexWrap: 'wrap',
                              rowGap: 0.5,
                              mb: 0.25,
                            }}
                          >
                            <Typography
                              variant="body2"
                              sx={{
                                fontWeight: 700,
                                color: 'text.primary',
                                overflowWrap: 'anywhere',
                              }}
                            >
                              {row.title}
                            </Typography>
                            {renderSessionBadge(row)}
                          </Stack>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ fontVariantNumeric: 'tabular-nums' }}
                          >
                            {formatDateTime(row.startedAt)} · Thời lượng:{' '}
                            {formatDuration(row.durationMinutes, row.startedAt)}
                          </Typography>
                        </TableCell>

                        <TableCell align="center">
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 700,
                              color: 'text.primary',
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {row.paidOrders}/{row.totalOrders}
                          </Typography>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ fontVariantNumeric: 'tabular-nums' }}
                          >
                            {row.pendingOrders} chờ · {row.cancelledOrders} hủy
                          </Typography>
                        </TableCell>

                        <TableCell align="center">
                          <Chip
                            label={`${row.conversionRate.toFixed(1)}%`}
                            size="small"
                            sx={{
                              bgcolor: convStyle.bgcolor,
                              color: convStyle.color,
                              fontWeight: 700,
                              fontVariantNumeric: 'tabular-nums',
                              minWidth: 64,
                            }}
                          />
                        </TableCell>

                        <TableCell align="right">
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 600,
                              color:
                                row.pendingRevenue > 0
                                  ? surfaceTokens.warningMain
                                  : 'text.secondary',
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {formatVnd(row.pendingRevenue)}
                          </Typography>
                        </TableCell>

                        <TableCell align="right">
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 800,
                              color: surfaceTokens.successMain,
                              fontVariantNumeric: 'tabular-nums',
                            }}
                          >
                            {formatVnd(row.paidRevenue)}
                          </Typography>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>

          {/* Mobile Responsive Stacked Cards */}
          <Stack spacing={1.5} sx={{ display: { xs: 'flex', md: 'none' } }}>
            {rows.map((row) => {
              const convStyle = getConversionChipColors(
                row.conversionRate,
                row.totalOrders,
              );
              return (
                <Paper
                  key={row.livestreamId}
                  variant="outlined"
                  sx={{
                    p: 2,
                    borderRadius: 2.5,
                    bgcolor: 'background.paper',
                    borderColor:
                      row.status === 'LIVE'
                        ? surfaceTokens.liveRedBorder
                        : row.isToday
                          ? surfaceTokens.primaryBorder
                          : surfaceTokens.borderSubtle,
                  }}
                >
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      mb: 0.75,
                    }}
                  >
                    <Typography
                      variant="subtitle2"
                      sx={{
                        fontWeight: 700,
                        color: 'text.primary',
                        overflowWrap: 'anywhere',
                      }}
                    >
                      {row.title}
                    </Typography>
                    <Box sx={{ flexShrink: 0 }}>{renderSessionBadge(row)}</Box>
                  </Stack>

                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{
                      display: 'block',
                      mb: 1.5,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {formatDateTime(row.startedAt)} ·{' '}
                    {formatDuration(row.durationMinutes, row.startedAt)}
                  </Typography>

                  <Grid
                    container
                    spacing={1.25}
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor: surfaceTokens.pageBg,
                      border: `1px solid ${surfaceTokens.borderSubtle}`,
                    }}
                  >
                    <Grid size={{ xs: 6 }}>
                      <Typography variant="caption" color="text.secondary">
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
                        {formatVnd(row.paidRevenue)}
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <Typography variant="caption" color="text.secondary">
                        Chờ thanh toán
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 700,
                          color:
                            row.pendingRevenue > 0
                              ? surfaceTokens.warningMain
                              : 'text.secondary',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {formatVnd(row.pendingRevenue)}
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <Typography variant="caption" color="text.secondary">
                        Đơn chốt (TT/Tổng)
                      </Typography>
                      <Typography
                        variant="body2"
                        sx={{
                          fontWeight: 700,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {row.paidOrders}/{row.totalOrders}{' '}
                        <Typography
                          component="span"
                          variant="caption"
                          color="text.secondary"
                        >
                          ({row.pendingOrders} chờ · {row.cancelledOrders} hủy)
                        </Typography>
                      </Typography>
                    </Grid>
                    <Grid size={{ xs: 6 }}>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: 'block', mb: 0.25 }}
                      >
                        Tỷ lệ thu tiền
                      </Typography>
                      <Chip
                        label={`${row.conversionRate.toFixed(1)}%`}
                        size="small"
                        sx={{
                          height: 22,
                          bgcolor: convStyle.bgcolor,
                          color: convStyle.color,
                          fontWeight: 700,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      />
                    </Grid>
                  </Grid>
                </Paper>
              );
            })}
          </Stack>
        </>
      )}
    </Paper>
  );
};
