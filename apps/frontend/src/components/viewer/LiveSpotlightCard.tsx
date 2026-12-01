import React, { useEffect, useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  ButtonBase,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import KeyboardArrowDownRoundedIcon from '@mui/icons-material/KeyboardArrowDownRounded';
import PushPinRoundedIcon from '@mui/icons-material/PushPinRounded';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import type { PinnedLiveProduct } from '../../hooks/useViewerLivestream';
import { liveStudioTokens } from '../../theme';

export interface LiveSpotlightCardProps {
  product: PinnedLiveProduct;
  onQuickOrder: (sku: string) => void;
}

export const LiveSpotlightCard: React.FC<LiveSpotlightCardProps> = ({
  product,
  onQuickOrder,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    setCollapsed(false);
  }, [product.id]);

  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= 3;

  if (collapsed) {
    return (
      <ButtonBase
        onClick={() => setCollapsed(false)}
        aria-label={`Mở rộng sản phẩm đang giới thiệu ${product.sku}`}
        sx={{
          pointerEvents: 'auto',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 0.75,
          minHeight: 40,
          maxWidth: { xs: 'calc(100% - 16px)', sm: 340 },
          px: 1.4,
          py: 0.5,
          borderRadius: 999,
          bgcolor: liveStudioTokens.glassBg,
          border: `1px solid ${liveStudioTokens.spotlightBorder}`,
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          boxShadow: '0 8px 24px rgba(0, 0, 0, 0.42)',
          color: liveStudioTokens.textPrimary,
          textAlign: 'left',
          transition: 'background-color 0.15s ease, border-color 0.15s ease',
          '&:hover': {
            bgcolor: 'rgba(17, 26, 46, 0.92)',
            borderColor: liveStudioTokens.spotlightAccent,
          },
        }}
      >
        <PushPinRoundedIcon
          sx={{
            fontSize: 16,
            color: liveStudioTokens.spotlightAccent,
            flexShrink: 0,
            transform: 'rotate(20deg)',
          }}
        />
        <Typography
          variant="caption"
          noWrap
          sx={{
            fontWeight: 700,
            fontSize: '0.76rem',
            color: liveStudioTokens.textPrimary,
            minWidth: 0,
          }}
        >
          Đang giới thiệu: {product.sku}
        </Typography>
        <Typography
          component="span"
          variant="caption"
          sx={{
            color: liveStudioTokens.textMuted,
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          ·
        </Typography>
        <Typography
          variant="caption"
          sx={{
            fontWeight: 800,
            fontSize: '0.76rem',
            color: liveStudioTokens.spotlightText,
            fontVariantNumeric: 'tabular-nums',
            flexShrink: 0,
          }}
        >
          {product.price.toLocaleString('vi-VN')} đ
        </Typography>
      </ButtonBase>
    );
  }

  return (
    <Box
      key={product.id}
      role="region"
      aria-label={`Sản phẩm đang giới thiệu: ${product.name}`}
      sx={{
        pointerEvents: 'auto',
        width: { xs: 'calc(100% - 16px)', sm: 340 },
        maxWidth: { xs: 'calc(100% - 16px)', sm: 340 },
        bgcolor: liveStudioTokens.glassBg,
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        border: `1px solid ${liveStudioTokens.spotlightBorder}`,
        boxShadow: '0 12px 32px rgba(0, 0, 0, 0.45)',
        borderRadius: 3,
        p: 1.25,
        '@keyframes spotlightCardIn': {
          from: { opacity: 0, transform: 'translateY(8px) scale(0.98)' },
          to: { opacity: 1, transform: 'translateY(0) scale(1)' },
        },
        animation: 'spotlightCardIn 0.22s ease-out',
        '@media (prefers-reduced-motion: reduce)': {
          animation: 'none',
        },
      }}
    >
      {/* Top Micro-Header */}
      <Stack
        direction="row"
        spacing={0.75}
        sx={{
          alignItems: 'center',
          justifyContent: 'space-between',
          mb: 0.75,
        }}
      >
        <Stack direction="row" spacing={0.7} sx={{ alignItems: 'center', minWidth: 0 }}>
          <Box
            component="span"
            sx={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              bgcolor: liveStudioTokens.spotlightAccent,
              boxShadow: '0 0 8px rgba(249, 115, 22, 0.85)',
              flexShrink: 0,
              '@keyframes spotlightPulse': {
                '0%, 100%': { opacity: 1, transform: 'scale(1)' },
                '50%': { opacity: 0.45, transform: 'scale(0.8)' },
              },
              animation: 'spotlightPulse 1.6s ease-in-out infinite',
              '@media (prefers-reduced-motion: reduce)': {
                animation: 'none',
              },
            }}
          />
          <Typography
            variant="caption"
            noWrap
            sx={{
              color: liveStudioTokens.spotlightText,
              fontWeight: 800,
              letterSpacing: '0.06em',
              fontSize: '0.68rem',
              lineHeight: 1,
            }}
          >
            ĐANG GIỚI THIỆU
          </Typography>
        </Stack>

        <IconButton
          size="small"
          aria-label="Thu gọn sản phẩm đang ghim"
          onClick={() => setCollapsed(true)}
          sx={{
            minWidth: { xs: 28, md: 26 },
            minHeight: { xs: 28, md: 26 },
            width: { xs: 28, md: 26 },
            height: { xs: 28, md: 26 },
            p: 0,
            color: liveStudioTokens.textSecondary,
            bgcolor: 'rgba(248, 250, 252, 0.07)',
            border: `1px solid ${liveStudioTokens.glassBorder}`,
            '&:hover': {
              bgcolor: 'rgba(248, 250, 252, 0.16)',
              color: liveStudioTokens.textPrimary,
            },
          }}
        >
          <KeyboardArrowDownRoundedIcon sx={{ fontSize: 18 }} />
        </IconButton>
      </Stack>

      {/* Content Row */}
      <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', minWidth: 0 }}>
        <Avatar
          variant="rounded"
          src={product.imageUrl || undefined}
          alt={product.name}
          sx={{
            width: 60,
            height: 60,
            borderRadius: 2,
            bgcolor: liveStudioTokens.surfaceElevated,
            color: liveStudioTokens.spotlightText,
            border: `1px solid ${liveStudioTokens.glassBorder}`,
            flexShrink: 0,
          }}
        >
          <ShoppingBagOutlinedIcon />
        </Avatar>

        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center', minWidth: 0 }}>
            <Box
              component="span"
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                px: 0.65,
                py: 0.15,
                borderRadius: 1,
                bgcolor: liveStudioTokens.spotlightSoft,
                border: `1px solid ${liveStudioTokens.spotlightBorder}`,
                color: liveStudioTokens.spotlightText,
                fontSize: '0.66rem',
                fontWeight: 800,
                lineHeight: 1.2,
                letterSpacing: '0.02em',
                flexShrink: 0,
              }}
            >
              {product.sku}
            </Box>
            <Typography
              variant="body2"
              noWrap
              title={product.name}
              sx={{
                fontWeight: 700,
                fontSize: '0.82rem',
                lineHeight: 1.3,
                color: liveStudioTokens.textPrimary,
                minWidth: 0,
              }}
            >
              {product.name}
            </Typography>
          </Stack>

          <Typography
            variant="body2"
            sx={{
              mt: 0.35,
              fontWeight: 800,
              fontSize: '0.92rem',
              lineHeight: 1.2,
              color: liveStudioTokens.spotlightText,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {product.price.toLocaleString('vi-VN')} đ
          </Typography>

          <Typography
            variant="caption"
            sx={{
              display: 'block',
              mt: 0.2,
              fontWeight: 600,
              fontSize: '0.7rem',
              lineHeight: 1.2,
              color: isOutOfStock
                ? '#FDA4AF'
                : isLowStock
                  ? liveStudioTokens.spotlightText
                  : liveStudioTokens.textSecondary,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {isOutOfStock ? 'Hết hàng' : `Còn ${product.stock}`}
          </Typography>
        </Box>

        <Button
          variant="contained"
          size="small"
          disabled={isOutOfStock}
          onClick={() => onQuickOrder(product.sku)}
          sx={{
            minHeight: { xs: 36, md: 36 },
            minWidth: 'auto',
            px: 1.4,
            py: 0.5,
            borderRadius: 2,
            bgcolor: liveStudioTokens.spotlightCta,
            color: '#FFFFFF',
            fontWeight: 800,
            fontSize: '0.76rem',
            whiteSpace: 'nowrap',
            flexShrink: 0,
            boxShadow: '0 4px 14px rgba(234, 88, 12, 0.36)',
            '&:hover': {
              bgcolor: liveStudioTokens.spotlightCtaHover,
            },
            '&.Mui-disabled': {
              bgcolor: 'rgba(148, 163, 184, 0.18)',
              color: liveStudioTokens.textMuted,
              boxShadow: 'none',
            },
          }}
        >
          {isOutOfStock ? 'Hết hàng' : 'Chốt ngay'}
        </Button>
      </Stack>
    </Box>
  );
};
