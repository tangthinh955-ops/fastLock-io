import React, { useCallback, useEffect, useState } from 'react';
import { Box, Paper, Typography, Stack, IconButton, Tooltip } from '@mui/material';
import VideocamRounded from '@mui/icons-material/VideocamRounded';
import VideocamOffRounded from '@mui/icons-material/VideocamOffRounded';
import MicRounded from '@mui/icons-material/MicRounded';
import MicOffRounded from '@mui/icons-material/MicOffRounded';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import CameraswitchRounded from '@mui/icons-material/CameraswitchRounded';
import ShoppingCartOutlined from '@mui/icons-material/ShoppingCartOutlined';
import { surfaceTokens } from '../../theme';
import { formatElapsedDuration } from '../../utils/liveFormatters';
import type { OrderNotification } from './RecentOrdersList';

interface WebCamPlayerProps {
    videoRef: React.RefObject<HTMLVideoElement | null>;
    camEnabled: boolean;
    micEnabled: boolean;
    isStreaming?: boolean;
    viewerCount?: number;
    startedAt?: string | null;
    latestOrder?: OrderNotification | null;
    switchingCamera?: boolean;
    onToggleCam: () => void;
    onToggleMic: () => void;
    onSwitchCamera?: () => void;
}

export const WebCamPlayer: React.FC<WebCamPlayerProps> = ({
    videoRef,
    camEnabled,
    micEnabled,
    isStreaming = false,
    viewerCount = 0,
    startedAt = null,
    latestOrder = null,
    switchingCamera = false,
    onToggleCam,
    onToggleMic,
    onSwitchCamera,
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

    return (
        <Paper
            variant="outlined"
            sx={{
                position: 'relative',
                borderRadius: 3,
                overflow: 'hidden',
                bgcolor: surfaceTokens.videoStageBg,
                aspectRatio: isPortrait ? { xs: '9 / 14', md: '16 / 9' } : '16 / 9',
                maxHeight: { xs: '46dvh', md: 'none' },
                maxWidth: isPortrait ? { xs: '100%', md: '100%' } : '100%',
                width: '100%',
                mx: 'auto',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                borderColor: 'divider',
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
                    filter: camEnabled ? 'none' : 'brightness(0.2)',
                }}
            />

            {isStreaming && (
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
                            bgcolor: surfaceTokens.liveRed,
                            color: '#FFFFFF',
                            px: 1.25,
                            py: 0.4,
                            borderRadius: 1.5,
                            fontWeight: 700,
                            fontSize: '0.75rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 0.75,
                        }}
                    >
                        <Box
                            component="span"
                            sx={{
                                width: 7,
                                height: 7,
                                borderRadius: '50%',
                                bgcolor: '#FFFFFF',
                            }}
                        />
                        LIVE
                    </Box>

                    {startedAt && (
                        <Box
                            sx={{
                                bgcolor: 'rgba(15, 23, 42, 0.84)',
                                color: '#FFFFFF',
                                px: 1.25,
                                py: 0.4,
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
                            bgcolor: 'rgba(15, 23, 42, 0.84)',
                            color: '#FFFFFF',
                            px: 1.25,
                            py: 0.4,
                            borderRadius: 1.5,
                            fontWeight: 700,
                            fontSize: '0.75rem',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 0.65,
                            fontVariantNumeric: 'tabular-nums',
                        }}
                    >
                        <VisibilityOutlined sx={{ fontSize: 15 }} />
                        {viewerCount.toLocaleString('vi-VN')} người xem
                    </Box>
                </Stack>
            )}

            {latestOrder && (
                <Box
                    role="status"
                    aria-live="polite"
                    sx={{
                        position: 'absolute',
                        bottom: 78,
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
                            bgcolor: 'rgba(4, 120, 87, 0.94)',
                            color: '#FFFFFF',
                            border: '1px solid',
                            borderColor: surfaceTokens.successBorder,
                            borderRadius: 2.5,
                            px: 1.75,
                            py: 1,
                            maxWidth: '100%',
                            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.32)',
                            backdropFilter: 'blur(8px)',
                        }}
                    >
                        <ShoppingCartOutlined sx={{ fontSize: 20, flexShrink: 0 }} />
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

            {!camEnabled && (
                <Stack
                    spacing={1}
                    sx={{ position: 'absolute', pointerEvents: 'none', px: 2, textAlign: 'center', alignItems: 'center' }}
                >
                    <VideocamOffRounded sx={{ fontSize: 36, color: '#F59E0B' }} />
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: '#F8FAFC' }}>
                        Camera đã tắt
                    </Typography>
                </Stack>
            )}

            <Stack
                direction="row"
                spacing={1.5}
                sx={{
                    position: 'absolute',
                    bottom: 14,
                    zIndex: 11,
                    px: 1.25,
                    py: 0.75,
                    borderRadius: 999,
                    bgcolor: 'rgba(15, 23, 42, 0.86)',
                    border: '1px solid rgba(255, 255, 255, 0.16)',
                    backdropFilter: 'blur(8px)',
                }}
            >
                <Tooltip title={camEnabled ? 'Tắt camera' : 'Bật camera'}>
                    <IconButton
                        onClick={onToggleCam}
                        aria-label={camEnabled ? 'Tắt camera' : 'Bật camera'}
                        sx={{
                            width: 44,
                            height: 44,
                            color: '#FFFFFF',
                            bgcolor: camEnabled ? 'rgba(255, 255, 255, 0.14)' : surfaceTokens.liveRed,
                            '&:hover': {
                                bgcolor: camEnabled ? 'rgba(255, 255, 255, 0.24)' : surfaceTokens.liveRedText,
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
                            width: 44,
                            height: 44,
                            color: '#FFFFFF',
                            bgcolor: micEnabled ? 'rgba(255, 255, 255, 0.14)' : surfaceTokens.liveRed,
                            '&:hover': {
                                bgcolor: micEnabled ? 'rgba(255, 255, 255, 0.24)' : surfaceTokens.liveRedText,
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
                                    width: 44,
                                    height: 44,
                                    color: '#FFFFFF',
                                    bgcolor: 'rgba(255, 255, 255, 0.14)',
                                    '&:hover': {
                                        bgcolor: 'rgba(255, 255, 255, 0.24)',
                                    },
                                    '&.Mui-disabled': {
                                        color: 'rgba(255, 255, 255, 0.45)',
                                        bgcolor: 'rgba(255, 255, 255, 0.08)',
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
