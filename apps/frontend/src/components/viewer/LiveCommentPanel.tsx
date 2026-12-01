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
import { surfaceTokens } from '../../theme';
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

  return (
    <Paper
      variant="outlined"
      sx={{
        flex: 1,
        minWidth: { xs: 0, md: 360 },
        maxWidth: { md: 440 },
        minHeight: 0,
        borderRadius: { xs: 0, md: 3 },
        border: { xs: 'none', md: `1px solid ${surfaceTokens.borderSubtle}` },
        borderTop: { xs: `1px solid ${surfaceTokens.borderSubtle}` },
        display: 'flex',
        flexDirection: 'column',
        bgcolor: 'background.paper',
        overflow: 'hidden',
      }}
    >
      {/* Header & Quick Actions */}
      <Box
        sx={{
          px: { xs: 1.5, md: 2 },
          py: { xs: 1, md: 1.5 },
          borderBottom: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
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
            <Stack direction="row" spacing={0.6} sx={{ alignItems: 'center', minWidth: 0 }}>
              <ChatBubbleOutlineRoundedIcon
                sx={{ fontSize: 18, color: 'primary.main', flexShrink: 0 }}
              />
              <Typography
                variant="subtitle1"
                noWrap
                title="Bình luận trực tiếp"
                sx={{
                  fontWeight: 700,
                  color: 'text.primary',
                  fontSize: { xs: '0.9rem', sm: '1rem' },
                }}
              >
                Bình luận trực tiếp
              </Typography>
            </Stack>
            <Typography
              variant="caption"
              noWrap
              sx={{ color: 'text.secondary', display: 'block', mt: 0.15 }}
            >
              {activeStream
                ? `${activeStream.seller.name} · ${connected ? 'Đã kết nối' : 'Đang kết nối...'}`
                : loading
                  ? 'Đang tải livestream...'
                  : shopName
                    ? `${shopName} · Hiện đang OFFLINE`
                    : 'Hiện chưa có shop phát sóng'}
            </Typography>
          </Box>

          <Stack direction="row" spacing={0.75} sx={{ flexShrink: 0, alignItems: 'center' }}>
            {onOpenCatalog && Boolean(activeStream) && (
              <Tooltip title="Danh sách sản phẩm mở bán">
                <Button
                  variant="outlined"
                  color="primary"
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
                  }}
                >
                  <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                    Sản phẩm{showCountBadge ? ` (${productCount})` : ''}
                  </Box>
                  <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                    SP{showCountBadge ? ` (${productCount})` : ''}
                  </Box>
                </Button>
              </Tooltip>
            )}

            <Button
              variant="outlined"
              color="primary"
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
                bgcolor: surfaceTokens.primarySoft,
                borderColor: surfaceTokens.primaryBorder,
                color: 'primary.main',
                '&:hover': {
                  bgcolor: surfaceTokens.primaryBorder,
                  borderColor: 'primary.dark',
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
            bgcolor: surfaceTokens.pageBg,
            border: '1px solid',
            borderColor: 'divider',
            display: 'flex',
            alignItems: 'center',
            gap: 0.75,
          }}
        >
          <ShoppingBagOutlinedIcon
            sx={{ fontSize: 15, color: 'success.main', flexShrink: 0 }}
          />
          <Typography variant="caption" color="text.secondary">
            Chốt đơn nhanh: gõ <strong>Mã SKU + SĐT</strong> (VD: SP01 0912345678)
          </Typography>
        </Box>
      </Box>

      {error && (
        <Alert
          severity="error"
          sx={{ borderRadius: 0, py: 0.5, flexShrink: 0 }}
          action={
            <Button color="inherit" size="small" onClick={handleReconnect}>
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
            bgcolor: surfaceTokens.pageBg,
            display: 'flex',
            flexDirection: 'column',
            gap: 1.25,
          }}
        >
          {comments.length === 0 && (
            <Stack
              spacing={1.25}
              sx={{ my: 'auto', px: 2, alignItems: 'center', textAlign: 'center' }}
            >
              <Typography variant="body2" color="text.secondary">
                {activeStream && connected
                  ? 'Hãy gửi bình luận để trò chuyện hoặc chốt đơn trực tiếp.'
                  : activeStream
                    ? 'Đang mất kết nối tới phòng bình luận trực tiếp.'
                    : 'Shop chưa phát sóng livestream. Hãy làm mới khi phiên Live bắt đầu.'}
              </Typography>
              {(!activeStream || !connected) && (
                <Button
                  variant="outlined"
                  color="primary"
                  size="small"
                  startIcon={<RefreshRoundedIcon fontSize="small" />}
                  disabled={loading}
                  onClick={handleReconnect}
                  sx={{ fontWeight: 700, borderRadius: 2 }}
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
                      ? 'success.main'
                      : isFailedOrder
                        ? 'error.main'
                        : isSeller
                          ? 'warning.main'
                          : '#475569',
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
                      ? surfaceTokens.successSoft
                      : isFailedOrder
                        ? surfaceTokens.liveRedSoft
                        : isSeller
                          ? surfaceTokens.systemSoft
                          : isSelf
                            ? surfaceTokens.primarySoft
                            : 'background.paper',
                    borderColor: isSuccessfulOrder
                      ? surfaceTokens.successBorder
                      : isFailedOrder
                        ? surfaceTokens.liveRedBorder
                        : isSeller
                          ? '#FDE68A'
                          : isSelf
                            ? surfaceTokens.primaryBorder
                            : 'divider',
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
                            ? surfaceTokens.successText
                            : isFailedOrder
                              ? surfaceTokens.liveRedText
                              : isSeller
                                ? surfaceTokens.warningText
                                : 'text.secondary',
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
                            bgcolor: surfaceTokens.warningSoft,
                            color: surfaceTokens.warningText,
                            border: '1px solid #FDE68A',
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
                            bgcolor: surfaceTokens.successBubble,
                            color: surfaceTokens.successText,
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
                            bgcolor: surfaceTokens.liveRedSoft,
                            color: surfaceTokens.liveRedText,
                            border: `1px solid ${surfaceTokens.liveRedBorder}`,
                          }}
                        />
                      )}
                    </Stack>

                    {timeLabel && (
                      <Typography
                        variant="caption"
                        sx={{
                          color: surfaceTokens.textMuted,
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
                      color: 'text.primary',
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
            color="primary"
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
              boxShadow: '0 6px 16px rgba(29, 78, 216, 0.28)',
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
            bgcolor: surfaceTokens.warningSoft,
            borderTop: '1px solid #FDE68A',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1,
            flexShrink: 0,
          }}
        >
          <Typography
            variant="caption"
            sx={{ color: surfaceTokens.warningText, fontWeight: 600 }}
          >
            Mất kết nối khung chat trực tiếp.
          </Typography>
          <Button
            size="small"
            variant="outlined"
            color="warning"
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
          bgcolor: 'background.paper',
          borderTop: '1px solid',
          borderColor: 'divider',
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
        />
        <IconButton
          color="primary"
          aria-label="Gửi bình luận"
          onClick={onSend}
          disabled={!inputText.trim() || !connected}
          sx={{
            bgcolor:
              inputText.trim() && connected
                ? 'primary.main'
                : surfaceTokens.mutedBg,
            color:
              inputText.trim() && connected
                ? 'primary.contrastText'
                : 'text.disabled',
            '&:hover': {
              bgcolor: 'primary.dark',
            },
          }}
        >
          <SendRoundedIcon fontSize="small" />
        </IconButton>
      </Box>
    </Paper>
  );
};
