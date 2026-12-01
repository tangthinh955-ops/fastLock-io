import React, { useEffect, useState } from 'react';
import {
    Box,
    Button,
    IconButton,
    Paper,
    Stack,
    TextField,
    Tooltip,
    Typography,
} from '@mui/material';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import StopRounded from '@mui/icons-material/StopRounded';
import VolumeUpRounded from '@mui/icons-material/VolumeUpRounded';
import VolumeOffRounded from '@mui/icons-material/VolumeOffRounded';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import ShoppingCartOutlined from '@mui/icons-material/ShoppingCartOutlined';
import PaymentsOutlined from '@mui/icons-material/PaymentsOutlined';
import { liveStudioTokens } from '../../theme';
import { formatElapsedDuration } from '../../utils/liveFormatters';

interface StreamControlHeaderProps {
    isStreaming: boolean;
    streamTitle: string;
    startedAt?: string | null;
    soundEnabled?: boolean;
    viewerCount?: number;
    ordersCount?: number;
    sessionRevenue?: number;
    onTitleChange: (title: string) => void;
    onToggleSound?: () => void;
    onStartLive: () => void;
    onEndLive: () => void;
}

export const StreamControlHeader: React.FC<StreamControlHeaderProps> = ({
    isStreaming,
    streamTitle,
    startedAt,
    soundEnabled = true,
    viewerCount = 0,
    ordersCount = 0,
    sessionRevenue = 0,
    onTitleChange,
    onToggleSound,
    onStartLive,
    onEndLive,
}) => {
    const [nowMs, setNowMs] = useState<number>(() => Date.now());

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
            sx={{
                bgcolor: liveStudioTokens.surfaceBg,
                border: `1px solid ${liveStudioTokens.border}`,
                borderRadius: 3,
                px: { xs: 1.5, sm: 2 },
                py: 1.25,
                mb: 2,
                color: liveStudioTokens.textPrimary,
            }}
        >
            <Stack
                direction={{ xs: 'column', lg: 'row' }}
                spacing={1.5}
                sx={{
                    alignItems: { xs: 'stretch', lg: 'center' },
                    justifyContent: 'space-between',
                }}
            >
                {/* Left: Status Pill + Timer + Title */}
                <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={1.25}
                    sx={{
                        alignItems: { xs: 'stretch', sm: 'center' },
                        flex: 1,
                        minWidth: 0,
                    }}
                >
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexShrink: 0 }}>
                        <Box
                            sx={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 0.85,
                                px: 1.35,
                                py: 0.55,
                                borderRadius: 999,
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                letterSpacing: '0.06em',
                                whiteSpace: 'nowrap',
                                bgcolor: isStreaming
                                    ? liveStudioTokens.liveCrimson
                                    : liveStudioTokens.surfaceElevated,
                                color: isStreaming ? '#FFFFFF' : liveStudioTokens.textSecondary,
                                border: `1px solid ${
                                    isStreaming
                                        ? liveStudioTokens.liveCrimsonBorder
                                        : liveStudioTokens.borderStrong
                                }`,
                                boxShadow: isStreaming
                                    ? '0 0 14px rgba(225, 29, 72, 0.35)'
                                    : 'none',
                            }}
                        >
                            <Box
                                component="span"
                                sx={{
                                    width: 7,
                                    height: 7,
                                    borderRadius: '50%',
                                    bgcolor: isStreaming ? '#FFFFFF' : liveStudioTokens.textMuted,
                                    ...(isStreaming && {
                                        '@keyframes liveHeaderPulse': {
                                            '0%, 100%': { opacity: 1, transform: 'scale(1)' },
                                            '50%': { opacity: 0.35, transform: 'scale(0.8)' },
                                        },
                                        animation: 'liveHeaderPulse 1.5s ease-in-out infinite',
                                    }),
                                }}
                            />
                            {isStreaming ? 'ĐANG PHÁT' : 'CHỜ PHÁT'}
                        </Box>

                        {isStreaming && startedAt && (
                            <Box
                                sx={{
                                    px: 1.2,
                                    py: 0.5,
                                    borderRadius: 999,
                                    bgcolor: liveStudioTokens.surfaceElevated,
                                    border: `1px solid ${liveStudioTokens.border}`,
                                    color: liveStudioTokens.textPrimary,
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    fontVariantNumeric: 'tabular-nums',
                                    whiteSpace: 'nowrap',
                                }}
                            >
                                {formatElapsedDuration(startedAt, nowMs)}
                            </Box>
                        )}
                    </Stack>

                    {isStreaming ? (
                        <Tooltip title={streamTitle || 'Phiên Livestream'} placement="bottom-start">
                            <Typography
                                variant="subtitle1"
                                noWrap
                                sx={{
                                    fontWeight: 700,
                                    color: liveStudioTokens.textPrimary,
                                    minWidth: 0,
                                    flex: 1,
                                    lineHeight: 1.3,
                                }}
                            >
                                {streamTitle || 'Phiên Livestream'}
                            </Typography>
                        </Tooltip>
                    ) : (
                        <TextField
                            fullWidth
                            size="small"
                            variant="outlined"
                            placeholder="Nhập tiêu đề phiên livestream..."
                            value={streamTitle}
                            onChange={(e) => onTitleChange(e.target.value)}
                            slotProps={{
                                htmlInput: {
                                    'aria-label': 'Tiêu đề phiên livestream',
                                },
                            }}
                            sx={{
                                flex: 1,
                                maxWidth: { lg: 460 },
                                '& .MuiOutlinedInput-root': {
                                    bgcolor: liveStudioTokens.inputBg,
                                    color: liveStudioTokens.textPrimary,
                                    fontSize: '0.875rem',
                                    fontWeight: 600,
                                    '& fieldset': {
                                        borderColor: liveStudioTokens.border,
                                    },
                                    '&:hover fieldset': {
                                        borderColor: liveStudioTokens.borderStrong,
                                    },
                                    '&.Mui-focused fieldset': {
                                        borderColor: liveStudioTokens.spotlightAccent,
                                        borderWidth: 1,
                                    },
                                    '& input::placeholder': {
                                        color: liveStudioTokens.textMuted,
                                        opacity: 1,
                                    },
                                },
                            }}
                        />
                    )}
                </Stack>

                {/* Center: 3 Realtime Mini-KPI Pills when Live */}
                {isStreaming && (
                    <Stack
                        direction="row"
                        spacing={1}
                        useFlexGap
                        sx={{
                            flexWrap: 'wrap',
                            alignItems: 'center',
                            flexShrink: 0,
                        }}
                    >
                        <Tooltip title="Số người đang xem trực tiếp">
                            <Stack
                                direction="row"
                                spacing={0.75}
                                sx={{
                                    alignItems: 'center',
                                    px: 1.25,
                                    py: 0.55,
                                    borderRadius: 2,
                                    bgcolor: liveStudioTokens.surfaceElevated,
                                    border: `1px solid ${liveStudioTokens.border}`,
                                }}
                            >
                                <VisibilityOutlined
                                    sx={{ fontSize: 16, color: liveStudioTokens.primaryText }}
                                />
                                <Typography
                                    variant="caption"
                                    sx={{ color: liveStudioTokens.textSecondary, fontWeight: 500 }}
                                >
                                    Người xem
                                </Typography>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        color: liveStudioTokens.textPrimary,
                                        fontWeight: 800,
                                        fontSize: '0.8rem',
                                        fontVariantNumeric: 'tabular-nums',
                                    }}
                                >
                                    {viewerCount.toLocaleString('vi-VN')}
                                </Typography>
                            </Stack>
                        </Tooltip>

                        <Tooltip title="Số đơn chốt tự động trong phiên">
                            <Stack
                                direction="row"
                                spacing={0.75}
                                sx={{
                                    alignItems: 'center',
                                    px: 1.25,
                                    py: 0.55,
                                    borderRadius: 2,
                                    bgcolor: liveStudioTokens.orderEmeraldSoft,
                                    border: `1px solid ${liveStudioTokens.orderEmeraldBorder}`,
                                }}
                            >
                                <ShoppingCartOutlined
                                    sx={{ fontSize: 16, color: liveStudioTokens.orderEmeraldText }}
                                />
                                <Typography
                                    variant="caption"
                                    sx={{ color: liveStudioTokens.orderEmeraldText, fontWeight: 600 }}
                                >
                                    Đơn chốt
                                </Typography>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        color: '#FFFFFF',
                                        fontWeight: 800,
                                        fontSize: '0.8rem',
                                        fontVariantNumeric: 'tabular-nums',
                                    }}
                                >
                                    {ordersCount.toLocaleString('vi-VN')}
                                </Typography>
                            </Stack>
                        </Tooltip>

                        <Tooltip title="Doanh thu tạm tính trong phiên">
                            <Stack
                                direction="row"
                                spacing={0.75}
                                sx={{
                                    alignItems: 'center',
                                    px: 1.25,
                                    py: 0.55,
                                    borderRadius: 2,
                                    bgcolor: liveStudioTokens.orderEmeraldSoft,
                                    border: `1px solid ${liveStudioTokens.orderEmeraldBorder}`,
                                }}
                            >
                                <PaymentsOutlined
                                    sx={{ fontSize: 16, color: liveStudioTokens.orderEmerald }}
                                />
                                <Typography
                                    variant="caption"
                                    sx={{ color: liveStudioTokens.orderEmeraldText, fontWeight: 600 }}
                                >
                                    Doanh thu
                                </Typography>
                                <Typography
                                    variant="caption"
                                    sx={{
                                        color: liveStudioTokens.orderEmeraldText,
                                        fontWeight: 800,
                                        fontSize: '0.8rem',
                                        fontVariantNumeric: 'tabular-nums',
                                        whiteSpace: 'nowrap',
                                    }}
                                >
                                    {sessionRevenue.toLocaleString('vi-VN')} ₫
                                </Typography>
                            </Stack>
                        </Tooltip>
                    </Stack>
                )}

                {/* Right: Chime Toggle + Primary Live CTA */}
                <Stack
                    direction="row"
                    spacing={1}
                    sx={{
                        flexShrink: 0,
                        alignItems: 'center',
                        justifyContent: { xs: 'flex-end', lg: 'flex-end' },
                    }}
                >
                    {isStreaming && onToggleSound && (
                        <Tooltip
                            title={
                                soundEnabled
                                    ? 'Đang bật âm báo đơn mới — nhấn để tắt'
                                    : 'Đang tắt âm báo đơn mới — nhấn để bật'
                            }
                        >
                            <IconButton
                                onClick={onToggleSound}
                                aria-pressed={soundEnabled}
                                aria-label={
                                    soundEnabled
                                        ? 'Tắt âm báo khi có đơn hàng mới'
                                        : 'Bật âm báo khi có đơn hàng mới'
                                }
                                sx={{
                                    width: 40,
                                    height: 40,
                                    borderRadius: 2,
                                    bgcolor: soundEnabled
                                        ? liveStudioTokens.primarySoft
                                        : liveStudioTokens.surfaceElevated,
                                    border: `1px solid ${
                                        soundEnabled
                                            ? liveStudioTokens.primaryBorder
                                            : liveStudioTokens.border
                                    }`,
                                    color: soundEnabled
                                        ? liveStudioTokens.primaryText
                                        : liveStudioTokens.textSecondary,
                                    '&:hover': {
                                        bgcolor: soundEnabled
                                            ? 'rgba(59, 130, 246, 0.26)'
                                            : liveStudioTokens.surfaceHover,
                                    },
                                }}
                            >
                                {soundEnabled ? (
                                    <VolumeUpRounded fontSize="small" />
                                ) : (
                                    <VolumeOffRounded fontSize="small" />
                                )}
                            </IconButton>
                        </Tooltip>
                    )}

                    {!isStreaming ? (
                        <Button
                            variant="contained"
                            startIcon={<PlayArrowRounded />}
                            onClick={onStartLive}
                            sx={{
                                minHeight: 40,
                                borderRadius: 2,
                                px: 2.5,
                                fontWeight: 700,
                                whiteSpace: 'nowrap',
                                width: { xs: '100%', sm: 'auto' },
                                bgcolor: liveStudioTokens.liveCrimson,
                                color: '#FFFFFF',
                                boxShadow: '0 4px 16px rgba(225, 29, 72, 0.35)',
                                '&:hover': {
                                    bgcolor: '#BE123C',
                                },
                            }}
                        >
                            Bắt đầu Live
                        </Button>
                    ) : (
                        <Button
                            variant="outlined"
                            startIcon={<StopRounded />}
                            onClick={onEndLive}
                            sx={{
                                minHeight: 40,
                                borderRadius: 2,
                                px: 2.25,
                                fontWeight: 700,
                                whiteSpace: 'nowrap',
                                width: { xs: '100%', sm: 'auto' },
                                bgcolor: liveStudioTokens.liveCrimsonSoft,
                                borderColor: liveStudioTokens.liveCrimsonBorder,
                                color: '#FDA4AF',
                                '&:hover': {
                                    bgcolor: liveStudioTokens.liveCrimson,
                                    borderColor: liveStudioTokens.liveCrimson,
                                    color: '#FFFFFF',
                                },
                            }}
                        >
                            Kết thúc Live
                        </Button>
                    )}
                </Stack>
            </Stack>
        </Paper>
    );
};
