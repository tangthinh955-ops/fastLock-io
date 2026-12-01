import React, { useEffect, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import ClearRoundedIcon from '@mui/icons-material/ClearRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import apiClient from '../../api/client';
import { surfaceTokens } from '../../theme';

export interface LiveProductItem {
  id: string;
  sku: string;
  name: string;
  price: number;
  stock: number;
  imageUrl?: string | null;
}

interface LiveProductsCatalogModalProps {
  open: boolean;
  livestreamId?: string | null;
  shopName?: string;
  stockVersion?: number;
  onClose: () => void;
  onSelectSku: (sku: string) => void;
}

export const LiveProductsCatalogModal: React.FC<LiveProductsCatalogModalProps> = ({
  open,
  livestreamId,
  shopName,
  stockVersion = 0,
  onClose,
  onSelectSku,
}) => {
  const [products, setProducts] = useState<LiveProductItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (!open || !livestreamId) return;
    let isMounted = true;
    setLoading(true);
    apiClient
      .get<LiveProductItem[]>(`/livestreams/${livestreamId}/products`)
      .then((res) => {
        if (isMounted) {
          setProducts(Array.isArray(res.data) ? res.data : []);
        }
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
  }, [open, livestreamId, stockVersion]);

  const trimmedSearch = search.trim().toLowerCase();
  const filtered = trimmedSearch
    ? products.filter(
        (p) =>
          p.sku.toLowerCase().includes(trimmedSearch) ||
          p.name.toLowerCase().includes(trimmedSearch),
      )
    : products;

  const handlePick = (sku: string) => {
    onSelectSku(sku);
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle
        sx={{
          pb: 1.25,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          flexWrap: 'wrap',
        }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
          <ShoppingBagOutlinedIcon color="primary" />
          <Typography component="div" variant="h6" sx={{ fontWeight: 800 }}>
            Sản phẩm mở bán trong Live
          </Typography>
        </Stack>
        {shopName && (
          <Chip
            label={shopName}
            size="small"
            variant="outlined"
            sx={{ fontWeight: 600, maxWidth: '100%' }}
          />
        )}
      </DialogTitle>

      <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <TextField
          size="small"
          fullWidth
          placeholder="Tìm kiếm sản phẩm theo tên hoặc mã SKU..."
          value={search}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSearch(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRoundedIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
              endAdornment: search ? (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    aria-label="Xóa từ khóa tìm kiếm"
                    onClick={() => setSearch('')}
                    edge="end"
                  >
                    <ClearRoundedIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ) : null,
            },
          }}
        />

        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', py: 5 }}>
            <CircularProgress size={32} />
          </Box>
        ) : filtered.length === 0 ? (
          <Paper
            variant="outlined"
            sx={{
              py: 4,
              px: 2,
              textAlign: 'center',
              borderRadius: 2.5,
              bgcolor: surfaceTokens.pageBg,
            }}
          >
            <ShoppingBagOutlinedIcon
              sx={{ fontSize: 36, color: 'text.disabled', mb: 1 }}
            />
            <Typography variant="body2" color="text.secondary">
              {products.length === 0
                ? 'Chưa có sản phẩm nào được chọn trong phiên live này.'
                : 'Không tìm thấy sản phẩm phù hợp.'}
            </Typography>
          </Paper>
        ) : (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
              gap: 1.5,
              maxHeight: { xs: '55dvh', sm: 400 },
              overflowY: 'auto',
              pr: 0.25,
            }}
          >
            {filtered.map((product) => {
              const isOutOfStock = product.stock <= 0;
              const isLowStock = product.stock > 0 && product.stock <= 3;

              return (
                <Paper
                  key={product.id}
                  variant="outlined"
                  sx={{
                    p: 1.5,
                    borderRadius: 2.5,
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 1.5,
                    bgcolor: 'background.paper',
                    borderColor: surfaceTokens.borderSubtle,
                    transition: 'border-color 0.15s ease',
                    '&:hover': {
                      borderColor: isOutOfStock
                        ? surfaceTokens.borderSubtle
                        : 'primary.main',
                    },
                  }}
                >
                  <Avatar
                    variant="rounded"
                    src={product.imageUrl || undefined}
                    alt={product.name}
                    sx={{
                      width: 56,
                      height: 56,
                      borderRadius: 2,
                      bgcolor: surfaceTokens.primarySoft,
                      color: surfaceTokens.primaryMain,
                      flexShrink: 0,
                    }}
                  >
                    <ShoppingBagOutlinedIcon />
                  </Avatar>

                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Stack
                      direction="row"
                      spacing={0.75}
                      sx={{ alignItems: 'center', flexWrap: 'wrap', mb: 0.5 }}
                    >
                      <Chip
                        label={product.sku}
                        size="small"
                        color="primary"
                        variant="outlined"
                        sx={{ fontWeight: 800, height: 22, fontSize: '0.72rem' }}
                      />
                      <Chip
                        label={
                          isOutOfStock
                            ? 'Hết hàng'
                            : isLowStock
                              ? `Sắp hết (còn ${product.stock})`
                              : `Còn ${product.stock}`
                        }
                        size="small"
                        color={isOutOfStock ? 'error' : isLowStock ? 'warning' : 'success'}
                        variant="outlined"
                        sx={{ fontWeight: 700, height: 22, fontSize: '0.72rem' }}
                      />
                    </Stack>

                    <Typography
                      variant="body2"
                      title={product.name}
                      sx={{
                        fontWeight: 700,
                        color: 'text.primary',
                        lineHeight: 1.35,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                        wordBreak: 'break-word',
                        minHeight: '2.7em',
                      }}
                    >
                      {product.name}
                    </Typography>

                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        mt: 1,
                      }}
                    >
                      <Typography
                        variant="subtitle2"
                        sx={{
                          fontWeight: 800,
                          color: 'error.main',
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {product.price.toLocaleString('vi-VN')} đ
                      </Typography>

                      <Button
                        size="small"
                        variant="contained"
                        color="primary"
                        disabled={isOutOfStock}
                        startIcon={<SendRoundedIcon sx={{ fontSize: 15 }} />}
                        onClick={() => handlePick(product.sku)}
                        sx={{
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          px: 1.5,
                          flexShrink: 0,
                        }}
                      >
                        Chốt đơn
                      </Button>
                    </Stack>
                  </Box>
                </Paper>
              );
            })}
          </Box>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button onClick={onClose} color="inherit">
          Đóng
        </Button>
      </DialogActions>
    </Dialog>
  );
};
