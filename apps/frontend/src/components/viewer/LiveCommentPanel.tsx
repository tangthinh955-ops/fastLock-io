import React, { useEffect, useRef, useState, type RefObject } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  IconButton,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import ForumOutlinedIcon from '@mui/icons-material/ForumOutlined';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import SendRoundedIcon from '@mui/icons-material/SendRounded';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import type {
  ActiveLivestream,
  LivestreamComment,
} from '../../hooks/useViewerLivestream';
import { liveStudioTokens } from '../../theme';
import { formatTimeHHMM } from '../../utils/liveFormatters';

interface LiveCommentPanelProps {
  activeStream: ActiveLivestream | null;
  shopName?: string;
  canConsult?: boolean;
  loading: boolean;
  connected: boolean;
  error: string;
  comments: LivestreamComment[];
  currentUserId?: string;
  currentUserName?: string;
  inputText: string;
  onInputChange: (value: string) => void;
  onSend: () => void;
  onRetry: () => void;
  onReconnect?: () => void;
  onOpenConsult: () => void;
  onOpenCatalog?: () => void;
  inputRef?: RefObject<HTMLInputElement | null>;
  productCount?: number;
}

export const LiveCommentPanel: React.FC<LiveCommentPanelProps> = ({
  activeStream,
  shopName,
  canConsult = false,
  loading,
  connected,
  error,
  comments,
  currentUserId,
  currentUserName,
  inputText,
  onInputChange,
  onSend,
  onRetry,
  onReconnect,
  onOpenConsult,
  onOpenCatalog,
  inputRef,
  productCount,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const isNearBottomRef = useRef(true);
  const prevStreamIdRef = useRef<string | undefined>(activeStream?.id);
  const prevLastCommentIdRef = useRef<string | null>(
    comments[comments.length - 1]?.id ?? null,
  );
  const prevCountRef = useRef(comments.length);
  const [newMessagesCount, setNewMessagesCount] = useState(0);

  const handleReconnect = onReconnect ?? onRetry;

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    const el = scrollContainerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
    isNearBottomRef.current = true;
    setNewMessagesCount(0);
  };

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const nearBottom = distanceFromBottom < 80;
    isNearBottomRef.current = nearBottom;
    if (nearBottom) {
      setNewMessagesCount(0);
    }
  };

  const lastCommentId = comments[comments.length - 1]?.id ?? null;

  useEffect(() => {
    const currentStreamId = activeStream?.id;
    if (prevStreamIdRef.current !== currentStreamId) {
      prevStreamIdRef.current = currentStreamId;
      prevLastCommentIdRef.current = lastCommentId;
      prevCountRef.current = comments.length;
      isNearBottomRef.current = true;
      setNewMessagesCount(0);
      requestAnimationFrame(() => {
        const el = scrollContainerRef.current;
        if (el) {
          el.scrollTop = el.scrollHeight;
        }
      });
      return;
    }

    const prevLastId = prevLastCommentIdRef.current;
    const prevCount = prevCountRef.current;
    prevLastCommentIdRef.current = lastCommentId;
    prevCountRef.current = comments.length;

    if (!lastCommentId || comments.length === 0) {
      setNewMessagesCount(0);
      return;
    }

    if (lastCommentId === prevLastId && comments.length <= prevCount) {
      return;
    }

    let addedCount = comments.length - prevCount;
    if (prevLastId) {
      const prevIdx = comments.findIndex((item) => item.id === prevLastId);
      if (prevIdx >= 0) {
        addedCount = comments.length - 1 - prevIdx;
      }
    }
    if (addedCount <= 0) {
      addedCount = 1;
    }

    if (isNearBottomRef.current || !prevLastId) {
      scrollToBottom(prevLastId ? 'smooth' : 'auto');
    } else {
      setNewMessagesCount((count) => count + addedCount);
    }
  }, [activeStream?.id, comments, lastCommentId]);

  const showCountBadge =
    typeof productCount === 'number' && productCount > 0;
  const canSend = Boolean(inputText.trim() && connected);

  return (
    <Paper
      variant="outlined"
      sx={{
        flex: 1,
        minWidth: { xs: 0, md: 360 },
        maxWidth: { md: 440 },
        minHeight: 0,
        borderRadius: { xs: 0, md: 3 },
        border: { xs: 'none', md: `1px solid ${liveStudioTokens.border}` },
        borderTop: `1px solid ${liveStudioTokens.border}`,
        display: 'flex',
        flexDirection: 'column',
        bgcolor: liveStudioTokens.surfaceBg,
        color: liveStudioTokens.textPrimary,
        overflow: 'hidden',
      }}
    >
      {/* Header & Quick Actions */}
      <Box
        sx={{
          px: { xs: 1.5, md: 2 },
          py: { xs: 1, md: 1.5 },
          borderBottom: `1px solid ${liveStudioTokens.border}`,
          bgcolor: liveStudioTokens.surfaceBg,
          flexShrink: 0,
        }}
      >
        <Stack
          direction="row"
          spacing={0.75}
          sx={{
            alignItems: 'center',
            justifyContent: 'space-between',
            minWidth: 0,
          }}
        >
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Stack
              direction="row"
              spacing={0.65}
              sx={{ alignItems: 'center', minWidth: 0 }}
            >
              <ChatBubbleOutlineRoundedIcon
                sx={{
                  fontSize: 18,
                  color: liveStudioTokens.primaryText,
                  flexShrink: 0,
                }}
              />
              <Typography
                variant="subtitle1"
                noWrap
                title="Bình luận trực tiếp"
                sx={{
                  fontWeight: 700,
                  color: liveStudioTokens.textPrimary,
                  fontSize: { xs: '0.9rem', sm: '1rem' },
                }}
              >
                Bình luận trực tiếp
              </Typography>
            </Stack>
            <Stack
              direction="row"
              spacing={0.6}
              sx={{ alignItems: 'center', mt: 0.15, minWidth: 0 }}
            >
              {activeStream && (
                <Box
                  component="span"
                  sx={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    flexShrink: 0,
                    bgcolor: connected
                      ? liveStudioTokens.orderEmerald
                      : liveStudioTokens.spotlightAccent,
                  }}
                />
              )}
              <Typography
                variant="caption"
                noWrap
                sx={{ color: liveStudioTokens.textSecondary, display: 'block' }}
              >
                {activeStream
                  ? `${activeStream.seller.name} · ${connected ? 'Đã kết nối' : 'Đang kết nối...'}`
                  : loading
                    ? 'Đang tải livestream...'
                    : shopName
                      ? `${shopName} · Hiện đang OFFLINE`
                      : 'Hiện chưa có shop phát sóng'}
              </Typography>
            </Stack>
          </Box>

          <Stack
            direction="row"
            spacing={0.75}
            sx={{ flexShrink: 0, alignItems: 'center' }}
          >
            {onOpenCatalog && Boolean(activeStream) && (
              <Tooltip title="Danh sách sản phẩm mở bán">
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<ShoppingBagOutlinedIcon sx={{ fontSize: 16 }} />}
                  onClick={onOpenCatalog}
                  sx={{
                    flexShrink: 0,
                    minHeight: { xs: 36, md: 34 },
                    minWidth: 'auto',
                    px: { xs: 1, sm: 1.25 },
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    bgcolor: liveStudioTokens.surfaceElevated,
                    borderColor: liveStudioTokens.borderStrong,
                    color: liveStudioTokens.textPrimary,
                    '&:hover': {
                      bgcolor: liveStudioTokens.surfaceHover,
                      borderColor: liveStudioTokens.textSecondary,
                    },
                  }}
                >
                  <Box
                    component="span"
                    sx={{ display: { xs: 'none', sm: 'inline' } }}
                  >
                    Sản phẩm{showCountBadge ? ` (${productCount})` : ''}
                  </Box>
                  <Box
                    component="span"
                    sx={{ display: { xs: 'inline', sm: 'none' } }}
                  >
                    SP{showCountBadge ? ` (${productCount})` : ''}
                  </Box>
                </Button>
              </Tooltip>
            )}

            <Button
              variant="outlined"
              size="small"
              startIcon={<ForumOutlinedIcon sx={{ fontSize: 16 }} />}
              disabled={!activeStream && !canConsult}
              onClick={onOpenConsult}
              sx={{
                flexShrink: 0,
                minHeight: { xs: 36, md: 34 },
                minWidth: 'auto',
                px: { xs: 1, sm: 1.25 },
                fontSize: '0.75rem',
                fontWeight: 700,
                whiteSpace: 'nowrap',
                bgcolor: liveStudioTokens.primarySoft,
                borderColor: liveStudioTokens.primaryBorder,
                color: liveStudioTokens.primaryText,
                '&:hover': {
                  bgcolor: 'rgba(59, 130, 246, 0.28)',
                  borderColor: liveStudioTokens.primaryText,
                },
                '&.Mui-disabled': {
                  bgcolor: 'rgba(148, 163, 184, 0.08)',
                  borderColor: liveStudioTokens.border,
                  color: liveStudioTokens.textMuted,
                },
              }}
            >
              Tư vấn AI
            </Button>
          </Stack>
        </Stack>

        <Box
          sx={{
            mt: 0.75,
            px: 1.15,
            py: 0.55,
            borderRadius: 1.5,
            bgcolor: liveStudioTokens.stageBg,
            border: `1px solid ${liveStudioTokens.border}`,
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
          }}
        >
          <ShoppingBagOutlinedIcon
            sx={{
              fontSize: 15,
              color: liveStudioTokens.orderEmerald,
              flexShrink: 0,
            }}
          />
          <Typography
            variant="caption"
            sx={{ color: liveStudioTokens.textSecondary }}
          >
            Chốt đơn nhanh: gõ{' '}
            <Box
              component="strong"
              sx={{ color: liveStudioTokens.textPrimary, fontWeight: 700 }}
            >
              Mã SKU + SĐT
            </Box>{' '}
            (VD: SP01 0912345678)
          </Typography>
        </Box>
      </Box>

      {error && (
        <Alert
          severity="error"
          sx={{
            borderRadius: 0,
            py: 0.5,
            flexShrink: 0,
            bgcolor: liveStudioTokens.liveCrimsonSoft,
            color: '#FECDD3',
            borderBottom: `1px solid ${liveStudioTokens.liveCrimsonBorder}`,
            '& .MuiAlert-icon': { color: '#FB7185' },
          }}
          action={
            <Button
              color="inherit"
              size="small"
              onClick={handleReconnect}
              sx={{ fontWeight: 700 }}
            >
              Thử lại
            </Button>
          }
        >
          {error}
        </Alert>
      )}

      {/* Comment Stream with Floating New-Messages Pill */}
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          position: 'relative',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <Box
          ref={scrollContainerRef}
          onScroll={handleScroll}
          sx={{
            flex: 1,
            minHeight: 0,
            pt: { xs: 1.25, md: 1.75 },
            px: { xs: 1.5, md: 2 },
            pb: 1,
            overflowY: 'auto',
            bgcolor: liveStudioTokens.stageBg,
            scrollbarWidth: 'thin',
            scrollbarColor: `${liveStudioTokens.borderStrong} transparent`,
            display: 'flex',
            flexDirection: 'column',
            gap: 1.25,
          }}
        >
          {comments.length === 0 && (
            <Stack
              spacing={1.25}
              sx={{
                my: 'auto',
                px: 2,
                alignItems: 'center',
                textAlign: 'center',
              }}
            >
              <Typography
                variant="body2"
                sx={{ color: liveStudioTokens.textSecondary }}
              >
                {activeStream && connected
                  ? 'Hãy gửi bình luận để trò chuyện hoặc chốt đơn trực tiếp.'
                  : activeStream
                    ? 'Đang mất kết nối tới phòng bình luận trực tiếp.'
                    : 'Shop chưa phát sóng livestream. Hãy làm mới khi phiên Live bắt đầu.'}
              </Typography>
              {(!activeStream || !connected) && (
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<RefreshRoundedIcon fontSize="small" />}
                  disabled={loading}
                  onClick={handleReconnect}
                  sx={{
                    fontWeight: 700,
                    borderRadius: 2,
                    bgcolor: liveStudioTokens.primarySoft,
                    borderColor: liveStudioTokens.primaryBorder,
                    color: liveStudioTokens.primaryText,
                    '&:hover': {
                      bgcolor: 'rgba(59, 130, 246, 0.28)',
                      borderColor: liveStudioTokens.primaryText,
                    },
                  }}
                >
                  Làm mới / Kết nối lại
                </Button>
              )}
            </Stack>
          )}

          {comments.map((comment) => {
            const isSelf = comment.buyerId
              ? comment.buyerId === currentUserId
              : Boolean(currentUserName && comment.buyerName === currentUserName);
            const isSeller = comment.senderRole === 'SELLER';
            const isFailedOrder = Boolean(
              comment.isOrder &&
                (comment.orderSuccess === false || comment.outOfStock),
            );
            const isSuccessfulOrder = Boolean(comment.isOrder && !isFailedOrder);
            const timeLabel = formatTimeHHMM(comment.createdAt);

            return (
              <Box
                key={comment.id}
                sx={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 1,
                  flexDirection: isSelf ? 'row-reverse' : 'row',
                }}
              >
                <Avatar
                  sx={{
                    bgcolor: isSuccessfulOrder
                      ? '#059669'
                      : isFailedOrder
                        ? liveStudioTokens.liveCrimson
                        : isSeller
                          ? liveStudioTokens.spotlightCta
                          : isSelf
                            ? '#2563EB'
                            : liveStudioTokens.surfaceHover,
                    color: '#FFFFFF',
                    border:
                      !isSuccessfulOrder && !isFailedOrder && !isSeller && !isSelf
                        ? `1px solid ${liveStudioTokens.borderStrong}`
                        : 'none',
                    width: 32,
                    height: 32,
                    fontSize: '0.85rem',
                    fontWeight: 700,
                    flexShrink: 0,
                  }}
                >
                  {comment.buyerName.charAt(0).toUpperCase() || 'K'}
                </Avatar>
                <Paper
                  variant="outlined"
                  sx={{
                    px: 1.5,
                    py: 1,
                    maxWidth: '80%',
                    minWidth: 0,
                    bgcolor: isSuccessfulOrder
                      ? liveStudioTokens.orderEmeraldSoft
                      : isFailedOrder
                        ? liveStudioTokens.liveCrimsonSoft
                        : isSeller
                          ? liveStudioTokens.spotlightSoft
                          : isSelf
                            ? liveStudioTokens.primarySoft
                            : liveStudioTokens.surfaceElevated,
                    borderColor: isSuccessfulOrder
                      ? liveStudioTokens.orderEmeraldBorder
                      : isFailedOrder
                        ? liveStudioTokens.liveCrimsonBorder
                        : isSeller
                          ? liveStudioTokens.spotlightBorder
                          : isSelf
                            ? liveStudioTokens.primaryBorder
                            : liveStudioTokens.border,
                    borderRadius: 2.5,
                  }}
                >
                  <Stack
                    direction="row"
                    spacing={0.75}
                    sx={{
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      mb: 0.25,
                      justifyContent: 'space-between',
                    }}
                  >
                    <Stack
                      direction="row"
                      spacing={0.6}
                      sx={{ alignItems: 'center', flexWrap: 'wrap', minWidth: 0 }}
                    >
                      <Typography
                        variant="caption"
                        sx={{
                          fontWeight: 700,
                          color: isSuccessfulOrder
                            ? liveStudioTokens.orderEmeraldText
                            : isFailedOrder
                              ? '#FDA4AF'
                              : isSeller
                                ? liveStudioTokens.spotlightText
                                : isSelf
                                  ? liveStudioTokens.primaryText
                                  : liveStudioTokens.textSecondary,
                        }}
                      >
                        {comment.buyerName}
                      </Typography>
                      {isSeller && (
                        <Chip
                          label="Chủ Shop"
                          size="small"
                          sx={{
                            height: 19,
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            bgcolor: 'rgba(249, 115, 22, 0.24)',
                            color: liveStudioTokens.spotlightText,
                            border: `1px solid ${liveStudioTokens.spotlightBorder}`,
                            '& .MuiChip-label': { px: 0.75 },
                          }}
                        />
                      )}
                      {isSuccessfulOrder && comment.sku && (
                        <Chip
                          label={`Đã chốt ${comment.sku}`}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            bgcolor: 'rgba(16, 185, 129, 0.24)',
                            color: liveStudioTokens.orderEmeraldText,
                            border: `1px solid ${liveStudioTokens.orderEmeraldBorder}`,
                            '& .MuiChip-label': { px: 0.75 },
                          }}
                        />
                      )}
                      {isFailedOrder && comment.sku && (
                        <Chip
                          size="small"
                          label={`Hết hàng ${comment.sku}`}
                          sx={{
                            height: 20,
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            bgcolor: 'rgba(225, 29, 72, 0.24)',
                            color: '#FECDD3',
                            border: `1px solid ${liveStudioTokens.liveCrimsonBorder}`,
                            '& .MuiChip-label': { px: 0.75 },
                          }}
                        />
                      )}
                    </Stack>

                    {timeLabel && (
                      <Typography
                        variant="caption"
                        sx={{
                          color: liveStudioTokens.textMuted,
                          fontSize: '0.68rem',
                          fontVariantNumeric: 'tabular-nums',
                          flexShrink: 0,
                        }}
                      >
                        {timeLabel}
                      </Typography>
                    )}
                  </Stack>

                  <Typography
                    variant="body2"
                    sx={{
                      color: liveStudioTokens.textPrimary,
                      whiteSpace: 'pre-wrap',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {comment.content}
                  </Typography>
                </Paper>
              </Box>
            );
          })}
          <Box sx={{ height: 8, flexShrink: 0 }} />
        </Box>

        {newMessagesCount > 0 && (
          <Button
            variant="contained"
            size="small"
            onClick={() => scrollToBottom('smooth')}
            sx={{
              position: 'absolute',
              bottom: 10,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 5,
              borderRadius: 999,
              px: 1.75,
              py: 0.5,
              minHeight: { xs: 34, md: 32 },
              fontSize: '0.75rem',
              fontWeight: 700,
              whiteSpace: 'nowrap',
              bgcolor: '#2563EB',
              color: '#FFFFFF',
              border: `1px solid ${liveStudioTokens.primaryBorder}`,
              boxShadow: '0 8px 20px rgba(0, 0, 0, 0.45)',
              '&:hover': {
                bgcolor: '#1D4ED8',
              },
            }}
          >
            Có {newMessagesCount} bình luận mới ↓
          </Button>
        )}
      </Box>

      {/* Compact Reconnect Banner when Live Stream Exists but Socket Disconnected */}
      {activeStream && !connected && (
        <Box
          sx={{
            px: 1.5,
            py: 0.65,
            bgcolor: liveStudioTokens.spotlightSoft,
            borderTop: `1px solid ${liveStudioTokens.spotlightBorder}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
            flexShrink: 0,
          }}
        >
          <Typography
            variant="caption"
            sx={{ color: liveStudioTokens.spotlightText, fontWeight: 600 }}
          >
            Mất kết nối khung chat trực tiếp.
          </Typography>
          <Button
            size="small"
            variant="outlined"
            startIcon={<RefreshRoundedIcon sx={{ fontSize: 15 }} />}
            disabled={loading}
            onClick={handleReconnect}
            sx={{
              minHeight: { xs: 30, md: 28 },
              py: 0.25,
              px: 1,
              fontSize: '0.72rem',
              fontWeight: 700,
              flexShrink: 0,
              borderColor: liveStudioTokens.spotlightBorder,
              color: liveStudioTokens.spotlightText,
              '&:hover': {
                bgcolor: 'rgba(249, 115, 22, 0.22)',
                borderColor: liveStudioTokens.spotlightAccent,
              },
            }}
          >
            Kết nối lại
          </Button>
        </Box>
      )}

      {/* Sticky Comment Input */}
      <Box
        sx={{
          p: { xs: 1, md: 1.5 },
          bgcolor: liveStudioTokens.surfaceBg,
          borderTop: `1px solid ${liveStudioTokens.border}`,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
          flexShrink: 0,
        }}
      >
        <TextField
          fullWidth
          size="small"
          inputRef={inputRef}
          placeholder="Gõ bình luận (VD: SP01 0912345678)..."
          variant="outlined"
          value={inputText}
          onChange={(event) => onInputChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') onSend();
          }}
          disabled={!connected}
          sx={{
            '& .MuiOutlinedInput-root': {
              bgcolor: liveStudioTokens.inputBg,
              color: liveStudioTokens.textPrimary,
              borderRadius: 2.5,
              '& fieldset': {
                borderColor: liveStudioTokens.border,
              },
              '&:hover fieldset': {
                borderColor: liveStudioTokens.borderStrong,
              },
              '&.Mui-focused fieldset': {
                borderColor: liveStudioTokens.spotlightAccent,
                borderWidth: 1.5,
              },
              '&.Mui-disabled': {
                bgcolor: 'rgba(14, 22, 38, 0.6)',
                color: liveStudioTokens.textMuted,
                '& fieldset': {
                  borderColor: liveStudioTokens.border,
                },
              },
            },
            '& .MuiInputBase-input': {
              color: liveStudioTokens.textPrimary,
              '&::placeholder': {
                color: liveStudioTokens.textSecondary,
                opacity: 1,
              },
              '&.Mui-disabled': {
                WebkitTextFillColor: liveStudioTokens.textMuted,
              },
            },
          }}
        />
        <IconButton
          aria-label="Gửi bình luận"
          onClick={onSend}
          disabled={!canSend}
          sx={{
            bgcolor: canSend ? '#2563EB' : liveStudioTokens.surfaceElevated,
            color: canSend ? '#FFFFFF' : liveStudioTokens.textMuted,
            border: `1px solid ${
              canSend ? liveStudioTokens.primaryBorder : liveStudioTokens.border
            }`,
            '&:hover': {
              bgcolor: '#1D4ED8',
            },
            '&.Mui-disabled': {
              bgcolor: liveStudioTokens.surfaceElevated,
              color: liveStudioTokens.textMuted,
            },
          }}
        >
          <SendRoundedIcon fontSize="small" />
        </IconButton>
      </Box>
    </Paper>
  );
};
