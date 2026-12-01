import React from 'react';
import { Box, Typography, Paper, Stack, Chip, Tooltip } from '@mui/material';
import ShoppingCartOutlined from '@mui/icons-material/ShoppingCartOutlined';
import CheckCircleOutlined from '@mui/icons-material/CheckCircleOutlined';
import QrCode2Outlined from '@mui/icons-material/QrCode2Outlined';
import { liveStudioTokens } from '../../theme';
import { formatTimeHHMM } from '../../utils/liveFormatters';

export interface OrderNotification {
    orderId: string;
    productName: string;
    sku: string;
    price: number;
    totalAmount: number;
    buyerName: string;
    phone: string;
    createdAt: Date | string;
}

interface RecentOrdersListProps {
    latestOrder: OrderNotification | null;
    recentOrders: OrderNotification[];
    embedded?: boolean;
}

export const RecentOrdersList: React.FC<RecentOrdersListProps> = ({
    latestOrder,
    recentOrders,
    embedded = false,
}) => {
    const totalRevenue = recentOrders.reduce(
        (sum, ord) => sum + (typeof ord.totalAmount === 'number' ? ord.totalAmount : ord.price),
        0,
    );

    return (
        <Paper
            sx={{
                height: embedded ? '100%' : { xs: 'auto', lg: '100%' },
                maxHeight: embedded ? 'none' : { xs: 420, lg: 640 },
                minHeight: embedded ? 0 : { lg: 460 },
                flex: embedded ? 1 : undefined,
                display: 'flex',
                flexDirection: 'column',
                bgcolor: embedded ? 'transparent' : liveStudioTokens.surfaceBg,
                border: embedded ? 'none' : `1px solid ${liveStudioTokens.border}`,
                borderRadius: embedded ? 0 : 3,
                overflow: 'hidden',
                color: liveStudioTokens.textPrimary,
            }}
        >
            {/* Header or Compact Provisional Revenue KPI Strip */}
            <Stack
                spacing={0.5}
                sx={{
                    px: 1.75,
                    py: embedded ? 1.15 : 1.5,
                    borderBottom: `1px solid ${liveStudioTokens.border}`,
                    bgcolor: embedded ? liveStudioTokens.orderEmeraldSoft : 'transparent',
                }}
            >
                {!embedded && (
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <ShoppingCartOutlined
                            fontSize="small"
                            sx={{ color: liveStudioTokens.orderEmerald }}
                        />
                        <Typography
                            variant="subtitle1"
                            sx={{ fontWeight: 700, color: liveStudioTokens.textPrimary }}
                        >
                            Đơn hàng chốt tự động ({recentOrders.length})
                        </Typography>
                    </Stack>
                )}

                <Stack
                    direction="row"
                    spacing={1}
                    sx={{ alignItems: 'center', justifyContent: 'space-between' }}
                >
                    <Typography
                        variant="caption"
                        sx={{
                            color: liveStudioTokens.orderEmeraldText,
                            fontWeight: 600,
                        }}
                    >
                        Tổng doanh thu tạm tính
                    </Typography>
                    <Typography
                        variant="body2"
                        sx={{
                            color: liveStudioTokens.orderEmeraldText,
                            fontWeight: 800,
                            fontVariantNumeric: 'tabular-nums',
                        }}
                    >
                        {totalRevenue.toLocaleString('vi-VN')} ₫
                    </Typography>
                </Stack>
            </Stack>

            <Box
                sx={{
                    flexGrow: 1,
                    minHeight: 0,
                    overflowY: 'auto',
                    p: 1.5,
                    scrollbarWidth: 'thin',
                    scrollbarColor: `${liveStudioTokens.borderStrong} transparent`,
                }}
            >
                {latestOrder && (
                    <Stack
                        direction="row"
                        spacing={1}
                        sx={{
                            mb: 1.5,
                            p: 1.25,
                            borderRadius: 2,
                            alignItems: 'flex-start',
                            bgcolor: liveStudioTokens.orderEmeraldSoft,
                            border: `1px solid ${liveStudioTokens.orderEmeraldBorder}`,
                            color: liveStudioTokens.orderEmeraldText,
                        }}
                    >
                        <ShoppingCartOutlined
                            sx={{
                                fontSize: 18,
                                mt: 0.2,
                                flexShrink: 0,
                                color: liveStudioTokens.orderEmerald,
                            }}
                        />
                        <Typography
                            variant="body2"
                            sx={{
                                fontSize: '0.82rem',
                                lineHeight: 1.45,
                                color: liveStudioTokens.orderEmeraldText,
                                fontVariantNumeric: 'tabular-nums',
                            }}
                        >
                            Đơn mới:{' '}
                            <Box component="strong" sx={{ color: '#FFFFFF' }}>
                                {latestOrder.buyerName}
                            </Box>{' '}
                            ({latestOrder.phone}) đã chốt{' '}
                            <Box component="strong" sx={{ color: '#FFFFFF' }}>
                                {latestOrder.productName}
                            </Box>{' '}
                            ({latestOrder.sku}) — {latestOrder.price.toLocaleString('vi-VN')} ₫
                        </Typography>
                    </Stack>
                )}

                {recentOrders.length === 0 ? (
                    <Stack
                        spacing={1}
                        sx={{
                            color: liveStudioTokens.textSecondary,
                            py: 6,
                            px: 2,
                            textAlign: 'center',
                            alignItems: 'center',
                        }}
                    >
                        <ShoppingCartOutlined
                            sx={{ fontSize: 34, color: liveStudioTokens.textMuted }}
                        />
                        <Typography variant="body2" sx={{ color: liveStudioTokens.textSecondary }}>
                            Chưa có đơn hàng nào được chốt trong phiên live này.
                        </Typography>
                    </Stack>
                ) : (
                    <Stack spacing={1.15}>
                        {recentOrders.map((ord) => {
                            const amount =
                                typeof ord.totalAmount === 'number' ? ord.totalAmount : ord.price;
                            const timeLabel = formatTimeHHMM(ord.createdAt);

                            return (
                                <Box
                                    key={ord.orderId}
                                    sx={{
                                        p: 1.5,
                                        borderRadius: 2.25,
                                        bgcolor: liveStudioTokens.surfaceElevated,
                                        border: `1px solid ${liveStudioTokens.border}`,
                                        borderLeft: `3px solid ${liveStudioTokens.orderEmerald}`,
                                        transition: 'background-color 0.15s ease',
                                        '&:hover': {
                                            bgcolor: liveStudioTokens.surfaceHover,
                                        },
                                    }}
                                >
                                    <Stack
                                        direction="row"
                                        spacing={1}
                                        sx={{
                                            justifyContent: 'space-between',
                                            alignItems: 'flex-start',
                                            mb: 0.65,
                                        }}
                                    >
                                        <Stack
                                            direction="row"
                                            spacing={0.75}
                                            sx={{ alignItems: 'center', minWidth: 0 }}
                                        >
                                            <CheckCircleOutlined
                                                sx={{
                                                    fontSize: 17,
                                                    flexShrink: 0,
                                                    color: liveStudioTokens.orderEmerald,
                                                }}
                                            />
                                            <Typography
                                                variant="subtitle2"
                                                sx={{
                                                    fontWeight: 700,
                                                    color: liveStudioTokens.textPrimary,
                                                    overflowWrap: 'anywhere',
                                                    lineHeight: 1.35,
                                                }}
                                            >
                                                {ord.productName}
                                            </Typography>
                                        </Stack>
                                        <Chip
                                            label={ord.sku}
                                            size="small"
                                            sx={{
                                                height: 22,
                                                fontWeight: 700,
                                                fontSize: '0.72rem',
                                                flexShrink: 0,
                                                bgcolor: liveStudioTokens.orderEmeraldSoft,
                                                color: liveStudioTokens.orderEmeraldText,
                                                border: `1px solid ${liveStudioTokens.orderEmeraldBorder}`,
                                            }}
                                        />
                                    </Stack>

                                    <Typography
                                        variant="body2"
                                        sx={{
                                            mb: 0.75,
                                            fontSize: '0.82rem',
                                            color: liveStudioTokens.textSecondary,
                                        }}
                                    >
                                        Khách:{' '}
                                        <Box
                                            component="strong"
                                            sx={{ color: liveStudioTokens.textPrimary }}
                                        >
                                            {ord.buyerName}
                                        </Box>{' '}
                                        • {ord.phone}
                                    </Typography>

                                    <Stack
                                        direction="row"
                                        spacing={1}
                                        sx={{
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                        }}
                                    >
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                color: liveStudioTokens.orderEmeraldText,
                                                fontWeight: 800,
                                                fontSize: '0.82rem',
                                                fontVariantNumeric: 'tabular-nums',
                                            }}
                                        >
                                            {amount.toLocaleString('vi-VN')} ₫
                                        </Typography>

                                        <Stack
                                            direction="row"
                                            spacing={0.75}
                                            sx={{ alignItems: 'center' }}
                                        >
                                            <Tooltip title="Đã gửi mã VietQR qua Inbox">
                                                <QrCode2Outlined
                                                    aria-label="Đã gửi mã VietQR qua Inbox"
                                                    sx={{
                                                        fontSize: 17,
                                                        color: liveStudioTokens.orderEmerald,
                                                    }}
                                                />
                                            </Tooltip>
                                            {timeLabel && (
                                                <Typography
                                                    variant="caption"
                                                    sx={{
                                                        color: liveStudioTokens.textSecondary,
                                                        fontSize: '0.73rem',
                                                        fontVariantNumeric: 'tabular-nums',
                                                    }}
                                                >
                                                    {timeLabel}
                                                </Typography>
                                            )}
                                        </Stack>
                                    </Stack>
                                </Box>
                            );
                        })}
                    </Stack>
                )}
            </Box>
        </Paper>
    );
};
