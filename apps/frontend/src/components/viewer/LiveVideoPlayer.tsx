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
import type { PinnedLiveProduct } from '../../hooks/useViewerLivestream';
import { liveStudioTokens } from '../../theme';
import { formatElapsedDuration } from '../../utils/liveFormatters';
import { LiveSpotlightCard } from './LiveSpotlightCard';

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
  pinnedProduct?: PinnedLiveProduct | null;
  onQuickOrder?: (sku: string) => void;
  onToggleMute: () => void;
  onRetry: () => void;
}

const HUD_GLASS_PILL_SX = {
  bgcolor: liveStudioTokens.glassBg,
  backdropFilter: 'blur(10px)',
  WebkitBackdropFilter: 'blur(10px)',
  border: `1px solid ${liveStudioTokens.glassBorder}`,
  color: liveStudioTokens.textPrimary,
  borderRadius: 1.75,
} as const;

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
  pinnedProduct = null,
  onQuickOrder,
  onToggleMute,
  onRetry,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isPortraitVideo, setIsPortraitVideo] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const showVideoElement = isLive && hasVideo && !videoMutedBySeller;
  const hasSpotlight = Boolean(isLive && pinnedProduct && onQuickOrder);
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
        bgcolor: liveStudioTokens.stageBg,
        backgroundImage:
          'radial-gradient(circle at 50% 35%, rgba(30, 45, 74, 0.42) 0%, rgba(11, 18, 32, 0.96) 76%)',
        border: isFullscreen
          ? 'none'
          : { xs: 'none', md: `1px solid ${liveStudioTokens.border}` },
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
            bgcolor: isLive
              ? liveStudioTokens.liveCrimson
              : liveStudioTokens.glassBg,
            color: '#FFFFFF',
            border: isLive
              ? '1px solid rgba(255, 255, 255, 0.22)'
              : `1px solid ${liveStudioTokens.glassBorder}`,
            backdropFilter: isLive ? 'none' : 'blur(10px)',
            WebkitBackdropFilter: isLive ? 'none' : 'blur(10px)',
            boxShadow: isLive
              ? '0 4px 14px rgba(225, 29, 72, 0.42)'
              : 'none',
            px: 1.15,
            py: 0.4,
            borderRadius: 1.75,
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
              bgcolor: isLive ? '#FFFFFF' : liveStudioTokens.textSecondary,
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
              ...HUD_GLASS_PILL_SX,
              px: 1,
              py: 0.4,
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
              ...HUD_GLASS_PILL_SX,
              px: 1.1,
              py: 0.4,
              fontWeight: 700,
              fontSize: '0.75rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.55,
              flexShrink: 0,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <VisibilityOutlinedIcon
              sx={{ fontSize: 15, color: liveStudioTokens.textSecondary }}
            />
            <span>{viewerCount.toLocaleString('vi-VN')} người xem</span>
          </Box>
        )}

        {title && (
          <Box
            sx={{
              ...HUD_GLASS_PILL_SX,
              display: { xs: 'none', sm: 'inline-flex' },
              alignItems: 'center',
              gap: 0.75,
              px: 1.25,
              py: 0.4,
              minWidth: 0,
              maxWidth: '100%',
            }}
          >
            <LiveTvRoundedIcon
              sx={{
                fontSize: 16,
                flexShrink: 0,
                color: liveStudioTokens.textSecondary,
              }}
            />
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
            color: liveStudioTokens.textPrimary,
            px: 2.5,
            textAlign: 'center',
            zIndex: 5,
            maxWidth: 420,
          }}
        >
          {!isLive ? (
            <>
              <LiveTvRoundedIcon
                sx={{
                  fontSize: { xs: 36, md: 48 },
                  color: liveStudioTokens.textMuted,
                }}
              />
              <Typography
                sx={{
                  fontWeight: 700,
                  fontSize: { xs: '0.95rem', md: '1.1rem' },
                  color: liveStudioTokens.textPrimary,
                }}
              >
                Chưa có phiên Livestream đang phát
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  color: liveStudioTokens.textSecondary,
                  fontSize: { xs: '0.8rem', md: '0.875rem' },
                }}
              >
                Video trực tiếp sẽ tự động hiển thị ngay khi Shop bắt đầu phát sóng.
              </Typography>
            </>
          ) : videoStatus === 'connecting' ? (
            <>
              <CircularProgress
                size={32}
                sx={{ color: liveStudioTokens.textPrimary }}
              />
              <Typography
                variant="body2"
                sx={{ color: liveStudioTokens.textSecondary }}
              >
                Đang kết nối luồng video trực tiếp...
              </Typography>
            </>
          ) : videoStatus === 'error' ? (
            <>
              <VideocamOffRoundedIcon
                sx={{ fontSize: { xs: 36, md: 44 }, color: '#FDA4AF' }}
              />
              <Typography
                variant="body2"
                sx={{ color: liveStudioTokens.textPrimary }}
              >
                {videoError || 'Mất kết nối luồng video livestream.'}
              </Typography>
              <Button
                variant="outlined"
                color="inherit"
                size="small"
                startIcon={<RefreshRoundedIcon />}
                onClick={onRetry}
                sx={{
                  mt: 0.5,
                  borderColor: liveStudioTokens.borderStrong,
                  color: liveStudioTokens.textPrimary,
                  bgcolor: liveStudioTokens.surfaceElevated,
                  '&:hover': {
                    bgcolor: liveStudioTokens.surfaceHover,
                    borderColor: liveStudioTokens.textSecondary,
                  },
                }}
              >
                Thử kết nối lại
              </Button>
            </>
          ) : (
            <>
              <VideocamOffRoundedIcon
                sx={{
                  fontSize: { xs: 36, md: 44 },
                  color: liveStudioTokens.spotlightText,
                }}
              />
              <Typography
                variant="body2"
                sx={{ color: liveStudioTokens.textSecondary }}
              >
                {videoMutedBySeller
                  ? 'Shop đang tạm tắt camera.'
                  : 'Đang chờ Shop bật luồng video...'}
              </Typography>
            </>
          )}
        </Box>
      )}

      {/* Centered Floating Muted Autoplay Prompt (F12) */}
      {isLive && showVideoElement && muted && (
        <Button
          variant="contained"
          size="small"
          startIcon={<VolumeOffRoundedIcon fontSize="small" />}
          onClick={onToggleMute}
          aria-label="Chạm để bật âm thanh livestream"
          sx={{
            position: 'absolute',
            top: hasSpotlight ? { xs: 42, sm: 50, md: 58 } : 'auto',
            bottom: hasSpotlight ? 'auto' : { xs: 56, md: 20 },
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 13,
            borderRadius: 999,
            px: 2,
            py: 0.55,
            minHeight: { xs: 32, md: 38 },
            whiteSpace: 'nowrap',
            bgcolor: liveStudioTokens.glassBg,
            color: liveStudioTokens.textPrimary,
            border: `1px solid ${liveStudioTokens.glassBorder}`,
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            fontWeight: 700,
            fontSize: '0.78rem',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.42)',
            '&:hover': {
              bgcolor: liveStudioTokens.surfaceElevated,
            },
          }}
        >
          Chạm để bật âm thanh
        </Button>
      )}

      {/* Bottom-Left Realtime Spotlight Pinned Product Card */}
      {isLive && pinnedProduct && onQuickOrder && (
        <Box
          sx={{
            position: 'absolute',
            bottom: { xs: 54, sm: 14, md: 60, lg: 16 },
            left: { xs: 8, sm: 14, md: 16 },
            width: { xs: '100%', sm: 'auto' },
            zIndex: 12,
            pointerEvents: 'none',
            display: 'flex',
            justifyContent: 'flex-start',
          }}
        >
          <LiveSpotlightCard
            product={pinnedProduct}
            onQuickOrder={onQuickOrder}
          />
        </Box>
      )}

      {/* Bottom-Right Controls: Error Toast, Audio Toggle & Fullscreen */}
      {isLive && (
        <Box
          sx={{
            position: 'absolute',
            bottom: { xs: 10, md: 16 },
            right: { xs: 10, md: 16 },
            maxWidth: 'calc(100% - 20px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'flex-end',
            gap: 1,
            zIndex: 11,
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
                borderRadius: 1.5,
                border: `1px solid ${liveStudioTokens.liveCrimsonBorder}`,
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
            startIcon={
              muted ? (
                <VolumeOffRoundedIcon fontSize="small" />
              ) : (
                <VolumeUpRoundedIcon fontSize="small" />
              )
            }
            onClick={onToggleMute}
            aria-label={muted ? 'Bật âm thanh livestream' : 'Tắt âm thanh livestream'}
            sx={{
              fontWeight: 700,
              fontSize: '0.78rem',
              flexShrink: 0,
              minHeight: { xs: 36, md: 36 },
              px: 1.5,
              borderRadius: 2,
              pointerEvents: 'auto',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
              ...(muted
                ? {
                    bgcolor: liveStudioTokens.glassBg,
                    color: liveStudioTokens.textPrimary,
                    border: `1px solid ${liveStudioTokens.borderStrong}`,
                    '&:hover': {
                      bgcolor: liveStudioTokens.surfaceElevated,
                    },
                  }
                : {
                    bgcolor: 'rgba(16, 185, 129, 0.24)',
                    color: liveStudioTokens.orderEmeraldText,
                    border: `1px solid ${liveStudioTokens.orderEmeraldBorder}`,
                    '&:hover': {
                      bgcolor: 'rgba(16, 185, 129, 0.34)',
                    },
                  }),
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
                bgcolor: liveStudioTokens.glassBg,
                color: liveStudioTokens.textPrimary,
                border: `1px solid ${liveStudioTokens.glassBorder}`,
                backdropFilter: 'blur(10px)',
                WebkitBackdropFilter: 'blur(10px)',
                flexShrink: 0,
                pointerEvents: 'auto',
                '&:hover': {
                  bgcolor: liveStudioTokens.surfaceElevated,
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
