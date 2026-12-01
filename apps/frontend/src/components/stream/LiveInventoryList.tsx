import React, { useState, useEffect } from 'react';
import {
    Avatar,
    Paper,
    Typography,
    Box,
    Stack,
    Chip,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableRow,
    CircularProgress,
    IconButton,
    Tooltip,
} from '@mui/material';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import apiClient from '../../api/client';

export interface LiveProductStock {
    id: string;
    sku: string;
    name: string;
    price: number;
    stock: number;
    imageUrl?: string | null;
}

interface LiveInventoryListProps {
    livestreamId: string | null;
    refreshTrigger?: number | unknown;
}

export const LiveInventoryList: React.FC<LiveInventoryListProps> = ({
    livestreamId,
    refreshTrigger,
}) => {
    const [products, setProducts] = useState<LiveProductStock[]>([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        if (!livestreamId) {
            setProducts([]);
            return;
        }
        let isMounted = true;
        setLoading(true);
        apiClient
            .get<LiveProductStock[]>(`/livestreams/${livestreamId}/products`)
            .then((res) => {
                if (isMounted) setProducts(res.data || []);
            })
            .catch(() => {
                if (isMounted) setProducts([]);
            })
            .finally(() => {
                if (isMounted) setLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, [livestreamId, refreshTrigger]);

    const handleManualRefresh = () => {
        if (!livestreamId) return;
        setLoading(true);
        apiClient
            .get<LiveProductStock[]>(`/livestreams/${livestreamId}/products`)
            .then((res) => {
                setProducts(res.data || []);
            })
            .catch(() => {
                setProducts([]);
            })
            .finally(() => {
                setLoading(false);
            });
    };

    if (!livestreamId) return null;

    return (
        <Paper
            variant="outlined"
            sx={{
                p: 2,
                borderRadius: 3,
                bgcolor: 'background.paper',
            }}
        >
            <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <Inventory2OutlinedIcon color="primary" sx={{ fontSize: 20 }} />
                    <Typography component="div" variant="subtitle1" sx={{ fontWeight: 700 }}>
                        Kho sản phẩm phiên Live ({products.length})
                    </Typography>
                </Stack>
                <Tooltip title="Làm mới tồn kho">
                    <IconButton size="small" onClick={handleManualRefresh} disabled={loading}>
                        <RefreshIcon fontSize="small" />
                    </IconButton>
                </Tooltip>
            </Stack>

            {loading && products.length === 0 ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 3 }}>
                    <CircularProgress size={24} />
                </Box>
            ) : products.length === 0 ? (
                <Typography component="div" variant="body2" sx={{ color: 'text.secondary', textAlign: 'center', py: 2 }}>
                    Chưa chọn sản phẩm nào cho phiên live này.
                </Typography>
            ) : (
                <TableContainer sx={{ maxHeight: 280 }}>
                    <Table size="small" stickyHeader>
                        <TableHead>
                            <TableRow>
                                <TableCell sx={{ fontWeight: 700 }}>SKU</TableCell>
                                <TableCell sx={{ fontWeight: 700 }}>Sản phẩm</TableCell>
                                <TableCell align="right" sx={{ fontWeight: 700 }}>Giá</TableCell>
                                <TableCell align="right" sx={{ fontWeight: 700 }}>Còn</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {products.map((p) => {
                                const stockChip =
                                    p.stock <= 0
                                        ? { label: 'Hết hàng', color: 'error' as const }
                                        : p.stock <= 3
                                            ? { label: `Sắp hết (${p.stock})`, color: 'warning' as const }
                                            : { label: String(p.stock), color: 'success' as const };

                                return (
                                    <TableRow key={p.id} hover>
                                        <TableCell sx={{ whiteSpace: 'nowrap' }}>
                                            <Chip
                                                label={p.sku}
                                                size="small"
                                                color="primary"
                                                variant="outlined"
                                                sx={{ fontWeight: 700, height: 22 }}
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
                                                <Avatar
                                                    variant="rounded"
                                                    src={p.imageUrl || undefined}
                                                    alt={p.name}
                                                    sx={{
                                                        width: 36,
                                                        height: 36,
                                                        borderRadius: 1.5,
                                                        bgcolor: 'action.hover',
                                                        color: 'text.secondary',
                                                        flexShrink: 0,
                                                    }}
                                                >
                                                    <Inventory2OutlinedIcon sx={{ fontSize: 18 }} />
                                                </Avatar>
                                                <Tooltip title={p.name} placement="top-start">
                                                    <Typography
                                                        component="div"
                                                        variant="body2"
                                                        sx={{
                                                            fontWeight: 600,
                                                            display: '-webkit-box',
                                                            WebkitLineClamp: 2,
                                                            WebkitBoxOrient: 'vertical',
                                                            overflow: 'hidden',
                                                            minWidth: 120,
                                                        }}
                                                    >
                                                        {p.name}
                                                    </Typography>
                                                </Tooltip>
                                            </Stack>
                                        </TableCell>
                                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                            <Typography
                                                component="div"
                                                variant="caption"
                                                sx={{ fontWeight: 700, color: 'error.main', fontVariantNumeric: 'tabular-nums' }}
                                            >
                                                {p.price.toLocaleString('vi-VN')} ₫
                                            </Typography>
                                        </TableCell>
                                        <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                                            <Chip
                                                label={stockChip.label}
                                                size="small"
                                                color={stockChip.color}
                                                variant="outlined"
                                                sx={{
                                                    height: 22,
                                                    fontSize: '0.75rem',
                                                    fontWeight: 700,
                                                    fontVariantNumeric: 'tabular-nums',
                                                }}
                                            />
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}
        </Paper>
    );
};
