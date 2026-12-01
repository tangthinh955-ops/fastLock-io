import React, { useEffect, useRef, useState, type RefObject } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  IconButton,
  Typography,
} from '@mui/material';
import FullscreenExitRoundedIcon from '@mui/icons-material/FullscreenExitRounded';
import FullscreenRoundedIcon from '@mui/icons-material/FullscreenRounded';
import LiveTvRoundedIcon from '@mui/icons-material/LiveTvRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import VideocamOffRoundedIcon from '@mui/icons-material/VideocamOffRounded';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VolumeOffRoundedIcon from '@mui/icons-material/VolumeOffRounded';
import VolumeUpRoundedIcon from '@mui/icons-material/VolumeUpRounded';
import type { ViewerVideoStatus } from '../../hooks/useLiveKitViewer';
import { surfaceTokens } from '../../theme';
import { formatElapsedDuration } from '../../utils/liveFormatters';

interface LiveVideoPlayerProps {
  isLive: boolean;
  title?: string;
  startedAt?: string;
  viewerCount?: number;
  videoRef: RefObject<HTMLVideoElement | null>;
  audioRef: RefObject<HTMLAudioElement | null>;
  videoStatus: ViewerVideoStatus;
  hasVideo: boolean;
  videoMutedBySeller: boolean;
  muted: boolean;
  videoError: string;
  onToggleMute: () => void;
  onRetry: () => void;
}

export const LiveVideoPlayer: React.FC<LiveVideoPlayerProps> = ({
  isLive,
  title,
  startedAt,
  viewerCount = 0,
  videoRef,
  audioRef,
  videoStatus,
  hasVideo,
  videoMutedBySeller,
  muted,
  videoError,
  onToggleMute,
  onRetry,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isPortraitVideo, setIsPortraitVideo] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const showVideoElement = isLive && hasVideo && !videoMutedBySeller;
  const fullscreenSupported =
    typeof document !== 'undefined' && Boolean(document.fullscreenEnabled);

  const updateVideoOrientation = (video: HTMLVideoElement) => {
    if (video.videoWidth > 0 && video.videoHeight > 0) {
      setIsPortraitVideo(video.videoHeight > video.videoWidth);
    }
  };

  useEffect(() => {
    if (!showVideoElement) {
      setIsPortraitVideo(false);
      return;
    }
    const video = videoRef.current;
    if (video && video.videoWidth > 0 && video.videoHeight > 0) {
      setIsPortraitVideo(video.videoHeight > video.videoWidth);
    }
  }, [showVideoElement, videoRef]);

  useEffect(() => {
    if (!isLive || !startedAt) return;
    setNowMs(Date.now());
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isLive, startedAt]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const handleToggleFullscreen = () => {
    const container = containerRef.current;
    if (!container || typeof document === 'undefined') return;
    if (document.fullscreenElement === container) {
      void document.exitFullscreen?.().catch(() => {});
    } else if (typeof container.requestFullscreen === 'function') {
      void container.requestFullscreen().catch(() => {});
    }
  };

  const elapsedDuration =
    isLive && startedAt ? formatElapsedDuration(startedAt, nowMs) : '';

  return (
    <Box
      ref={containerRef}
      sx={{
        flex: { xs: 'none', md: 1 },
        width: '100%',
        height: isFullscreen
          ? '100%'
          : {
              xs: isPortraitVideo ? '36dvh' : 'auto',
              md: '100%',
            },
        aspectRatio: isFullscreen
          ? 'auto'
          : {
              xs: isPortraitVideo ? 'auto' : '16 / 9',
              md: 'auto',
            },
        maxHeight: isFullscreen ? 'none' : { xs: '38dvh', md: 'none' },
        minWidth: 0,
        minHeight: { xs: 180, md: 0 },
        bgcolor: surfaceTokens.videoStageBg,
        borderRadius: isFullscreen ? 0 : { xs: 0, md: 3 },
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        onLoadedMetadata={(event) => updateVideoOrientation(event.currentTarget)}
        onResize={(event) => updateVideoOrientation(event.currentTarget)}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          display: showVideoElement ? 'block' : 'none',
        }}
      />
      <audio ref={audioRef} autoPlay muted={muted} style={{ display: 'none' }} />

      {/* Top Overlay: Status, Duration, Viewer Count & Stream Title */}
      <Box
        sx={{
          position: 'absolute',
          top: { xs: 10, md: 16 },
          left: { xs: 10, md: 16 },
          right: { xs: 10, md: 16 },
          display: 'flex',
          alignItems: 'center',
          gap: 0.75,
          minWidth: 0,
          zIndex: 10,
          pointerEvents: 'none',
        }}
      >
        <Box
          sx={{
            bgcolor: isLive ? surfaceTokens.liveRed : 'rgba(15, 23, 42, 0.8)',
            color: '#FFFFFF',
            px: 1.15,
            py: 0.4,
            borderRadius: 1.5,
            fontWeight: 700,
            fontSize: '0.75rem',
            letterSpacing: '0.04em',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.7,
            flexShrink: 0,
          }}
        >
          <Box
            component="span"
            sx={{
              width: 7,
              height: 7,
              borderRadius: '50%',
              bgcolor: isLive ? '#FFFFFF' : '#94A3B8',
              ...(isLive && {
                '@keyframes livePulseDot': {
                  '0%, 100%': { opacity: 1, transform: 'scale(1)' },
                  '50%': { opacity: 0.45, transform: 'scale(0.82)' },
                },
                animation: 'livePulseDot 1.6s ease-in-out infinite',
                '@media (prefers-reduced-motion: reduce)': {
                  animation: 'none',
                },
              }),
            }}
          />
          {isLive ? 'LIVE' : 'OFFLINE'}
        </Box>

        {elapsedDuration && (
          <Box
            sx={{
              bgcolor: 'rgba(15, 23, 42, 0.8)',
              color: '#F8FAFC',
              px: 1,
              py: 0.4,
              borderRadius: 1.5,
              fontWeight: 700,
              fontSize: '0.75rem',
              fontVariantNumeric: 'tabular-nums',
              flexShrink: 0,
            }}
          >
            {elapsedDuration}
          </Box>
        )}

        {isLive && (
          <Box
            role="status"
            aria-atomic="true"
            aria-label={`${viewerCount.toLocaleString('vi-VN')} người xem`}
            sx={{
              bgcolor: 'rgba(15, 23, 42, 0.8)',
              color: '#FFFFFF',
              px: 1.1,
              py: 0.4,
              borderRadius: 1.5,
              fontWeight: 700,
              fontSize: '0.75rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.55,
              flexShrink: 0,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <VisibilityOutlinedIcon sx={{ fontSize: 15 }} />
            <span>{viewerCount.toLocaleString('vi-VN')} người xem</span>
          </Box>
        )}

        {title && (
          <Box
            sx={{
              display: { xs: 'none', sm: 'inline-flex' },
              alignItems: 'center',
              gap: 0.75,
              bgcolor: 'rgba(15, 23, 42, 0.78)',
              color: '#F8FAFC',
              px: 1.25,
              py: 0.4,
              borderRadius: 1.5,
              minWidth: 0,
              maxWidth: '100%',
            }}
          >
            <LiveTvRoundedIcon sx={{ fontSize: 16, flexShrink: 0 }} />
            <Typography
              variant="body2"
              noWrap
              sx={{ fontWeight: 600, color: 'inherit' }}
            >
              {title}
            </Typography>
          </Box>
        )}
      </Box>

      {/* Center Status Placeholder when Video is Unavailable */}
      {!showVideoElement && (
        <Box
          sx={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 1,
            color: '#F8FAFC',
            px: 2.5,
            textAlign: 'center',
            zIndex: 5,
            maxWidth: 420,
          }}
        >
          {!isLive ? (
            <>
              <LiveTvRoundedIcon sx={{ fontSize: { xs: 36, md: 48 }, color: '#64748B' }} />
              <Typography
                sx={{ fontWeight: 700, fontSize: { xs: '0.95rem', md: '1.1rem' } }}
              >
                Chưa có phiên Livestream đang phát
              </Typography>
              <Typography
                variant="body2"
                sx={{ color: '#94A3B8', fontSize: { xs: '0.8rem', md: '0.875rem' } }}
              >
                Video trực tiếp sẽ tự động hiển thị ngay khi Shop bắt đầu phát sóng.
              </Typography>
            </>
          ) : videoStatus === 'connecting' ? (
            <>
              <CircularProgress size={32} color="inherit" />
              <Typography variant="body2" sx={{ color: '#CBD5E1' }}>
                Đang kết nối luồng video trực tiếp...
              </Typography>
            </>
          ) : videoStatus === 'error' ? (
            <>
              <VideocamOffRoundedIcon sx={{ fontSize: { xs: 36, md: 44 }, color: '#F87171' }} />
              <Typography variant="body2" sx={{ color: '#F8FAFC' }}>
                {videoError || 'Mất kết nối luồng video livestream.'}
              </Typography>
              <Button
                variant="outlined"
                color="inherit"
                size="small"
                startIcon={<RefreshRoundedIcon />}
                onClick={onRetry}
                sx={{ mt: 0.5, borderColor: 'rgba(255,255,255,0.4)' }}
              >
                Thử kết nối lại
              </Button>
            </>
          ) : (
            <>
              <VideocamOffRoundedIcon sx={{ fontSize: { xs: 36, md: 44 }, color: '#FBBF24' }} />
              <Typography variant="body2" sx={{ color: '#E2E8F0' }}>
                {videoMutedBySeller
                  ? 'Shop đang tạm tắt camera.'
                  : 'Đang chờ Shop bật luồng video...'}
              </Typography>
            </>
          )}
        </Box>
      )}

      {/* Centered-Bottom Floating Muted Autoplay Prompt (F12) */}
      {isLive && showVideoElement && muted && (
        <Button
          variant="contained"
          size="small"
          startIcon={<VolumeOffRoundedIcon fontSize="small" />}
          onClick={onToggleMute}
          aria-label="Chạm để bật âm thanh livestream"
          sx={{
            position: 'absolute',
            bottom: { xs: 56, md: 20 },
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 11,
            borderRadius: 999,
            px: 2,
            py: 0.65,
            minHeight: { xs: 36, md: 38 },
            whiteSpace: 'nowrap',
            bgcolor: 'rgba(15, 23, 42, 0.86)',
            color: '#FFFFFF',
            border: '1px solid rgba(255, 255, 255, 0.28)',
            backdropFilter: 'blur(8px)',
            fontWeight: 700,
            fontSize: '0.8rem',
            boxShadow: '0 6px 20px rgba(0, 0, 0, 0.35)',
            '&:hover': {
              bgcolor: 'rgba(15, 23, 42, 0.96)',
            },
          }}
        >
          Chạm để bật âm thanh
        </Button>
      )}

      {/* Bottom-Right Controls: Error Toast, Audio Toggle & Fullscreen */}
      {isLive && (
        <Box
          sx={{
            position: 'absolute',
            bottom: { xs: 10, md: 16 },
            right: { xs: 10, md: 16 },
            left: { xs: 10, md: 'auto' },
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 1,
            zIndex: 10,
            pointerEvents: 'none',
          }}
        >
          {videoError && showVideoElement && (
            <Typography
              variant="caption"
              sx={{
                bgcolor: 'rgba(153, 27, 27, 0.92)',
                color: '#FFFFFF',
                px: 1.25,
                py: 0.5,
                borderRadius: 1,
                minWidth: 0,
                pointerEvents: 'auto',
              }}
            >
              {videoError}
            </Typography>
          )}
          <Button
            variant="contained"
            size="small"
            color={muted ? 'warning' : 'success'}
            startIcon={muted ? <VolumeOffRoundedIcon /> : <VolumeUpRoundedIcon />}
            onClick={onToggleMute}
            aria-label={muted ? 'Bật âm thanh livestream' : 'Tắt âm thanh livestream'}
            sx={{
              fontWeight: 700,
              flexShrink: 0,
              minHeight: { xs: 36, md: 36 },
              pointerEvents: 'auto',
            }}
          >
            {muted ? 'Bật tiếng' : 'Tắt tiếng'}
          </Button>
          {fullscreenSupported && (
            <IconButton
              size="small"
              onClick={handleToggleFullscreen}
              aria-label={isFullscreen ? 'Thoát toàn màn hình' : 'Xem toàn màn hình'}
              sx={{
                minWidth: { xs: 36, md: 36 },
                minHeight: { xs: 36, md: 36 },
                bgcolor: 'rgba(15, 23, 42, 0.82)',
                color: '#FFFFFF',
                border: '1px solid rgba(255, 255, 255, 0.24)',
                flexShrink: 0,
                pointerEvents: 'auto',
                '&:hover': {
                  bgcolor: 'rgba(15, 23, 42, 0.96)',
                },
              }}
            >
              {isFullscreen ? (
                <FullscreenExitRoundedIcon fontSize="small" />
              ) : (
                <FullscreenRoundedIcon fontSize="small" />
              )}
            </IconButton>
          )}
        </Box>
      )}
    </Box>
  );
};
