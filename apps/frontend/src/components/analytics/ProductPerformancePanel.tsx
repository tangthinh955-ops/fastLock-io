import React from 'react';
import {
  Avatar,
  Box,
  Chip,
  Grid,
  LinearProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import LocalFireDepartmentOutlinedIcon from '@mui/icons-material/LocalFireDepartmentOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import { surfaceTokens } from '../../theme';
import type {
  AnalyticsRangeDays,
  SlowProductItem,
  TopProductPerformance,
} from '../../types/sellerAnalytics';

interface ProductPerformancePanelProps {
  topProducts: TopProductPerformance[];
  slowProducts: SlowProductItem[];
  rangeDays: AnalyticsRangeDays;
}

const formatVnd = (value: number): string =>
  `${Math.round(value).toLocaleString('vi-VN')} ₫`;

export const ProductPerformancePanel: React.FC<
  ProductPerformancePanelProps
> = ({ topProducts, slowProducts, rangeDays }) => {
  return (
    <Grid container spacing={2.5}>
      {/* Left: Top Selling Products */}
      <Grid size={{ xs: 12, lg: 7 }}>
        <Paper
          variant="outlined"
          sx={{
            p: { xs: 2, sm: 3 },
            borderRadius: 3,
            bgcolor: 'background.paper',
            height: '100%',
          }}
        >
          <Stack
            direction="row"
            spacing={1.25}
            sx={{ alignItems: 'center', mb: 2.5 }}
          >
            <Box
              sx={{
                width: 38,
                height: 38,
                borderRadius: 2,
                bgcolor: surfaceTokens.successSoft,
                color: surfaceTokens.successMain,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <LocalFireDepartmentOutlinedIcon fontSize="small" />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
                Mặt hàng đang chạy
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Top sản phẩm có doanh thu thực nhận cao nhất trong {rangeDays}{' '}
                ngày qua
              </Typography>
            </Box>
          </Stack>

          {topProducts.length === 0 ? (
            <Stack
              spacing={1}
              sx={{ py: 5, px: 2, textAlign: 'center', alignItems: 'center' }}
            >
              <Inventory2OutlinedIcon
                sx={{ fontSize: 38, color: surfaceTokens.textMuted }}
              />
              <Typography variant="body2" color="text.secondary">
                Chưa có sản phẩm nào phát sinh doanh thu đã thanh toán trong{' '}
                {rangeDays} ngày qua.
              </Typography>
            </Stack>
          ) : (
            <Stack spacing={1.75}>
              {topProducts.map((product, index) => {
                const rank = index + 1;
                const share = Math.min(
                  100,
                  Math.max(0, product.revenueSharePercent),
                );
                const isTopRank = rank === 1;

                return (
                  <Box
                    key={product.productId}
                    sx={{
                      p: 1.75,
                      borderRadius: 2.5,
                      bgcolor: surfaceTokens.pageBg,
                      border: `1px solid ${surfaceTokens.borderSubtle}`,
                    }}
                  >
                    <Stack
                      direction="row"
                      spacing={1.5}
                      sx={{ alignItems: 'flex-start' }}
                    >
                      {/* Rank Badge */}
                      <Box
                        sx={{
                          minWidth: 32,
                          height: 32,
                          borderRadius: 1.75,
                          bgcolor: isTopRank
                            ? surfaceTokens.primarySoft
                            : surfaceTokens.mutedBg,
                          color: isTopRank
                            ? surfaceTokens.primaryMain
                            : surfaceTokens.textSecondary,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          fontSize: '0.8125rem',
                          fontVariantNumeric: 'tabular-nums',
                          flexShrink: 0,
                          mt: 0.5,
                        }}
                      >
                        #{rank}
                      </Box>

                      {/* 44x44 Rounded Thumbnail */}
                      <Avatar
                        variant="rounded"
                        src={product.imageUrl || undefined}
                        alt={product.name}
                        sx={{
                          width: 44,
                          height: 44,
                          borderRadius: 2,
                          bgcolor: surfaceTokens.cardBg,
                          color: surfaceTokens.textSecondary,
                          border: `1px solid ${surfaceTokens.borderSubtle}`,
                          flexShrink: 0,
                        }}
                      >
                        <Inventory2OutlinedIcon fontSize="small" />
                      </Avatar>

                      {/* Product Info & Share Bar */}
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Stack
                          direction="row"
                          spacing={0.75}
                          sx={{
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            rowGap: 0.5,
                            mb: 0.5,
                          }}
                        >
                          <Chip
                            label={product.sku}
                            size="small"
                            sx={{
                              height: 22,
                              fontFamily: 'monospace',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              bgcolor: surfaceTokens.cardBg,
                              border: `1px solid ${surfaceTokens.borderStrong}`,
                              color: 'text.primary',
                            }}
                          />
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 700,
                              color: 'text.primary',
                              overflowWrap: 'anywhere',
                            }}
                          >
                            {product.name}
                          </Typography>
                          {product.lowStockAlert && (
                            <Chip
                              icon={
                                <WarningAmberOutlinedIcon
                                  sx={{
                                    fontSize: 14,
                                    color: `${surfaceTokens.warningText} !important`,
                                  }}
                                />
                              }
                              label={`Sắp hết kho (còn ${product.currentStock})`}
                              size="small"
                              sx={{
                                height: 22,
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                bgcolor: surfaceTokens.warningSoft,
                                color: surfaceTokens.warningText,
                              }}
                            />
                          )}
                        </Stack>

                        <Stack
                          direction={{ xs: 'column', sm: 'row' }}
                          spacing={0.5}
                          sx={{
                            justifyContent: 'space-between',
                            alignItems: { xs: 'flex-start', sm: 'baseline' },
                            mb: 1,
                          }}
                        >
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ fontVariantNumeric: 'tabular-nums' }}
                          >
                            Đã bán{' '}
                            <strong>
                              {product.unitsSold.toLocaleString('vi-VN')}
                            </strong>{' '}
                            cái · {product.ordersCount.toLocaleString('vi-VN')}{' '}
                            đơn · Tồn{' '}
                            {product.currentStock.toLocaleString('vi-VN')}
                          </Typography>

                          <Stack
                            direction="row"
                            spacing={1}
                            sx={{ alignItems: 'baseline', flexShrink: 0 }}
                          >
                            <Typography
                              variant="body2"
                              sx={{
                                fontWeight: 800,
                                color: surfaceTokens.successMain,
                                fontVariantNumeric: 'tabular-nums',
                              }}
                            >
                              {formatVnd(product.paidRevenue)}
                            </Typography>
                            <Typography
                              variant="caption"
                              color="text.secondary"
                              sx={{
                                fontWeight: 700,
                                fontVariantNumeric: 'tabular-nums',
                              }}
                            >
                              ({share.toFixed(1)}%)
                            </Typography>
                          </Stack>
                        </Stack>

                        <LinearProgress
                          variant="determinate"
                          value={share}
                          aria-label={`Tỷ trọng doanh thu của ${product.name}: ${share.toFixed(1)}%`}
                          sx={{
                            height: 6,
                            borderRadius: 3,
                            bgcolor: surfaceTokens.borderSubtle,
                            '& .MuiLinearProgress-bar': {
                              borderRadius: 3,
                              bgcolor: isTopRank
                                ? surfaceTokens.successMain
                                : surfaceTokens.primaryMain,
                            },
                          }}
                        />
                      </Box>
                    </Stack>
                  </Box>
                );
              })}
            </Stack>
          )}
        </Paper>
      </Grid>

      {/* Right: Slow-Moving Products (No Paid Orders in Range) */}
      <Grid size={{ xs: 12, lg: 5 }}>
        <Paper
          variant="outlined"
          sx={{
            p: { xs: 2, sm: 3 },
            borderRadius: 3,
            bgcolor: 'background.paper',
            height: '100%',
          }}
        >
          <Stack
            direction="row"
            spacing={1.25}
            sx={{ alignItems: 'center', mb: 2.5 }}
          >
            <Box
              sx={{
                width: 38,
                height: 38,
                borderRadius: 2,
                bgcolor: surfaceTokens.warningSoft,
                color: surfaceTokens.warningMain,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <CampaignOutlinedIcon fontSize="small" />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.3 }}>
                Cần đẩy sale / Ghim Live
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Sản phẩm còn tồn kho chưa phát sinh đơn trong {rangeDays} ngày (
                {slowProducts.length} mặt hàng)
              </Typography>
            </Box>
          </Stack>

          {slowProducts.length === 0 ? (
            <Stack
              spacing={1}
              sx={{ py: 5, px: 2, textAlign: 'center', alignItems: 'center' }}
            >
              <CheckCircleOutlinedIcon
                sx={{ fontSize: 38, color: surfaceTokens.successMain }}
              />
              <Typography
                variant="body2"
                sx={{ fontWeight: 600, color: 'text.primary' }}
              >
                Tất cả sản phẩm còn hàng đều đã có đơn trong kỳ!
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Không có mặt hàng tồn đọng trong {rangeDays} ngày qua.
              </Typography>
            </Stack>
          ) : (
            <Stack spacing={1.25}>
              {slowProducts.map((item) => (
                <Stack
                  key={item.productId}
                  direction="row"
                  spacing={1.25}
                  sx={{
                    p: 1.5,
                    borderRadius: 2,
                    bgcolor: surfaceTokens.pageBg,
                    border: `1px solid ${surfaceTokens.borderSubtle}`,
                    alignItems: 'center',
                  }}
                >
                  <Avatar
                    variant="rounded"
                    src={item.imageUrl || undefined}
                    alt={item.name}
                    sx={{
                      width: 40,
                      height: 40,
                      borderRadius: 1.75,
                      bgcolor: surfaceTokens.cardBg,
                      color: surfaceTokens.textSecondary,
                      border: `1px solid ${surfaceTokens.borderSubtle}`,
                      flexShrink: 0,
                    }}
                  >
                    <Inventory2OutlinedIcon fontSize="small" />
                  </Avatar>

                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography
                      variant="body2"
                      sx={{
                        fontWeight: 600,
                        color: 'text.primary',
                        overflowWrap: 'anywhere',
                        mb: 0.25,
                      }}
                    >
                      {item.name}
                    </Typography>
                    <Stack
                      direction="row"
                      spacing={0.75}
                      sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.25 }}
                    >
                      <Typography
                        variant="caption"
                        sx={{
                          fontFamily: 'monospace',
                          fontWeight: 700,
                          color: 'text.secondary',
                        }}
                      >
                        {item.sku}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        ·
                      </Typography>
                      <Typography
                        variant="caption"
                        sx={{
                          fontWeight: 600,
                          color: 'text.secondary',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {formatVnd(item.price)}
                      </Typography>
                    </Stack>
                  </Box>

                  <Chip
                    label={`Tồn ${item.currentStock.toLocaleString('vi-VN')} cái`}
                    size="small"
                    sx={{
                      flexShrink: 0,
                      fontWeight: 700,
                      fontSize: '0.75rem',
                      fontVariantNumeric: 'tabular-nums',
                      bgcolor: surfaceTokens.cardBg,
                      color: 'text.primary',
                      border: `1px solid ${surfaceTokens.borderStrong}`,
                    }}
                  />
                </Stack>
              ))}
            </Stack>
          )}
        </Paper>
      </Grid>
    </Grid>
  );
};
