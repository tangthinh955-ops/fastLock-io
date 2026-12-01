import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    Avatar,
    Box,
    Button,
    Chip,
    IconButton,
    Paper,
    Stack,
    TextField,
    Typography,
} from '@mui/material';
import PersonOutlined from '@mui/icons-material/PersonOutlined';
import ChatBubbleOutlined from '@mui/icons-material/ChatBubbleOutlined';
import SendRounded from '@mui/icons-material/SendRounded';
import KeyboardArrowDownRounded from '@mui/icons-material/KeyboardArrowDownRounded';
import { liveStudioTokens } from '../../theme';
import { formatTimeHHMM } from '../../utils/liveFormatters';

export interface CommentItem {
    id: string;
    buyerName: string;
    content: string;
    senderRole?: string;
    isOrder?: boolean;
    sku?: string;
    orderSuccess?: boolean;
    outOfStock?: boolean;
    createdAt: Date | string;
}

type ChatFilter = 'all' | 'orders' | 'out_of_stock';

interface LiveChatSidebarProps {
    comments: CommentItem[];
    connected?: boolean;
    embedded?: boolean;
    isVisible?: boolean;
    onSendComment?: (text: string) => void;
}

const isFailedOrderComment = (comment: CommentItem) =>
    Boolean(comment.isOrder && (comment.orderSuccess === false || comment.outOfStock));

const isOrderSuccessComment = (comment: CommentItem) =>
    Boolean(comment.isOrder && !isFailedOrderComment(comment));

export const LiveChatSidebar: React.FC<LiveChatSidebarProps> = ({
    comments,
    connected = false,
    embedded = false,
    isVisible = true,
    onSendComment,
}) => {
    const [filter, setFilter] = useState<ChatFilter>('all');
    const [replyText, setReplyText] = useState('');
    const [unreadCount, setUnreadCount] = useState(0);

    const scrollContainerRef = useRef<HTMLDivElement | null>(null);
    const isNearBottomRef = useRef(true);
    const lastSeenIdRef = useRef<string | null>(null);
    const prevFilterRef = useRef<ChatFilter>('all');

    const filteredComments = useMemo(() => {
        if (filter === 'orders') {
            return comments.filter(isOrderSuccessComment);
        }
        if (filter === 'out_of_stock') {
            return comments.filter(isFailedOrderComment);
        }
        return comments;
    }, [comments, filter]);

    const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
        const el = scrollContainerRef.current;
        if (!el) return;
        el.scrollTo({ top: el.scrollHeight, behavior });
        isNearBottomRef.current = true;
        setUnreadCount(0);
    };

    const handleScroll = () => {
        const el = scrollContainerRef.current;
        if (!el || el.clientHeight === 0) return;
        const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
        const nearBottom = distanceFromBottom <= 48;
        isNearBottomRef.current = nearBottom;
        if (nearBottom) {
            setUnreadCount(0);
        }
    };

    useEffect(() => {
        if (isVisible && isNearBottomRef.current) {
            const el = scrollContainerRef.current;
            if (el) {
                el.scrollTo({ top: el.scrollHeight, behavior: 'auto' });
            }
        }
    }, [isVisible]);

    useEffect(() => {
        const lastCommentId = filteredComments[filteredComments.length - 1]?.id ?? null;

        if (prevFilterRef.current !== filter) {
            prevFilterRef.current = filter;
            lastSeenIdRef.current = lastCommentId;
            setUnreadCount(0);
            const el = scrollContainerRef.current;
            if (el) {
                el.scrollTo({ top: el.scrollHeight, behavior: 'auto' });
            }
            isNearBottomRef.current = true;
            return;
        }

        if (!lastCommentId) {
            lastSeenIdRef.current = null;
            setUnreadCount(0);
            return;
        }

        if (lastCommentId === lastSeenIdRef.current) {
            return;
        }

        let added = 1;
        if (lastSeenIdRef.current === null) {
            added = filteredComments.length;
        } else {
            let previousIndex = -1;
            for (let i = filteredComments.length - 1; i >= 0; i -= 1) {
                if (filteredComments[i]?.id === lastSeenIdRef.current) {
                    previousIndex = i;
                    break;
                }
            }
            added = previousIndex >= 0 ? filteredComments.length - 1 - previousIndex : 1;
        }

        lastSeenIdRef.current = lastCommentId;

        if (isNearBottomRef.current) {
            const el = scrollContainerRef.current;
            if (el && el.clientHeight > 0) {
                el.scrollTo({ top: el.scrollHeight, behavior: 'auto' });
            }
        } else if (added > 0) {
            setUnreadCount((prev) => prev + added);
        }
    }, [filteredComments, filter]);

    const handleSubmitReply = (event: React.FormEvent) => {
        event.preventDefault();
        const trimmed = replyText.trim();
        if (!trimmed || !connected || !onSendComment) return;
        onSendComment(trimmed);
        setReplyText('');
        scrollToBottom('smooth');
    };

    return (
        <Paper
            sx={{
                height: embedded ? '100%' : { xs: 420, lg: '100%' },
                maxHeight: embedded ? 'none' : { xs: 460, lg: 640 },
                minHeight: embedded ? 0 : { lg: 460 },
                flex: embedded ? 1 : undefined,
                display: 'flex',
                flexDirection: 'column',
                bgcolor: embedded ? 'transparent' : liveStudioTokens.surfaceBg,
                border: embedded ? 'none' : `1px solid ${liveStudioTokens.border}`,
                borderRadius: embedded ? 0 : 3,
                overflow: 'hidden',
                color: liveStudioTokens.textPrimary,
            }}
        >
            {/* Header (standalone) + Filter Chips */}
            <Stack
                spacing={1}
                sx={{
                    px: 1.75,
                    py: embedded ? 1.15 : 1.5,
                    borderBottom: `1px solid ${liveStudioTokens.border}`,
                }}
            >
                {!embedded && (
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <ChatBubbleOutlined
                            fontSize="small"
                            sx={{ color: liveStudioTokens.spotlightAccent }}
                        />
                        <Typography
                            variant="subtitle1"
                            sx={{ fontWeight: 700, color: liveStudioTokens.textPrimary }}
                        >
                            Bình luận trực tiếp ({comments.length})
                        </Typography>
                    </Stack>
                )}

                <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                    <Chip
                        label="Tất cả"
                        size="small"
                        clickable
                        onClick={() => setFilter('all')}
                        sx={{
                            height: 28,
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            bgcolor:
                                filter === 'all'
                                    ? liveStudioTokens.primarySoft
                                    : liveStudioTokens.surfaceElevated,
                            color:
                                filter === 'all'
                                    ? liveStudioTokens.primaryText
                                    : liveStudioTokens.textSecondary,
                            border: `1px solid ${
                                filter === 'all'
                                    ? liveStudioTokens.primaryBorder
                                    : liveStudioTokens.border
                            }`,
                            '&:hover': {
                                bgcolor:
                                    filter === 'all'
                                        ? 'rgba(59, 130, 246, 0.25)'
                                        : liveStudioTokens.surfaceHover,
                            },
                        }}
                    />
                    <Chip
                        label="Chốt đơn"
                        size="small"
                        clickable
                        onClick={() => setFilter('orders')}
                        sx={{
                            height: 28,
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            bgcolor:
                                filter === 'orders'
                                    ? liveStudioTokens.orderEmeraldSoft
                                    : liveStudioTokens.surfaceElevated,
                            color:
                                filter === 'orders'
                                    ? liveStudioTokens.orderEmeraldText
                                    : liveStudioTokens.textSecondary,
                            border: `1px solid ${
                                filter === 'orders'
                                    ? liveStudioTokens.orderEmeraldBorder
                                    : liveStudioTokens.border
                            }`,
                            '&:hover': {
                                bgcolor:
                                    filter === 'orders'
                                        ? 'rgba(16, 185, 129, 0.24)'
                                        : liveStudioTokens.surfaceHover,
                            },
                        }}
                    />
                    <Chip
                        label="Hết hàng"
                        size="small"
                        clickable
                        onClick={() => setFilter('out_of_stock')}
                        sx={{
                            height: 28,
                            fontSize: '0.75rem',
                            fontWeight: 700,
                            bgcolor:
                                filter === 'out_of_stock'
                                    ? liveStudioTokens.liveCrimsonSoft
                                    : liveStudioTokens.surfaceElevated,
                            color:
                                filter === 'out_of_stock'
                                    ? '#FDA4AF'
                                    : liveStudioTokens.textSecondary,
                            border: `1px solid ${
                                filter === 'out_of_stock'
                                    ? liveStudioTokens.liveCrimsonBorder
                                    : liveStudioTokens.border
                            }`,
                            '&:hover': {
                                bgcolor:
                                    filter === 'out_of_stock'
                                        ? 'rgba(225, 29, 72, 0.24)'
                                        : liveStudioTokens.surfaceHover,
                            },
                        }}
                    />
                </Stack>
            </Stack>

            {/* Scrollable Comment Stream */}
            <Box
                sx={{
                    position: 'relative',
                    flexGrow: 1,
                    minHeight: 0,
                    display: 'flex',
                    flexDirection: 'column',
                }}
            >
                <Box
                    ref={scrollContainerRef}
                    onScroll={handleScroll}
                    sx={{
                        flexGrow: 1,
                        overflowY: 'auto',
                        p: 1.5,
                        scrollbarWidth: 'thin',
                        scrollbarColor: `${liveStudioTokens.borderStrong} transparent`,
                    }}
                >
                    {filteredComments.length === 0 ? (
                        <Stack
                            spacing={1}
                            sx={{
                                color: liveStudioTokens.textSecondary,
                                py: 6,
                                textAlign: 'center',
                                alignItems: 'center',
                            }}
                        >
                            <ChatBubbleOutlined
                                sx={{ fontSize: 32, color: liveStudioTokens.textMuted }}
                            />
                            <Typography variant="body2" sx={{ color: liveStudioTokens.textSecondary }}>
                                {comments.length === 0
                                    ? 'Chưa có bình luận nào...'
                                    : 'Không có bình luận nào thuộc bộ lọc này.'}
                            </Typography>
                        </Stack>
                    ) : (
                        <Stack spacing={1.1}>
                            {filteredComments.map((c) => {
                                const isFailedOrder = isFailedOrderComment(c);
                                const isOrderSuccess = isOrderSuccessComment(c);
                                const isSeller = c.senderRole === 'SELLER';
                                const timeLabel = formatTimeHHMM(c.createdAt);

                                return (
                                    <Box
                                        key={c.id}
                                        sx={{
                                            p: 1.35,
                                            borderRadius: 2.25,
                                            bgcolor: isOrderSuccess
                                                ? liveStudioTokens.orderEmeraldSoft
                                                : isFailedOrder
                                                    ? liveStudioTokens.liveCrimsonSoft
                                                    : isSeller
                                                        ? liveStudioTokens.spotlightSoft
                                                        : liveStudioTokens.surfaceElevated,
                                            border: `1px solid ${
                                                isOrderSuccess
                                                    ? liveStudioTokens.orderEmeraldBorder
                                                    : isFailedOrder
                                                        ? liveStudioTokens.liveCrimsonBorder
                                                        : isSeller
                                                            ? liveStudioTokens.spotlightBorder
                                                            : liveStudioTokens.border
                                            }`,
                                        }}
                                    >
                                        <Stack
                                            direction="row"
                                            spacing={1.15}
                                            sx={{ alignItems: 'flex-start' }}
                                        >
                                            <Avatar
                                                sx={{
                                                    width: 30,
                                                    height: 30,
                                                    bgcolor: isOrderSuccess
                                                        ? liveStudioTokens.orderEmerald
                                                        : isFailedOrder
                                                            ? liveStudioTokens.liveCrimson
                                                            : isSeller
                                                                ? liveStudioTokens.spotlightCta
                                                                : liveStudioTokens.surfaceHover,
                                                    color: '#FFFFFF',
                                                    border: `1px solid ${liveStudioTokens.borderStrong}`,
                                                    flexShrink: 0,
                                                }}
                                            >
                                                <PersonOutlined sx={{ fontSize: 17 }} />
                                            </Avatar>

                                            <Box sx={{ minWidth: 0, flex: 1 }}>
                                                <Stack
                                                    direction="row"
                                                    spacing={1}
                                                    sx={{
                                                        alignItems: 'center',
                                                        justifyContent: 'space-between',
                                                    }}
                                                >
                                                    <Stack
                                                        direction="row"
                                                        spacing={0.65}
                                                        useFlexGap
                                                        sx={{
                                                            alignItems: 'center',
                                                            flexWrap: 'wrap',
                                                            minWidth: 0,
                                                        }}
                                                    >
                                                        <Typography
                                                            variant="subtitle2"
                                                            sx={{
                                                                fontWeight: 700,
                                                                fontSize: '0.82rem',
                                                                color: liveStudioTokens.textPrimary,
                                                            }}
                                                        >
                                                            {c.buyerName}
                                                        </Typography>

                                                        {isSeller && (
                                                            <Chip
                                                                label="Chủ Shop"
                                                                size="small"
                                                                sx={{
                                                                    height: 20,
                                                                    fontSize: '0.68rem',
                                                                    fontWeight: 800,
                                                                    bgcolor:
                                                                        liveStudioTokens.spotlightCta,
                                                                    color: '#FFFFFF',
                                                                }}
                                                            />
                                                        )}

                                                        {isOrderSuccess && c.sku && (
                                                            <Chip
                                                                label={`SKU: ${c.sku}`}
                                                                size="small"
                                                                sx={{
                                                                    height: 20,
                                                                    fontSize: '0.7rem',
                                                                    fontWeight: 700,
                                                                    bgcolor:
                                                                        'rgba(16, 185, 129, 0.22)',
                                                                    color: liveStudioTokens.orderEmeraldText,
                                                                    border: `1px solid ${liveStudioTokens.orderEmeraldBorder}`,
                                                                }}
                                                            />
                                                        )}

                                                        {isFailedOrder && c.sku && (
                                                            <Chip
                                                                label={`Hết hàng: ${c.sku}`}
                                                                size="small"
                                                                sx={{
                                                                    height: 20,
                                                                    fontSize: '0.7rem',
                                                                    fontWeight: 700,
                                                                    bgcolor:
                                                                        'rgba(225, 29, 72, 0.22)',
                                                                    color: '#FDA4AF',
                                                                    border: `1px solid ${liveStudioTokens.liveCrimsonBorder}`,
                                                                }}
                                                            />
                                                        )}
                                                    </Stack>

                                                    {timeLabel && (
                                                        <Typography
                                                            variant="caption"
                                                            sx={{
                                                                color: liveStudioTokens.textSecondary,
                                                                fontSize: '0.71rem',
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
                                                        color: isOrderSuccess
                                                            ? liveStudioTokens.orderEmeraldText
                                                            : isFailedOrder
                                                                ? '#FECDD3'
                                                                : liveStudioTokens.textPrimary,
                                                        fontSize: '0.84rem',
                                                        mt: 0.3,
                                                        lineHeight: 1.45,
                                                        overflowWrap: 'anywhere',
                                                    }}
                                                >
                                                    {c.content}
                                                </Typography>
                                            </Box>
                                        </Stack>
                                    </Box>
                                );
                            })}
                        </Stack>
                    )}
                </Box>

                {unreadCount > 0 && (
                    <Box
                        sx={{
                            position: 'absolute',
                            bottom: 10,
                            left: '50%',
                            transform: 'translateX(-50%)',
                            zIndex: 5,
                        }}
                    >
                        <Button
                            size="small"
                            variant="contained"
                            endIcon={<KeyboardArrowDownRounded />}
                            onClick={() => scrollToBottom('smooth')}
                            sx={{
                                borderRadius: 999,
                                px: 1.75,
                                minHeight: 34,
                                fontWeight: 700,
                                bgcolor: liveStudioTokens.spotlightCta,
                                color: '#FFFFFF',
                                boxShadow: '0 6px 18px rgba(0, 0, 0, 0.4)',
                                whiteSpace: 'nowrap',
                                '&:hover': {
                                    bgcolor: liveStudioTokens.spotlightCtaHover,
                                },
                            }}
                        >
                            Có {unreadCount} tin mới
                        </Button>
                    </Box>
                )}
            </Box>

            {/* Seller Reply Input Bar */}
            {onSendComment && (
                <Box
                    component="form"
                    onSubmit={handleSubmitReply}
                    sx={{
                        p: 1.25,
                        borderTop: `1px solid ${liveStudioTokens.border}`,
                        bgcolor: liveStudioTokens.stageBg,
                    }}
                >
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                        <TextField
                            fullWidth
                            size="small"
                            disabled={!connected}
                            placeholder={
                                connected
                                    ? 'Trả lời khách trong phiên Live...'
                                    : 'Bắt đầu Live để gửi bình luận...'
                            }
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            slotProps={{
                                htmlInput: {
                                    'aria-label': 'Trả lời khách trong phiên Live',
                                },
                            }}
                            sx={{
                                '& .MuiOutlinedInput-root': {
                                    bgcolor: liveStudioTokens.inputBg,
                                    color: liveStudioTokens.textPrimary,
                                    fontSize: '0.85rem',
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
                                    '&.Mui-disabled': {
                                        bgcolor: liveStudioTokens.inputBg,
                                        opacity: 0.72,
                                        '& input': {
                                            WebkitTextFillColor: liveStudioTokens.textMuted,
                                        },
                                    },
                                    '& input::placeholder': {
                                        color: liveStudioTokens.textMuted,
                                        opacity: 1,
                                    },
                                },
                            }}
                        />
                        <IconButton
                            type="submit"
                            disabled={!connected || !replyText.trim()}
                            aria-label="Gửi bình luận"
                            sx={{
                                width: 40,
                                height: 40,
                                borderRadius: 2,
                                bgcolor: liveStudioTokens.spotlightCta,
                                color: '#FFFFFF',
                                flexShrink: 0,
                                '&:hover': {
                                    bgcolor: liveStudioTokens.spotlightCtaHover,
                                },
                                '&.Mui-disabled': {
                                    bgcolor: liveStudioTokens.surfaceElevated,
                                    color: liveStudioTokens.textMuted,
                                },
                            }}
                        >
                            <SendRounded fontSize="small" />
                        </IconButton>
                    </Stack>
                </Box>
            )}
        </Paper>
    );
};
