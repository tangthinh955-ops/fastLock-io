import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    Paper,
    Typography,
    Stack,
    Avatar,
    Box,
    Chip,
    Button,
    TextField,
    IconButton,
} from '@mui/material';
import PersonOutlined from '@mui/icons-material/PersonOutlined';
import ChatBubbleOutlined from '@mui/icons-material/ChatBubbleOutlined';
import SendRounded from '@mui/icons-material/SendRounded';
import KeyboardArrowDownRounded from '@mui/icons-material/KeyboardArrowDownRounded';
import { surfaceTokens } from '../../theme';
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
    onSendComment?: (text: string) => void;
}

const isFailedOrderComment = (comment: CommentItem) =>
    Boolean(comment.isOrder && (comment.orderSuccess === false || comment.outOfStock));

const isOrderSuccessComment = (comment: CommentItem) =>
    Boolean(comment.isOrder && !isFailedOrderComment(comment));

export const LiveChatSidebar: React.FC<LiveChatSidebarProps> = ({
    comments,
    connected = false,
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
        if (!el) return;
        const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
        const nearBottom = distanceFromBottom <= 48;
        isNearBottomRef.current = nearBottom;
        if (nearBottom) {
            setUnreadCount(0);
        }
    };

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
            if (el) {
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
            variant="outlined"
            sx={{
                height: { xs: 420, lg: '100%' },
                maxHeight: { xs: 460, lg: 640 },
                minHeight: { lg: 460 },
                display: 'flex',
                flexDirection: 'column',
                bgcolor: 'background.paper',
                borderRadius: 3,
                overflow: 'hidden',
            }}
        >
            <Stack
                spacing={1}
                sx={{
                    px: 2,
                    py: 1.5,
                    borderBottom: 1,
                    borderColor: 'divider',
                }}
            >
                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <ChatBubbleOutlined fontSize="small" color="primary" />
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
                        Bình luận trực tiếp ({comments.length})
                    </Typography>
                </Stack>

                <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap' }}>
                    <Chip
                        label="Tất cả"
                        size="small"
                        clickable
                        color={filter === 'all' ? 'primary' : 'default'}
                        variant={filter === 'all' ? 'filled' : 'outlined'}
                        onClick={() => setFilter('all')}
                    />
                    <Chip
                        label="Chốt đơn"
                        size="small"
                        clickable
                        color={filter === 'orders' ? 'success' : 'default'}
                        variant={filter === 'orders' ? 'filled' : 'outlined'}
                        onClick={() => setFilter('orders')}
                    />
                    <Chip
                        label="Hết hàng"
                        size="small"
                        clickable
                        color={filter === 'out_of_stock' ? 'error' : 'default'}
                        variant={filter === 'out_of_stock' ? 'filled' : 'outlined'}
                        onClick={() => setFilter('out_of_stock')}
                    />
                </Stack>
            </Stack>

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
                    sx={{ flexGrow: 1, overflowY: 'auto', p: 1.5 }}
                >
                    {filteredComments.length === 0 ? (
                        <Stack spacing={1} sx={{ color: 'text.secondary', py: 6, textAlign: 'center', alignItems: 'center' }}>
                            <ChatBubbleOutlined sx={{ fontSize: 32, color: 'text.disabled' }} />
                            <Typography variant="body2">
                                {comments.length === 0
                                    ? 'Chưa có bình luận nào...'
                                    : 'Không có bình luận nào thuộc bộ lọc này.'}
                            </Typography>
                        </Stack>
                    ) : (
                        <Stack spacing={1.25}>
                            {filteredComments.map((c) => {
                                const isFailedOrder = isFailedOrderComment(c);
                                const isOrderSuccess = isOrderSuccessComment(c);
                                const isSeller = c.senderRole === 'SELLER';
                                const timeLabel = formatTimeHHMM(c.createdAt);

                                return (
                                    <Box
                                        key={c.id}
                                        sx={{
                                            p: 1.5,
                                            borderRadius: 2,
                                            bgcolor: isOrderSuccess
                                                ? surfaceTokens.successSoft
                                                : isFailedOrder
                                                    ? surfaceTokens.liveRedSoft
                                                    : isSeller
                                                        ? surfaceTokens.systemSoft
                                                        : 'background.default',
                                            border: '1px solid',
                                            borderColor: isOrderSuccess
                                                ? surfaceTokens.successBorder
                                                : isFailedOrder
                                                    ? surfaceTokens.liveRedBorder
                                                    : isSeller
                                                        ? surfaceTokens.warningSoft
                                                        : 'divider',
                                        }}
                                    >
                                        <Stack direction="row" spacing={1.25} sx={{ alignItems: 'flex-start' }}>
                                            <Avatar
                                                sx={{
                                                    width: 32,
                                                    height: 32,
                                                    bgcolor: isOrderSuccess
                                                        ? 'success.main'
                                                        : isFailedOrder
                                                            ? 'error.main'
                                                            : isSeller
                                                                ? 'warning.main'
                                                                : 'primary.main',
                                                    flexShrink: 0,
                                                }}
                                            >
                                                <PersonOutlined fontSize="small" />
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
                                                        spacing={0.75}
                                                        useFlexGap
                                                        sx={{ alignItems: 'center', flexWrap: 'wrap', minWidth: 0 }}
                                                    >
                                                        <Typography
                                                            variant="subtitle2"
                                                            sx={{ fontWeight: 700, color: 'text.primary' }}
                                                        >
                                                            {c.buyerName}
                                                        </Typography>
                                                        {isSeller && (
                                                            <Chip
                                                                label="Chủ Shop"
                                                                color="warning"
                                                                size="small"
                                                                sx={{ height: 22, fontSize: '0.72rem', fontWeight: 700 }}
                                                            />
                                                        )}
                                                        {isOrderSuccess && c.sku && (
                                                            <Chip
                                                                label={`SKU: ${c.sku}`}
                                                                color="success"
                                                                size="small"
                                                                sx={{ height: 22, fontSize: '0.75rem', fontWeight: 700 }}
                                                            />
                                                        )}
                                                        {isFailedOrder && c.sku && (
                                                            <Chip
                                                                label={`Hết hàng: ${c.sku}`}
                                                                color="error"
                                                                variant="outlined"
                                                                size="small"
                                                                sx={{ height: 22, fontSize: '0.75rem', fontWeight: 700 }}
                                                            />
                                                        )}
                                                    </Stack>

                                                    {timeLabel && (
                                                        <Typography
                                                            variant="caption"
                                                            color="text.secondary"
                                                            sx={{
                                                                fontSize: '0.72rem',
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
                                                            ? surfaceTokens.successText
                                                            : isFailedOrder
                                                                ? surfaceTokens.liveRedText
                                                                : isSeller
                                                                    ? 'text.primary'
                                                                    : 'text.secondary',
                                                        mt: 0.25,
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
                            color="primary"
                            endIcon={<KeyboardArrowDownRounded />}
                            onClick={() => scrollToBottom('smooth')}
                            sx={{
                                borderRadius: 999,
                                px: 1.75,
                                minHeight: 34,
                                fontWeight: 700,
                                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.22)',
                                whiteSpace: 'nowrap',
                            }}
                        >
                            Có {unreadCount} tin mới
                        </Button>
                    </Box>
                )}
            </Box>

            {onSendComment && (
                <Box
                    component="form"
                    onSubmit={handleSubmitReply}
                    sx={{
                        p: 1.25,
                        borderTop: 1,
                        borderColor: 'divider',
                        bgcolor: 'background.paper',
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
                        />
                        <IconButton
                            type="submit"
                            disabled={!connected || !replyText.trim()}
                            aria-label="Gửi bình luận"
                            sx={{
                                width: 40,
                                height: 40,
                                borderRadius: 2,
                                bgcolor: 'primary.main',
                                color: '#FFFFFF',
                                flexShrink: 0,
                                '&:hover': { bgcolor: 'primary.dark' },
                                '&.Mui-disabled': {
                                    bgcolor: 'action.disabledBackground',
                                    color: 'action.disabled',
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
