import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import PushPinRoundedIcon from '@mui/icons-material/PushPinRounded';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import apiClient from '../../api/client';
import { liveStudioTokens } from '../../theme';
import type { LiveProductItem } from './LiveProductsCatalogModal';

export interface LivePinnedProductStripProps {
  livestreamId?: string | null;
  stockVersion?: number;
  pinnedProductId?: string | null;
  onProductsSynced?: (products: LiveProductItem[]) => void;
  onQuickOrder: (sku: string) => void;
  onOpenCatalog: () => void;
}

export const LivePinnedProductStrip: React.FC<LivePinnedProductStripProps> = ({
  livestreamId,
  stockVersion = 0,
  pinnedProductId = null,
  onProductsSynced,
  onQuickOrder,
  onOpenCatalog,
}) => {
  const [products, setProducts] = useState<LiveProductItem[]>([]);
  const onProductsSyncedRef = useRef(onProductsSynced);
  onProductsSyncedRef.current = onProductsSynced;

  useEffect(() => {
    if (!livestreamId) {
      setProducts([]);
      onProductsSyncedRef.current?.([]);
      return;
    }

    let isMounted = true;
    apiClient
      .get<LiveProductItem[]>(`/livestreams/${livestreamId}/products`)
      .then((res) => {
        if (!isMounted) return;
        const nextProducts = Array.isArray(res.data) ? res.data : [];
        setProducts(nextProducts);
        onProductsSyncedRef.current?.(nextProducts);
      })
      .catch(() => {
        if (!isMounted) return;
        setProducts([]);
        onProductsSyncedRef.current?.([]);
      });

    return () => {
      isMounted = false;
    };
  }, [livestreamId, stockVersion]);

  const sortedProducts = useMemo(() => {
    if (!pinnedProductId) return products;
    return [...products].sort((a, b) => {
      if (a.id === pinnedProductId && b.id !== pinnedProductId) return -1;
      if (b.id === pinnedProductId && a.id !== pinnedProductId) return 1;
      return 0;
    });
  }, [products, pinnedProductId]);

  if (!livestreamId || products.length === 0) {
    return null;
  }

  return (
    <Paper
      variant="outlined"
      sx={{
        flexShrink: 0,
        borderRadius: { xs: 0, md: 2.5 },
        borderLeft: { xs: 'none', md: `1px solid ${liveStudioTokens.border}` },
        borderRight: { xs: 'none', md: `1px solid ${liveStudioTokens.border}` },
        borderTop: `1px solid ${liveStudioTokens.border}`,
        borderBottom: { xs: 'none', md: `1px solid ${liveStudioTokens.border}` },
        bgcolor: liveStudioTokens.surfaceBg,
        color: liveStudioTokens.textPrimary,
        px: { xs: 1.25, md: 1.5 },
        py: { xs: 0.75, md: 1 },
      }}
    >
      <Stack
        direction="row"
        spacing={1}
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          mb: 0.75,
        }}
      >
        <Stack
          direction="row"
          spacing={0.75}
          sx={{ alignItems: 'center', minWidth: 0 }}
        >
          <ShoppingBagOutlinedIcon
            sx={{
              fontSize: 16,
              color: liveStudioTokens.primaryText,
              flexShrink: 0,
            }}
          />
          <Typography
            variant="caption"
            noWrap
            sx={{
              fontWeight: 700,
              color: liveStudioTokens.textPrimary,
              fontSize: '0.78rem',
            }}
          >
            Sản phẩm đang Live ({products.length})
          </Typography>
        </Stack>

        <Button
          size="small"
          onClick={onOpenCatalog}
          sx={{
            minHeight: { xs: 28, md: 26 },
            py: 0,
            px: 0.9,
            fontSize: '0.75rem',
            fontWeight: 700,
            color: liveStudioTokens.primaryText,
            flexShrink: 0,
            '&:hover': {
              bgcolor: liveStudioTokens.primarySoft,
            },
          }}
        >
          Xem tất cả
        </Button>
      </Stack>

      <Box
        sx={{
          display: 'flex',
          gap: 1,
          overflowX: 'auto',
          pb: 0.25,
          scrollbarWidth: 'thin',
          scrollbarColor: `${liveStudioTokens.borderStrong} transparent`,
        }}
      >
        {sortedProducts.map((product) => {
          const isOutOfStock = product.stock <= 0;
          const isLowStock = product.stock > 0 && product.stock <= 3;
          const isPinned = Boolean(
            pinnedProductId && product.id === pinnedProductId,
          );

          return (
            <Paper
              key={product.id}
              variant="outlined"
              sx={{
                minWidth: isPinned ? 232 : 210,
                maxWidth: 260,
                flexShrink: 0,
                p: 0.875,
                borderRadius: 2,
                bgcolor: isPinned
                  ? liveStudioTokens.spotlightSoft
                  : liveStudioTokens.surfaceElevated,
                border: isPinned
                  ? `1.5px solid ${liveStudioTokens.spotlightAccent}`
                  : `1px solid ${liveStudioTokens.border}`,
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                transition: 'border-color 0.15s ease, background-color 0.15s ease',
                '&:hover': {
                  borderColor: isPinned
                    ? liveStudioTokens.spotlightAccent
                    : liveStudioTokens.borderStrong,
                  bgcolor: isPinned
                    ? 'rgba(249, 115, 22, 0.22)'
                    : liveStudioTokens.surfaceHover,
                },
              }}
            >
              <Avatar
                variant="rounded"
                src={product.imageUrl || undefined}
                alt={product.name}
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: 1.5,
                  bgcolor: isPinned
                    ? liveStudioTokens.stageBg
                    : liveStudioTokens.surfaceBg,
                  color: isPinned
                    ? liveStudioTokens.spotlightText
                    : liveStudioTokens.primaryText,
                  border: `1px solid ${
                    isPinned
                      ? liveStudioTokens.spotlightBorder
                      : liveStudioTokens.border
                  }`,
                  flexShrink: 0,
                }}
              >
                <ShoppingBagOutlinedIcon fontSize="small" />
              </Avatar>

              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Stack
                  direction="row"
                  spacing={0.5}
                  sx={{ alignItems: 'center', minWidth: 0 }}
                >
                  {isPinned && (
                    <Chip
                      icon={
                        <PushPinRoundedIcon
                          sx={{
                            fontSize: '12px !important',
                            color: '#FFFFFF !important',
                            transform: 'rotate(20deg)',
                          }}
                        />
                      }
                      label="Đang ghim"
                      size="small"
                      sx={{
                        height: 18,
                        fontSize: '0.64rem',
                        fontWeight: 800,
                        flexShrink: 0,
                        bgcolor: liveStudioTokens.spotlightCta,
                        color: '#FFFFFF',
                        '& .MuiChip-label': { pl: 0.35, pr: 0.6 },
                        '& .MuiChip-icon': { ml: 0.4, mr: 0 },
                      }}
                    />
                  )}
                  <Chip
                    label={product.sku}
                    size="small"
                    variant="outlined"
                    sx={{
                      height: 18,
                      fontSize: '0.66rem',
                      fontWeight: 700,
                      flexShrink: 0,
                      bgcolor: isPinned
                        ? liveStudioTokens.spotlightSoft
                        : liveStudioTokens.primarySoft,
                      borderColor: isPinned
                        ? liveStudioTokens.spotlightBorder
                        : liveStudioTokens.primaryBorder,
                      color: isPinned
                        ? liveStudioTokens.spotlightText
                        : liveStudioTokens.primaryText,
                      '& .MuiChip-label': { px: 0.6 },
                    }}
                  />
                  <Typography
                    variant="caption"
                    noWrap
                    title={product.name}
                    sx={{
                      fontWeight: 700,
                      color: liveStudioTokens.textPrimary,
                      fontSize: '0.75rem',
                      minWidth: 0,
                    }}
                  >
                    {product.name}
                  </Typography>
                </Stack>

                <Stack
                  direction="row"
                  spacing={0.75}
                  sx={{
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    mt: 0.5,
                  }}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography
                      variant="caption"
                      sx={{
                        display: 'block',
                        fontWeight: 800,
                        fontSize: '0.78rem',
                        color: isPinned
                          ? liveStudioTokens.spotlightText
                          : liveStudioTokens.textPrimary,
                        lineHeight: 1.2,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {product.price.toLocaleString('vi-VN')} đ
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        display: 'block',
                        fontSize: '0.68rem',
                        fontWeight: 600,
                        lineHeight: 1.2,
                        color: isOutOfStock
                          ? '#FDA4AF'
                          : isLowStock
                            ? liveStudioTokens.spotlightText
                            : liveStudioTokens.textSecondary,
                      }}
                    >
                      {isOutOfStock ? 'Hết hàng' : `Còn ${product.stock}`}
                    </Typography>
                  </Box>

                  <Button
                    size="small"
                    variant="contained"
                    disabled={isOutOfStock}
                    onClick={() => onQuickOrder(product.sku)}
                    sx={{
                      minHeight: { xs: 32, md: 28 },
                      minWidth: 'auto',
                      px: 1.25,
                      py: 0.25,
                      fontSize: '0.74rem',
                      fontWeight: 700,
                      borderRadius: 1.5,
                      flexShrink: 0,
                      color: '#FFFFFF',
                      bgcolor: isPinned
                        ? liveStudioTokens.spotlightCta
                        : '#2563EB',
                      '&:hover': {
                        bgcolor: isPinned
                          ? liveStudioTokens.spotlightCtaHover
                          : '#1D4ED8',
                      },
                      '&.Mui-disabled': {
                        bgcolor: 'rgba(148, 163, 184, 0.16)',
                        color: liveStudioTokens.textMuted,
                      },
                    }}
                  >
                    Chốt
                  </Button>
                </Stack>
              </Box>
            </Paper>
          );
        })}
      </Box>
    </Paper>
  );
};
