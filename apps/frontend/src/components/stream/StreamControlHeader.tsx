import React, { useEffect, useState } from 'react';
import { Paper, Stack, Chip, TextField, Button, Tooltip } from '@mui/material';
import PlayArrowRounded from '@mui/icons-material/PlayArrowRounded';
import StopRounded from '@mui/icons-material/StopRounded';
import FiberManualRecordRounded from '@mui/icons-material/FiberManualRecordRounded';
import VolumeUpRounded from '@mui/icons-material/VolumeUpRounded';
import VolumeOffRounded from '@mui/icons-material/VolumeOffRounded';
import { formatElapsedDuration } from '../../utils/liveFormatters';

interface StreamControlHeaderProps {
    isStreaming: boolean;
    streamTitle: string;
    startedAt?: string | null;
    soundEnabled?: boolean;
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
            variant="outlined"
            sx={{
                p: { xs: 2, sm: 2.5 },
                mb: 2.5,
                bgcolor: 'background.paper',
                borderRadius: 3,
            }}
        >
            <Stack
                direction={{ xs: 'column', md: 'row' }}
                spacing={1.5}
                sx={{ alignItems: { xs: 'stretch', md: 'center' }, justifyContent: 'space-between' }}
            >
                <Stack
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={1.5}
                    sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, flex: 1, minWidth: 0 }}
                >
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexShrink: 0 }}>
                        <Chip
                            icon={<FiberManualRecordRounded sx={{ fontSize: 12 }} />}
                            label={isStreaming ? 'Đang phát Live' : 'Chờ phát sóng'}
                            color={isStreaming ? 'error' : 'default'}
                            variant={isStreaming ? 'filled' : 'outlined'}
                            sx={{ fontWeight: 700, flexShrink: 0 }}
                        />
                        {isStreaming && startedAt && (
                            <Chip
                                label={formatElapsedDuration(startedAt, nowMs)}
                                size="small"
                                variant="outlined"
                                sx={{
                                    fontWeight: 700,
                                    fontVariantNumeric: 'tabular-nums',
                                    bgcolor: 'action.hover',
                                    flexShrink: 0,
                                }}
                            />
                        )}
                    </Stack>
                    <TextField
                        fullWidth
                        label="Tiêu đề phiên livestream"
                        variant="outlined"
                        size="small"
                        disabled={isStreaming}
                        value={streamTitle}
                        onChange={(e) => onTitleChange(e.target.value)}
                    />
                </Stack>

                <Stack
                    direction="row"
                    spacing={1}
                    sx={{ flexShrink: 0, alignItems: 'center', width: { xs: '100%', md: 'auto' } }}
                >
                    {isStreaming && onToggleSound && (
                        <Tooltip
                            title={
                                soundEnabled
                                    ? 'Tắt âm báo khi có đơn hàng mới'
                                    : 'Bật âm báo khi có đơn hàng mới'
                            }
                        >
                            <Button
                                size="small"
                                variant={soundEnabled ? 'outlined' : 'text'}
                                color={soundEnabled ? 'primary' : 'inherit'}
                                startIcon={soundEnabled ? <VolumeUpRounded /> : <VolumeOffRounded />}
                                onClick={onToggleSound}
                                aria-pressed={soundEnabled}
                                sx={{
                                    minHeight: 44,
                                    borderRadius: 2,
                                    px: 1.75,
                                    whiteSpace: 'nowrap',
                                    flexShrink: 0,
                                }}
                            >
                                Âm báo đơn
                            </Button>
                        </Tooltip>
                    )}

                    {!isStreaming ? (
                        <Button
                            fullWidth
                            variant="contained"
                            color="error"
                            startIcon={<PlayArrowRounded />}
                            onClick={onStartLive}
                            sx={{ minHeight: 44, borderRadius: 2, px: 3, fontWeight: 700 }}
                        >
                            Bắt đầu Livestream
                        </Button>
                    ) : (
                        <Button
                            fullWidth
                            variant="outlined"
                            color="error"
                            startIcon={<StopRounded />}
                            onClick={onEndLive}
                            sx={{ minHeight: 44, borderRadius: 2, px: 3, fontWeight: 700 }}
                        >
                            Kết thúc Live
                        </Button>
                    )}
                </Stack>
            </Stack>
        </Paper>
    );
};
