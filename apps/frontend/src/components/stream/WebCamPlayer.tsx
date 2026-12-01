import React, { useCallback, useEffect, useState } from 'react';
import { Box, Paper, Typography, Stack, IconButton, Tooltip } from '@mui/material';
import VideocamRounded from '@mui/icons-material/VideocamRounded';
import VideocamOffRounded from '@mui/icons-material/VideocamOffRounded';
import MicRounded from '@mui/icons-material/MicRounded';
import MicOffRounded from '@mui/icons-material/MicOffRounded';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import CameraswitchRounded from '@mui/icons-material/CameraswitchRounded';
import ShoppingCartOutlined from '@mui/icons-material/ShoppingCartOutlined';
import PushPinRounded from '@mui/icons-material/PushPinRounded';
import CloseRounded from '@mui/icons-material/CloseRounded';
import { liveStudioTokens } from '../../theme';
import { formatElapsedDuration } from '../../utils/liveFormatters';
import type { OrderNotification } from './RecentOrdersList';

export interface WebCamPinnedProduct {
    id: string;
    sku: string;
    name: string;
    price: number;
}

interface WebCamPlayerProps {
    videoRef: React.RefObject<HTMLVideoElement | null>;
    camEnabled: boolean;
    micEnabled: boolean;
    isStreaming?: boolean;
    viewerCount?: number;
    startedAt?: string | null;
    latestOrder?: OrderNotification | null;
    pinnedProduct?: WebCamPinnedProduct | null;
    switchingCamera?: boolean;
    onToggleCam: () => void;
    onToggleMic: () => void;
    onSwitchCamera?: () => void;
    onUnpinProduct?: () => void;
}

export const WebCamPlayer: React.FC<WebCamPlayerProps> = ({
    videoRef,
    camEnabled,
    micEnabled,
    isStreaming = false,
    viewerCount = 0,
    startedAt = null,
    latestOrder = null,
    pinnedProduct = null,
    switchingCamera = false,
    onToggleCam,
    onToggleMic,
    onSwitchCamera,
    onUnpinProduct,
}) => {
    const [isPortrait, setIsPortrait] = useState(false);
    const [nowMs, setNowMs] = useState<number>(() => Date.now());

    const syncVideoOrientation = useCallback(() => {
        const videoEl = videoRef.current;
        if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) return;
        setIsPortrait(videoEl.videoHeight > videoEl.videoWidth);
    }, [videoRef]);

    useEffect(() => {
        syncVideoOrientation();
    }, [syncVideoOrientation]);

    useEffect(() => {
        if (!isStreaming || !startedAt) return;
        setNowMs(Date.now());
        const timer = window.setInterval(() => {
            setNowMs(Date.now());
        }, 1000);
        return () => {
            window.clearInterval(timer);
        };
    }, [isStreaming, startedAt]);

    const showPinnedPill = Boolean(isStreaming && pinnedProduct);

    return (
        <Paper
            sx={{
                position: 'relative',
                borderRadius: 3,
                overflow: 'hidden',
                bgcolor: liveStudioTokens.stageBg,
                aspectRatio: isPortrait ? { xs: '9 / 14', md: '16 / 9' } : '16 / 9',
                maxHeight: { xs: '46dvh', md: 'none' },
                width: '100%',
                mx: 'auto',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                border: `1px solid ${liveStudioTokens.borderStrong}`,
                boxShadow: isStreaming
                    ? '0 0 0 1px rgba(225, 29, 72, 0.22), 0 16px 38px rgba(0, 0, 0, 0.45)'
                    : '0 10px 28px rgba(0, 0, 0, 0.30)',
                transition: 'box-shadow 0.25s ease',
            }}
        >
            <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                onLoadedMetadata={syncVideoOrientation}
                onResize={syncVideoOrientation}
                style={{
                    width: '100%',
                    height: '100%',
                    objectFit: isPortrait ? 'contain' : 'cover',
                    filter: camEnabled ? 'none' : 'brightness(0.18)',
                }}
            />

            {/* Top HUD Overlay */}
            {isStreaming ? (
                <Stack
                    direction="row"
                    spacing={1}
                    useFlexGap
                    sx={{
                        position: 'absolute',
                        top: 14,
                        left: 14,
                        right: 14,
                        zIndex: 10,
                        flexWrap: 'wrap',
                        pointerEvents: 'none',
                    }}
                >
                    <Box
                        sx={{
                            bgcolor: liveStudioTokens.liveCrimson,
                            color: '#FFFFFF',
                            px: 1.25,
                            py: 0.45,
                            borderRadius: 1.5,
                            fontWeight: 800,
                            fontSize: '0.72rem',
                            letterSpacing: '0.06em',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 0.75,
                            boxShadow: '0 4px 14px rgba(225, 29, 72, 0.42)',
                        }}
                    >
                        <Box
                            component="span"
                            sx={{
                                width: 7,
                                height: 7,
                                borderRadius: '50%',
                                bgcolor: '#FFFFFF',
                                '@keyframes camLiveDotPulse': {
                                    '0%, 100%': { opacity: 1 },
                                    '50%': { opacity: 0.35 },
                                },
                                animation: 'camLiveDotPulse 1.5s ease-in-out infinite',
                            }}
                        />
                        LIVE
                    </Box>

                    {startedAt && (
                        <Box
                            sx={{
                                bgcolor: liveStudioTokens.glassBg,
                                border: `1px solid ${liveStudioTokens.glassBorder}`,
                                backdropFilter: 'blur(10px)',
                                color: liveStudioTokens.textPrimary,
                                px: 1.25,
                                py: 0.45,
                                borderRadius: 1.5,
                                fontWeight: 700,
                                fontSize: '0.75rem',
                                display: 'inline-flex',
                                alignItems: 'center',
                                fontVariantNumeric: 'tabular-nums',
                            }}
                        >
                            {formatElapsedDuration(startedAt, nowMs)}
                        </Box>
                    )}

                    <Box
                        role="status"
                        aria-atomic="true"
                        aria-label={`${viewerCount.toLocaleString('vi-VN')} người xem`}
                        sx={{
                            bgcolor: liveStudioTokens.glassBg,
                            border: `1px solid ${liveStudioTokens.glassBorder}`,
                            backdropFilter: 'blur(10px)',
                            color: liveStudioTokens.textPrimary,
                            px: 1.25,
                            py: 0.45,
                            borderRadius: 1.5,
                            fontWeight: 700,
                            fontSize: '0.75rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 0.65,
                            fontVariantNumeric: 'tabular-nums',
                        }}
                    >
                        <VisibilityOutlined sx={{ fontSize: 15, color: liveStudioTokens.primaryText }} />
                        {viewerCount.toLocaleString('vi-VN')} người xem
                    </Box>
                </Stack>
            ) : (
                <Box
                    sx={{
                        position: 'absolute',
                        top: 14,
                        left: 14,
                        zIndex: 10,
                        pointerEvents: 'none',
                        bgcolor: liveStudioTokens.glassBg,
                        border: `1px solid ${liveStudioTokens.glassBorder}`,
                        backdropFilter: 'blur(10px)',
                        color: liveStudioTokens.textSecondary,
                        px: 1.25,
                        py: 0.45,
                        borderRadius: 1.5,
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                    }}
                >
                    XEM TRƯỚC STUDIO
                </Box>
            )}

            {/* Floating Emerald Order-Boom Banner */}
            {latestOrder && (
                <Box
                    role="status"
                    aria-live="polite"
                    sx={{
                        position: 'absolute',
                        bottom: { xs: showPinnedPill ? 120 : 76, sm: 78 },
                        left: 14,
                        right: 14,
                        zIndex: 12,
                        display: 'flex',
                        justifyContent: 'center',
                        pointerEvents: 'none',
                    }}
                >
                    <Stack
                        direction="row"
                        spacing={1}
                        sx={{
                            alignItems: 'center',
                            bgcolor: 'rgba(6, 78, 59, 0.92)',
                            color: '#FFFFFF',
                            border: `1px solid ${liveStudioTokens.orderEmeraldBorder}`,
                            borderRadius: 2.5,
                            px: 1.75,
                            py: 1,
                            maxWidth: '100%',
                            boxShadow: '0 10px 28px rgba(0, 0, 0, 0.45)',
                            backdropFilter: 'blur(10px)',
                        }}
                    >
                        <ShoppingCartOutlined
                            sx={{ fontSize: 20, flexShrink: 0, color: liveStudioTokens.orderEmeraldText }}
                        />
                        <Typography
                            variant="body2"
                            sx={{
                                fontWeight: 600,
                                color: '#FFFFFF',
                                fontVariantNumeric: 'tabular-nums',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: { xs: 'normal', sm: 'nowrap' },
                            }}
                        >
                            Nổ đơn mới: <strong>{latestOrder.buyerName}</strong> chốt{' '}
                            <strong>{latestOrder.sku}</strong> ({latestOrder.productName}) —{' '}
                            {latestOrder.price.toLocaleString('vi-VN')} ₫
                        </Typography>
                    </Stack>
                </Box>
            )}

            {/* Camera Off State */}
            {!camEnabled && (
                <Stack
                    spacing={1}
                    sx={{
                        position: 'absolute',
                        pointerEvents: 'none',
                        px: 2,
                        textAlign: 'center',
                        alignItems: 'center',
                    }}
                >
                    <VideocamOffRounded sx={{ fontSize: 38, color: liveStudioTokens.spotlightAccent }} />
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: liveStudioTokens.textPrimary }}>
                        Camera đã tắt
                    </Typography>
                </Stack>
            )}

            {/* Bottom-Left Spotlight Pinned Product Glass Pill */}
            {showPinnedPill && pinnedProduct && (
                <Stack
                    direction="row"
                    spacing={0.85}
                    sx={{
                        position: 'absolute',
                        bottom: { xs: 70, sm: 16 },
                        left: 14,
                        zIndex: 11,
                        alignItems: 'center',
                        maxWidth: { xs: 'calc(100% - 28px)', sm: 'calc(50% - 108px)' },
                        pl: 1.25,
                        pr: onUnpinProduct ? 0.6 : 1.25,
                        py: 0.65,
                        borderRadius: 999,
                        bgcolor: liveStudioTokens.glassBg,
                        border: `1px solid ${liveStudioTokens.spotlightBorder}`,
                        backdropFilter: 'blur(10px)',
                        boxShadow: '0 8px 24px rgba(0, 0, 0, 0.38)',
                    }}
                >
                    <PushPinRounded
                        sx={{
                            fontSize: 16,
                            color: liveStudioTokens.spotlightAccent,
                            flexShrink: 0,
                        }}
                    />
                    <Tooltip
                        title={`Đang ghim: ${pinnedProduct.sku} · ${pinnedProduct.name} (${pinnedProduct.price.toLocaleString('vi-VN')} ₫)`}
                        placement="top-start"
                    >
                        <Typography
                            variant="caption"
                            noWrap
                            sx={{
                                color: liveStudioTokens.textPrimary,
                                fontWeight: 600,
                                fontSize: '0.76rem',
                                minWidth: 0,
                            }}
                        >
                            Đang ghim:{' '}
                            <Box
                                component="span"
                                sx={{ color: liveStudioTokens.spotlightText, fontWeight: 800 }}
                            >
                                {pinnedProduct.sku}
                            </Box>
                            {' · '}
                            {pinnedProduct.name}
                        </Typography>
                    </Tooltip>
                    {onUnpinProduct && (
                        <Tooltip title="Bỏ ghim sản phẩm">
                            <IconButton
                                size="small"
                                onClick={onUnpinProduct}
                                aria-label="Bỏ ghim sản phẩm"
                                sx={{
                                    width: 26,
                                    height: 26,
                                    minWidth: 26,
                                    minHeight: 26,
                                    p: 0,
                                    ml: 0.25,
                                    flexShrink: 0,
                                    bgcolor: liveStudioTokens.spotlightSoft,
                                    color: liveStudioTokens.spotlightText,
                                    '&:hover': {
                                        bgcolor: liveStudioTokens.spotlightCta,
                                        color: '#FFFFFF',
                                    },
                                }}
                            >
                                <CloseRounded sx={{ fontSize: 15 }} />
                            </IconButton>
                        </Tooltip>
                    )}
                </Stack>
            )}

            {/* Bottom Center Dark Glass Controls Capsule */}
            <Stack
                direction="row"
                spacing={1.25}
                sx={{
                    position: 'absolute',
                    bottom: 14,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    zIndex: 11,
                    px: 1.25,
                    py: 0.7,
                    borderRadius: 999,
                    bgcolor: liveStudioTokens.glassBg,
                    border: `1px solid ${liveStudioTokens.glassBorder}`,
                    backdropFilter: 'blur(10px)',
                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
                }}
            >
                <Tooltip title={camEnabled ? 'Tắt camera' : 'Bật camera'}>
                    <IconButton
                        onClick={onToggleCam}
                        aria-label={camEnabled ? 'Tắt camera' : 'Bật camera'}
                        sx={{
                            width: 42,
                            height: 42,
                            color: '#FFFFFF',
                            bgcolor: camEnabled
                                ? 'rgba(241, 245, 249, 0.12)'
                                : liveStudioTokens.liveCrimson,
                            '&:hover': {
                                bgcolor: camEnabled
                                    ? 'rgba(241, 245, 249, 0.22)'
                                    : '#BE123C',
                            },
                        }}
                    >
                        {camEnabled ? <VideocamRounded /> : <VideocamOffRounded />}
                    </IconButton>
                </Tooltip>

                <Tooltip title={micEnabled ? 'Tắt micro' : 'Bật micro'}>
                    <IconButton
                        onClick={onToggleMic}
                        aria-label={micEnabled ? 'Tắt micro' : 'Bật micro'}
                        sx={{
                            width: 42,
                            height: 42,
                            color: '#FFFFFF',
                            bgcolor: micEnabled
                                ? 'rgba(241, 245, 249, 0.12)'
                                : liveStudioTokens.liveCrimson,
                            '&:hover': {
                                bgcolor: micEnabled
                                    ? 'rgba(241, 245, 249, 0.22)'
                                    : '#BE123C',
                            },
                        }}
                    >
                        {micEnabled ? <MicRounded /> : <MicOffRounded />}
                    </IconButton>
                </Tooltip>

                {onSwitchCamera && (
                    <Tooltip title="Đổi camera trước/sau">
                        <span>
                            <IconButton
                                onClick={onSwitchCamera}
                                disabled={switchingCamera || !camEnabled}
                                aria-label="Đổi camera trước/sau"
                                sx={{
                                    width: 42,
                                    height: 42,
                                    color: '#FFFFFF',
                                    bgcolor: 'rgba(241, 245, 249, 0.12)',
                                    '&:hover': {
                                        bgcolor: 'rgba(241, 245, 249, 0.22)',
                                    },
                                    '&.Mui-disabled': {
                                        color: 'rgba(241, 245, 249, 0.35)',
                                        bgcolor: 'rgba(241, 245, 249, 0.06)',
                                    },
                                }}
                            >
                                <CameraswitchRounded />
                            </IconButton>
                        </span>
                    </Tooltip>
                )}
            </Stack>
        </Paper>
    );
};
