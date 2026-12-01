import React from 'react';
import { Box, Typography, Paper, Stack, Alert, Chip, Tooltip } from '@mui/material';
import ShoppingCartOutlined from '@mui/icons-material/ShoppingCartOutlined';
import CheckCircleOutlined from '@mui/icons-material/CheckCircleOutlined';
import QrCode2Outlined from '@mui/icons-material/QrCode2Outlined';
import { surfaceTokens } from '../../theme';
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
}

export const RecentOrdersList: React.FC<RecentOrdersListProps> = ({ latestOrder, recentOrders }) => {
    const totalRevenue = recentOrders.reduce(
        (sum, ord) => sum + (typeof ord.totalAmount === 'number' ? ord.totalAmount : ord.price),
        0,
    );

    return (
        <Paper
            variant="outlined"
            sx={{
                height: { xs: 'auto', lg: '100%' },
                maxHeight: { xs: 420, lg: 640 },
                minHeight: { lg: 460 },
                display: 'flex',
                flexDirection: 'column',
                bgcolor: 'background.paper',
                borderRadius: 3,
                overflow: 'hidden',
            }}
        >
            <Stack
                spacing={0.5}
                sx={{
                    px: 2,
                    py: 1.5,
                    borderBottom: 1,
                    borderColor: 'divider',
                }}
            >
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <ShoppingCartOutlined color="success" fontSize="small" />
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
                        Đơn hàng chốt tự động ({recentOrders.length})
                    </Typography>
                </Stack>
                <Typography
                    variant="caption"
                    sx={{
                        color: surfaceTokens.successText,
                        fontWeight: 700,
                        fontVariantNumeric: 'tabular-nums',
                    }}
                >
                    Tổng tạm tính: {totalRevenue.toLocaleString('vi-VN')} ₫
                </Typography>
            </Stack>

            <Box sx={{ flexGrow: 1, overflowY: 'auto', p: 1.5 }}>
                {latestOrder && (
                    <Alert
                        icon={<ShoppingCartOutlined />}
                        severity="success"
                        variant="outlined"
                        sx={{
                            mb: 1.5,
                            borderRadius: 2,
                            bgcolor: surfaceTokens.successSoft,
                            borderColor: surfaceTokens.successMain,
                            color: surfaceTokens.successText,
                            fontSize: '0.875rem',
                        }}
                    >
                        Đơn mới: <strong>{latestOrder.buyerName}</strong> ({latestOrder.phone}) đã chốt{' '}
                        <strong>{latestOrder.productName}</strong> ({latestOrder.sku}) —{' '}
                        {latestOrder.price.toLocaleString('vi-VN')} ₫
                    </Alert>
                )}

                {recentOrders.length === 0 ? (
                    <Stack
                        spacing={1}
                        sx={{ color: 'text.secondary', py: 6, px: 2, textAlign: 'center', alignItems: 'center' }}
                    >
                        <ShoppingCartOutlined sx={{ fontSize: 32, color: 'text.disabled' }} />
                        <Typography variant="body2">
                            Chưa có đơn hàng nào được chốt trong phiên live này.
                        </Typography>
                    </Stack>
                ) : (
                    <Stack spacing={1.25}>
                        {recentOrders.map((ord) => {
                            const amount = typeof ord.totalAmount === 'number' ? ord.totalAmount : ord.price;
                            const timeLabel = formatTimeHHMM(ord.createdAt);

                            return (
                                <Paper
                                    key={ord.orderId}
                                    variant="outlined"
                                    sx={{
                                        p: 1.75,
                                        borderRadius: 2,
                                        bgcolor: 'background.paper',
                                        borderLeft: `4px solid ${surfaceTokens.successMain}`,
                                    }}
                                >
                                    <Stack
                                        direction="row"
                                        spacing={1}
                                        sx={{ justifyContent: 'space-between', alignItems: 'flex-start', mb: 0.75 }}
                                    >
                                        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
                                            <CheckCircleOutlined color="success" sx={{ fontSize: 18, flexShrink: 0 }} />
                                            <Typography variant="subtitle2" sx={{ fontWeight: 700, overflowWrap: 'anywhere' }}>
                                                {ord.productName}
                                            </Typography>
                                        </Stack>
                                        <Chip
                                            label={ord.sku}
                                            size="small"
                                            color="success"
                                            variant="outlined"
                                            sx={{ fontWeight: 700, fontSize: '0.75rem', flexShrink: 0 }}
                                        />
                                    </Stack>
                                    <Typography variant="body2" color="text.primary" sx={{ mb: 0.75 }}>
                                        Khách hàng: <strong>{ord.buyerName}</strong> • {ord.phone}
                                    </Typography>
                                    <Stack
                                        direction="row"
                                        spacing={1}
                                        sx={{ alignItems: 'center', justifyContent: 'space-between' }}
                                    >
                                        <Typography
                                            variant="caption"
                                            sx={{
                                                color: surfaceTokens.successText,
                                                fontWeight: 700,
                                                fontSize: '0.75rem',
                                                fontVariantNumeric: 'tabular-nums',
                                            }}
                                        >
                                            {amount.toLocaleString('vi-VN')} ₫
                                        </Typography>
                                        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
                                            <Tooltip title="Đã gửi mã VietQR qua Inbox">
                                                <QrCode2Outlined
                                                    aria-label="Đã gửi mã VietQR qua Inbox"
                                                    sx={{ fontSize: 17, color: surfaceTokens.successMain }}
                                                />
                                            </Tooltip>
                                            {timeLabel && (
                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                    sx={{ fontSize: '0.75rem', fontVariantNumeric: 'tabular-nums' }}
                                                >
                                                    {timeLabel}
                                                </Typography>
                                            )}
                                        </Stack>
                                    </Stack>
                                </Paper>
                            );
                        })}
                    </Stack>
                )}
            </Box>
        </Paper>
    );
};
