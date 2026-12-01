import React, { useState, useEffect } from 'react';
import {
    Avatar,
    Box,
    Button,
    Chip,
    CircularProgress,
    IconButton,
    Paper,
    Stack,
    Tooltip,
    Typography,
} from '@mui/material';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import PushPinRoundedIcon from '@mui/icons-material/PushPinRounded';
import PushPinOutlinedIcon from '@mui/icons-material/PushPinOutlined';
import apiClient from '../../api/client';
import { liveStudioTokens } from '../../theme';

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
    pinnedProductId?: string | null;
    onTogglePin?: (product: LiveProductStock) => void;
    pinBusy?: boolean;
}

export const LiveInventoryList: React.FC<LiveInventoryListProps> = ({
    livestreamId,
    refreshTrigger,
    pinnedProductId = null,
    onTogglePin,
    pinBusy = false,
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

    const hasPinnedInShelf = Boolean(
        pinnedProductId && products.some((item) => item.id === pinnedProductId),
    );

    return (
        <Paper
            sx={{
                p: { xs: 1.5, sm: 2 },
                borderRadius: 3,
                bgcolor: liveStudioTokens.surfaceBg,
                border: `1px solid ${liveStudioTokens.border}`,
                color: liveStudioTokens.textPrimary,
            }}
        >
            <Stack
                direction="row"
                sx={{
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 1.5,
                    gap: 1,
                }}
            >
                <Stack
                    direction="row"
                    spacing={1}
                    useFlexGap
                    sx={{ alignItems: 'center', flexWrap: 'wrap', minWidth: 0 }}
                >
                    <Inventory2OutlinedIcon
                        sx={{ fontSize: 20, color: liveStudioTokens.spotlightAccent, flexShrink: 0 }}
                    />
                    <Typography
                        component="div"
                        variant="subtitle1"
                        sx={{ fontWeight: 700, color: liveStudioTokens.textPrimary }}
                    >
                        Kho sản phẩm phiên Live
                    </Typography>
                    <Chip
                        label={products.length}
                        size="small"
                        sx={{
                            height: 22,
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            fontVariantNumeric: 'tabular-nums',
                            bgcolor: liveStudioTokens.surfaceElevated,
                            color: liveStudioTokens.textSecondary,
                            border: `1px solid ${liveStudioTokens.border}`,
                        }}
                    />
                    {hasPinnedInShelf && (
                        <Chip
                            icon={
                                <PushPinRoundedIcon
                                    sx={{
                                        fontSize: 13,
                                        color: `${liveStudioTokens.spotlightAccent} !important`,
                                    }}
                                />
                            }
                            label="Đang ghim 1 SP"
                            size="small"
                            sx={{
                                height: 22,
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                bgcolor: liveStudioTokens.spotlightSoft,
                                color: liveStudioTokens.spotlightText,
                                border: `1px solid ${liveStudioTokens.spotlightBorder}`,
                            }}
                        />
                    )}
                </Stack>

                <Tooltip title="Làm mới tồn kho">
                    <span>
                        <IconButton
                            size="small"
                            onClick={handleManualRefresh}
                            disabled={loading}
                            aria-label="Làm mới tồn kho"
                            sx={{
                                width: 34,
                                height: 34,
                                minWidth: 34,
                                minHeight: 34,
                                borderRadius: 2,
                                bgcolor: liveStudioTokens.surfaceElevated,
                                border: `1px solid ${liveStudioTokens.border}`,
                                color: liveStudioTokens.textSecondary,
                                '&:hover': {
                                    bgcolor: liveStudioTokens.surfaceHover,
                                    color: liveStudioTokens.textPrimary,
                                },
                                '&.Mui-disabled': {
                                    color: liveStudioTokens.textMuted,
                                },
                            }}
                        >
                            <RefreshIcon fontSize="small" />
                        </IconButton>
                    </span>
                </Tooltip>
            </Stack>

            {loading && products.length === 0 ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', py: 3.5 }}>
                    <CircularProgress size={24} sx={{ color: liveStudioTokens.spotlightAccent }} />
                </Box>
            ) : products.length === 0 ? (
                <Typography
                    component="div"
                    variant="body2"
                    sx={{ color: liveStudioTokens.textSecondary, textAlign: 'center', py: 2.5 }}
                >
                    Chưa chọn sản phẩm nào cho phiên live này.
                </Typography>
            ) : (
                <Stack
                    spacing={1}
                    sx={{
                        maxHeight: 310,
                        overflowY: 'auto',
                        pr: 0.5,
                        scrollbarWidth: 'thin',
                        scrollbarColor: `${liveStudioTokens.borderStrong} transparent`,
                    }}
                >
                    {products.map((p) => {
                        const isPinned = pinnedProductId === p.id;
                        const stockBadge =
                            p.stock <= 0
                                ? {
                                      label: 'Hết hàng',
                                      bgcolor: liveStudioTokens.liveCrimsonSoft,
                                      border: liveStudioTokens.liveCrimsonBorder,
                                      color: '#FDA4AF',
                                  }
                                : p.stock <= 3
                                    ? {
                                          label: `Sắp hết (${p.stock})`,
                                          bgcolor: liveStudioTokens.spotlightSoft,
                                          border: liveStudioTokens.spotlightBorder,
                                          color: liveStudioTokens.spotlightText,
                                      }
                                    : {
                                          label: `Còn ${p.stock}`,
                                          bgcolor: liveStudioTokens.orderEmeraldSoft,
                                          border: liveStudioTokens.orderEmeraldBorder,
                                          color: liveStudioTokens.orderEmeraldText,
                                      };

                        return (
                            <Stack
                                key={p.id}
                                direction={{ xs: 'column', sm: 'row' }}
                                spacing={1.25}
                                sx={{
                                    p: 1.25,
                                    borderRadius: 2.5,
                                    alignItems: { xs: 'stretch', sm: 'center' },
                                    justifyContent: 'space-between',
                                    bgcolor: isPinned
                                        ? liveStudioTokens.spotlightSoft
                                        : liveStudioTokens.surfaceElevated,
                                    border: `1px solid ${
                                        isPinned
                                            ? liveStudioTokens.spotlightBorder
                                            : liveStudioTokens.border
                                    }`,
                                    transition: 'background-color 0.16s ease, border-color 0.16s ease',
                                    '&:hover': {
                                        bgcolor: isPinned
                                            ? 'rgba(249, 115, 22, 0.20)'
                                            : liveStudioTokens.surfaceHover,
                                    },
                                }}
                            >
                                {/* Left: Thumbnail + SKU/Name/Stock */}
                                <Stack
                                    direction="row"
                                    spacing={1.25}
                                    sx={{ alignItems: 'center', minWidth: 0, flex: 1 }}
                                >
                                    <Avatar
                                        variant="rounded"
                                        src={p.imageUrl || undefined}
                                        alt={p.name}
                                        sx={{
                                            width: 40,
                                            height: 40,
                                            borderRadius: 2,
                                            bgcolor: liveStudioTokens.stageBg,
                                            border: `1px solid ${
                                                isPinned
                                                    ? liveStudioTokens.spotlightBorder
                                                    : liveStudioTokens.border
                                            }`,
                                            color: liveStudioTokens.textSecondary,
                                            flexShrink: 0,
                                        }}
                                    >
                                        <Inventory2OutlinedIcon sx={{ fontSize: 19 }} />
                                    </Avatar>

                                    <Box sx={{ minWidth: 0, flex: 1 }}>
                                        <Stack
                                            direction="row"
                                            spacing={0.75}
                                            useFlexGap
                                            sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 0.35 }}
                                        >
                                            <Chip
                                                label={p.sku}
                                                size="small"
                                                sx={{
                                                    height: 20,
                                                    fontSize: '0.7rem',
                                                    fontWeight: 800,
                                                    letterSpacing: '0.02em',
                                                    bgcolor: isPinned
                                                        ? 'rgba(249, 115, 22, 0.22)'
                                                        : liveStudioTokens.primarySoft,
                                                    color: isPinned
                                                        ? liveStudioTokens.spotlightText
                                                        : liveStudioTokens.primaryText,
                                                    border: `1px solid ${
                                                        isPinned
                                                            ? liveStudioTokens.spotlightBorder
                                                            : liveStudioTokens.primaryBorder
                                                    }`,
                                                }}
                                            />
                                            <Chip
                                                label={stockBadge.label}
                                                size="small"
                                                sx={{
                                                    height: 20,
                                                    fontSize: '0.7rem',
                                                    fontWeight: 700,
                                                    fontVariantNumeric: 'tabular-nums',
                                                    bgcolor: stockBadge.bgcolor,
                                                    color: stockBadge.color,
                                                    border: `1px solid ${stockBadge.border}`,
                                                }}
                                            />
                                        </Stack>

                                        <Tooltip title={p.name} placement="top-start">
                                            <Typography
                                                component="div"
                                                variant="body2"
                                                sx={{
                                                    fontWeight: 600,
                                                    color: liveStudioTokens.textPrimary,
                                                    lineHeight: 1.35,
                                                    display: '-webkit-box',
                                                    WebkitLineClamp: 2,
                                                    WebkitBoxOrient: 'vertical',
                                                    overflow: 'hidden',
                                                }}
                                            >
                                                {p.name}
                                            </Typography>
                                        </Tooltip>
                                    </Box>
                                </Stack>

                                {/* Right: Price + 1-Tap Spotlight Pin CTA */}
                                <Stack
                                    direction="row"
                                    spacing={1.25}
                                    sx={{
                                        alignItems: 'center',
                                        justifyContent: { xs: 'space-between', sm: 'flex-end' },
                                        flexShrink: 0,
                                    }}
                                >
                                    <Typography
                                        component="div"
                                        variant="body2"
                                        sx={{
                                            fontWeight: 800,
                                            color: isPinned
                                                ? liveStudioTokens.spotlightText
                                                : liveStudioTokens.textPrimary,
                                            fontVariantNumeric: 'tabular-nums',
                                            whiteSpace: 'nowrap',
                                        }}
                                    >
                                        {p.price.toLocaleString('vi-VN')} ₫
                                    </Typography>

                                    {onTogglePin && (
                                        <Tooltip
                                            title={
                                                isPinned
                                                    ? 'Nhấn để bỏ ghim sản phẩm này khỏi màn hình Live'
                                                    : 'Ghim sản phẩm này lên màn hình người xem'
                                            }
                                        >
                                            <span>
                                                <Button
                                                    size="small"
                                                    variant={isPinned ? 'contained' : 'outlined'}
                                                    disabled={pinBusy}
                                                    aria-pressed={isPinned}
                                                    startIcon={
                                                        isPinned ? (
                                                            <PushPinRoundedIcon sx={{ fontSize: 16 }} />
                                                        ) : (
                                                            <PushPinOutlinedIcon sx={{ fontSize: 16 }} />
                                                        )
                                                    }
                                                    onClick={() => onTogglePin(p)}
                                                    sx={{
                                                        minHeight: 34,
                                                        minWidth: 106,
                                                        px: 1.4,
                                                        borderRadius: 2,
                                                        fontWeight: 700,
                                                        fontSize: '0.78rem',
                                                        whiteSpace: 'nowrap',
                                                        ...(isPinned
                                                            ? {
                                                                  bgcolor: liveStudioTokens.spotlightCta,
                                                                  color: '#FFFFFF',
                                                                  boxShadow:
                                                                      '0 4px 14px rgba(234, 88, 12, 0.35)',
                                                                  '&:hover': {
                                                                      bgcolor:
                                                                          liveStudioTokens.spotlightCtaHover,
                                                                  },
                                                              }
                                                            : {
                                                                  bgcolor: 'transparent',
                                                                  borderColor:
                                                                      liveStudioTokens.borderStrong,
                                                                  color: liveStudioTokens.textPrimary,
                                                                  '&:hover': {
                                                                      borderColor:
                                                                          liveStudioTokens.spotlightBorder,
                                                                      bgcolor:
                                                                          liveStudioTokens.spotlightSoft,
                                                                      color: liveStudioTokens.spotlightText,
                                                                  },
                                                              }),
                                                        '&.Mui-disabled': {
                                                            opacity: 0.5,
                                                            color: liveStudioTokens.textMuted,
                                                            borderColor: liveStudioTokens.border,
                                                        },
                                                    }}
                                                >
                                                    {isPinned ? 'Đang ghim' : 'Ghim'}
                                                </Button>
                                            </span>
                                        </Tooltip>
                                    )}
                                </Stack>
                            </Stack>
                        );
                    })}
                </Stack>
            )}
        </Paper>
    );
};
