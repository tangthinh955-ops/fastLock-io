import React, { useEffect, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import apiClient from '../../api/client';
import { surfaceTokens } from '../../theme';
import type { LiveProductItem } from './LiveProductsCatalogModal';

export interface LivePinnedProductStripProps {
  livestreamId?: string | null;
  stockVersion?: number;
  onQuickOrder: (sku: string) => void;
  onOpenCatalog: () => void;
}

export const LivePinnedProductStrip: React.FC<LivePinnedProductStripProps> = ({
  livestreamId,
  stockVersion = 0,
  onQuickOrder,
  onOpenCatalog,
}) => {
  const [products, setProducts] = useState<LiveProductItem[]>([]);

  useEffect(() => {
    if (!livestreamId) {
      setProducts([]);
      return;
    }

    let isMounted = true;
    apiClient
      .get<LiveProductItem[]>(`/livestreams/${livestreamId}/products`)
      .then((res) => {
        if (isMounted) {
          setProducts(Array.isArray(res.data) ? res.data : []);
        }
      })
      .catch(() => {
        if (isMounted) {
          setProducts([]);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [livestreamId, stockVersion]);

  if (!livestreamId || products.length === 0) {
    return null;
  }

  return (
    <Paper
      variant="outlined"
      sx={{
        flexShrink: 0,
        borderRadius: { xs: 0, md: 2.5 },
        borderLeft: { xs: 'none', md: `1px solid ${surfaceTokens.borderSubtle}` },
        borderRight: { xs: 'none', md: `1px solid ${surfaceTokens.borderSubtle}` },
        borderTop: { xs: `1px solid ${surfaceTokens.borderSubtle}` },
        borderBottom: { xs: 'none', md: `1px solid ${surfaceTokens.borderSubtle}` },
        bgcolor: 'background.paper',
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
        <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', minWidth: 0 }}>
          <ShoppingBagOutlinedIcon
            sx={{ fontSize: 16, color: 'primary.main', flexShrink: 0 }}
          />
          <Typography
            variant="caption"
            noWrap
            sx={{ fontWeight: 700, color: 'text.primary', fontSize: '0.78rem' }}
          >
            Sản phẩm đang Live ({products.length})
          </Typography>
        </Stack>

        <Button
          size="small"
          color="primary"
          onClick={onOpenCatalog}
          sx={{
            minHeight: { xs: 28, md: 26 },
            py: 0,
            px: 0.75,
            fontSize: '0.75rem',
            fontWeight: 700,
            flexShrink: 0,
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
        }}
      >
        {products.map((product) => {
          const isOutOfStock = product.stock <= 0;
          const isLowStock = product.stock > 0 && product.stock <= 3;

          return (
            <Paper
              key={product.id}
              variant="outlined"
              sx={{
                minWidth: 210,
                maxWidth: 240,
                flexShrink: 0,
                p: 0.875,
                borderRadius: 2,
                bgcolor: surfaceTokens.pageBg,
                borderColor: surfaceTokens.borderSubtle,
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                transition: 'border-color 0.15s ease',
                '&:hover': {
                  borderColor: 'primary.main',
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
                  bgcolor: surfaceTokens.primarySoft,
                  color: surfaceTokens.primaryMain,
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
                  <Chip
                    label={product.sku}
                    size="small"
                    color="primary"
                    variant="outlined"
                    sx={{
                      height: 18,
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      flexShrink: 0,
                      '& .MuiChip-label': { px: 0.6 },
                    }}
                  />
                  <Typography
                    variant="caption"
                    noWrap
                    title={product.name}
                    sx={{
                      fontWeight: 700,
                      color: 'text.primary',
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
                        color: 'error.main',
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
                          ? 'error.main'
                          : isLowStock
                            ? 'warning.main'
                            : surfaceTokens.textMuted,
                      }}
                    >
                      {isOutOfStock ? 'Hết hàng' : `Còn ${product.stock}`}
                    </Typography>
                  </Box>

                  <Button
                    size="small"
                    variant="contained"
                    color="primary"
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
