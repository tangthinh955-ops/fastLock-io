import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    Alert,
    Box,
    Button,
    Chip,
    Container,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Grid,
    Paper,
    Stack,
    Tab,
    Tabs,
    Typography,
} from '@mui/material';
import ChatBubbleOutlined from '@mui/icons-material/ChatBubbleOutlined';
import ShoppingCartOutlined from '@mui/icons-material/ShoppingCartOutlined';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '../../context/AuthContext';
import apiClient from '../../api/client';
import { SOCKET_URL } from '../../config/env';
import { liveStudioTokens } from '../../theme';
import { useLiveKitPublisher } from '../../hooks/useLiveKitPublisher';
import { StreamControlHeader } from '../../components/stream/StreamControlHeader';
import { LiveSetupModal, type LiveSetupData } from '../../components/stream/LiveSetupModal';
import { LiveInventoryList, type LiveProductStock } from '../../components/stream/LiveInventoryList';
import { WebCamPlayer } from '../../components/stream/WebCamPlayer';
import { RecentOrdersList, type OrderNotification } from '../../components/stream/RecentOrdersList';
import { LiveChatSidebar, type CommentItem } from '../../components/stream/LiveChatSidebar';
import { dispatchSellerLiveStatus, playOrderChime } from '../../utils/liveFormatters';

export const LiveStudio: React.FC = () => {
    const { user, token } = useAuth();
    const [isStreaming, setIsStreaming] = useState(false);
    const [streamTitle, setStreamTitle] = useState('Phiên Livestream chốt đơn hôm nay');
    const [currentStreamId, setCurrentStreamId] = useState<string | null>(null);
    const [streamStartedAt, setStreamStartedAt] = useState<string | null>(null);
    const [streamError, setStreamError] = useState<string>('');
    const [setupModalOpen, setSetupModalOpen] = useState(false);
    const [starting, setStarting] = useState(false);
    const [endConfirmOpen, setEndConfirmOpen] = useState(false);
    const [ending, setEnding] = useState(false);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [socketConnected, setSocketConnected] = useState(false);
    const [stockRefreshTick, setStockRefreshTick] = useState(0);

    const [pinnedProduct, setPinnedProduct] = useState<LiveProductStock | null>(null);
    const [pinBusy, setPinBusy] = useState(false);
    const [pinError, setPinError] = useState<string>('');

    const [activeRightTab, setActiveRightTab] = useState<0 | 1>(0);
    const [unreadOrdersCount, setUnreadOrdersCount] = useState(0);

    const startingRef = useRef(false);
    const studioMountedRef = useRef(true);
    const activeStreamIdRef = useRef<string | null>(null);
    const soundEnabledRef = useRef(true);
    const activeRightTabRef = useRef<0 | 1>(0);
    const pinBusyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const pinErrorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const {
        videoRef,
        camEnabled,
        micEnabled,
        videoError,
        switchingCamera,
        toggleCamera,
        toggleMic,
        switchCamera,
        startPublishing,
        stopPublishing,
    } = useLiveKitPublisher();

    const [comments, setComments] = useState<CommentItem[]>([]);
    const [recentOrders, setRecentOrders] = useState<OrderNotification[]>([]);
    const [latestOrder, setLatestOrder] = useState<OrderNotification | null>(null);
    const [viewerCount, setViewerCount] = useState<number>(0);
    const socketRef = useRef<Socket | null>(null);
    const latestOrderTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const clearPinBusy = useCallback(() => {
        if (pinBusyTimerRef.current) {
            clearTimeout(pinBusyTimerRef.current);
            pinBusyTimerRef.current = null;
        }
        setPinBusy(false);
    }, []);

    const showPinError = useCallback((message: string) => {
        setPinError(message);
        if (pinErrorTimerRef.current) {
            clearTimeout(pinErrorTimerRef.current);
        }
        pinErrorTimerRef.current = setTimeout(() => {
            pinErrorTimerRef.current = null;
            setPinError('');
        }, 5000);
    }, []);

    const handleToggleSound = useCallback(() => {
        setSoundEnabled((prev) => {
            const next = !prev;
            soundEnabledRef.current = next;
            return next;
        });
    }, []);

    const handleChangeRightTab = useCallback((_: React.SyntheticEvent, nextTab: 0 | 1) => {
        setActiveRightTab(nextTab);
        activeRightTabRef.current = nextTab;
        if (nextTab === 1) {
            setUnreadOrdersCount(0);
        }
    }, []);

    const attachStreamSocket = useCallback(
        (streamId: string) => {
            if (socketRef.current) {
                socketRef.current.disconnect();
                socketRef.current = null;
            }
            setSocketConnected(false);

            const socket = io(SOCKET_URL, {
                auth: { token },
            });
            socketRef.current = socket;

            socket.on('connect', () => {
                setSocketConnected(true);
                socket.emit('join_room', { livestreamId: streamId });
            });

            socket.on('disconnect', () => {
                setSocketConnected(false);
                clearPinBusy();
            });

            socket.on(
                'room_joined',
                (data: {
                    livestreamId?: string;
                    viewerCount?: number;
                    pinnedProduct?: LiveProductStock | null;
                }) => {
                    if (data.livestreamId !== streamId) return;
                    if (typeof data.viewerCount === 'number') {
                        setViewerCount(data.viewerCount);
                    }
                    setPinnedProduct(data.pinnedProduct ?? null);
                },
            );

            socket.on(
                'viewer_count',
                (data: { livestreamId?: string; viewerCount?: number }) => {
                    if (
                        data.livestreamId === streamId &&
                        typeof data.viewerCount === 'number'
                    ) {
                        setViewerCount(data.viewerCount);
                    }
                },
            );

            socket.on(
                'pinned_product_changed',
                (data: { livestreamId?: string; product?: LiveProductStock | null }) => {
                    if (data.livestreamId === streamId) {
                        setPinnedProduct(data.product ?? null);
                        clearPinBusy();
                        setPinError('');
                    }
                },
            );

            socket.on('pin_product_error', (data?: { message?: string }) => {
                clearPinBusy();
                showPinError(
                    data?.message || 'Không thể cập nhật ghim sản phẩm. Vui lòng thử lại.',
                );
            });

            socket.on('comment_received', (comment: CommentItem) => {
                setComments((prev) => [...prev, comment].slice(-150));
            });

            socket.on('new_order', (orderData: OrderNotification) => {
                setLatestOrder(orderData);
                setRecentOrders((prev) => [orderData, ...prev].slice(0, 100));
                setStockRefreshTick((prev) => prev + 1);
                if (activeRightTabRef.current !== 1) {
                    setUnreadOrdersCount((prev) => prev + 1);
                }
                if (soundEnabledRef.current) {
                    playOrderChime();
                }
                if (latestOrderTimerRef.current) {
                    clearTimeout(latestOrderTimerRef.current);
                }
                latestOrderTimerRef.current = setTimeout(() => {
                    latestOrderTimerRef.current = null;
                    setLatestOrder(null);
                }, 6000);
            });

            socket.on(
                'stock_updated',
                (payload: { livestreamId?: string; reason?: string }) => {
                    if (payload?.livestreamId === streamId) {
                        setStockRefreshTick((prev) => prev + 1);
                    }
                },
            );
        },
        [token, clearPinBusy, showPinError],
    );

    useEffect(() => {
        studioMountedRef.current = true;
        return () => {
            studioMountedRef.current = false;
            const hadActiveStream = Boolean(activeStreamIdRef.current);
            activeStreamIdRef.current = null;
            if (!hadActiveStream) {
                dispatchSellerLiveStatus(false);
            }
            if (latestOrderTimerRef.current) {
                clearTimeout(latestOrderTimerRef.current);
                latestOrderTimerRef.current = null;
            }
            if (pinBusyTimerRef.current) {
                clearTimeout(pinBusyTimerRef.current);
                pinBusyTimerRef.current = null;
            }
            if (pinErrorTimerRef.current) {
                clearTimeout(pinErrorTimerRef.current);
                pinErrorTimerRef.current = null;
            }
            if (socketRef.current) {
                socketRef.current.disconnect();
                socketRef.current = null;
            }
        };
    }, []);

    useEffect(() => {
        if (!isStreaming) return;
        const handleBeforeUnload = (event: BeforeUnloadEvent) => {
            event.preventDefault();
            event.returnValue = '';
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
    }, [isStreaming]);

    useEffect(() => {
        if (!user?.id || !token || activeStreamIdRef.current || startingRef.current) {
            return;
        }

        let cancelled = false;

        const restoreActiveStream = async () => {
            try {
                const res = await apiClient.get<{
                    id?: string;
                    title?: string;
                    status?: string;
                    startedAt?: string | null;
                } | null>(`/livestreams/active/seller/${user.id}`);

                if (
                    cancelled ||
                    !studioMountedRef.current ||
                    activeStreamIdRef.current ||
                    startingRef.current
                ) {
                    return;
                }

                if (res.data && res.data.id && res.data.status === 'LIVE') {
                    activeStreamIdRef.current = res.data.id;
                    sessionStorage.setItem('active_seller_stream_id', res.data.id);
                    setCurrentStreamId(res.data.id);
                    setStreamStartedAt(res.data.startedAt || new Date().toISOString());
                    if (res.data.title) {
                        setStreamTitle(res.data.title);
                    }
                    setIsStreaming(true);
                    dispatchSellerLiveStatus(true);
                    attachStreamSocket(res.data.id);
                    void startPublishing(res.data.id);
                } else {
                    sessionStorage.removeItem('active_seller_stream_id');
                    dispatchSellerLiveStatus(false);
                }
            } catch {
                // Bỏ qua lỗi khôi phục phiên live để không cản trở thao tác tạo phiên mới
            }
        };

        void restoreActiveStream();

        return () => {
            cancelled = true;
        };
    }, [user?.id, token, attachStreamSocket, startPublishing]);

    const handleStartLive = async (setupData?: LiveSetupData) => {
        if (!user || isStreaming || startingRef.current) return;
        startingRef.current = true;
        setStarting(true);
        setStreamError('');
        try {
            const title = setupData?.title || streamTitle;
            if (setupData?.title) {
                setStreamTitle(setupData.title);
            }
            const res = await apiClient.post<{
                id: string;
                title?: string;
                startedAt?: string | null;
            }>('/livestreams', {
                title,
                description: setupData?.description || '',
                productIds: setupData?.productIds || [],
            });
            const streamData = res.data;

            if (!studioMountedRef.current) {
                sessionStorage.removeItem('active_seller_stream_id');
                dispatchSellerLiveStatus(false);
                void apiClient.patch(`/livestreams/${streamData.id}/end`).catch(() => {});
                return;
            }

            if (latestOrderTimerRef.current) {
                clearTimeout(latestOrderTimerRef.current);
                latestOrderTimerRef.current = null;
            }
            clearPinBusy();
            setPinError('');
            setPinnedProduct(null);
            setComments([]);
            setRecentOrders([]);
            setLatestOrder(null);
            setViewerCount(0);
            setUnreadOrdersCount(0);
            setStockRefreshTick(0);

            activeStreamIdRef.current = streamData.id;
            sessionStorage.setItem('active_seller_stream_id', streamData.id);
            setCurrentStreamId(streamData.id);
            setStreamTitle(streamData.title || title);
            setStreamStartedAt(streamData.startedAt || new Date().toISOString());
            setIsStreaming(true);
            setSetupModalOpen(false);
            dispatchSellerLiveStatus(true);

            attachStreamSocket(streamData.id);

            await startPublishing(streamData.id);
        } catch {
            if (studioMountedRef.current) {
                setStreamError(
                    'Không thể tạo phiên Live. Vui lòng kiểm tra lại kết nối máy chủ Backend!',
                );
            }
        } finally {
            startingRef.current = false;
            if (studioMountedRef.current) {
                setStarting(false);
            }
        }
    };

    const handleEndLive = async () => {
        if (ending) return;
        setEnding(true);
        const targetStreamId = activeStreamIdRef.current ?? currentStreamId;
        activeStreamIdRef.current = null;
        sessionStorage.removeItem('active_seller_stream_id');
        dispatchSellerLiveStatus(false);

        try {
            await stopPublishing();
            if (targetStreamId) {
                try {
                    await apiClient.patch(`/livestreams/${targetStreamId}/end`);
                } catch {}
            }
            if (socketRef.current) {
                socketRef.current.emit('leave_room', { livestreamId: targetStreamId });
                socketRef.current.disconnect();
                socketRef.current = null;
            }
            if (latestOrderTimerRef.current) {
                clearTimeout(latestOrderTimerRef.current);
                latestOrderTimerRef.current = null;
            }
            if (studioMountedRef.current) {
                clearPinBusy();
                setPinError('');
                setPinnedProduct(null);
                setIsStreaming(false);
                setCurrentStreamId(null);
                setStreamStartedAt(null);
                setLatestOrder(null);
                setViewerCount(0);
                setUnreadOrdersCount(0);
                setSocketConnected(false);
                setEndConfirmOpen(false);
            }
        } finally {
            if (studioMountedRef.current) {
                setEnding(false);
            }
        }
    };

    const handleSendSellerComment = useCallback((text: string) => {
        const trimmed = text.trim();
        const streamId = activeStreamIdRef.current;
        if (!trimmed || !streamId || !socketRef.current?.connected) return;
        socketRef.current.emit('send_comment', {
            livestreamId: streamId,
            commentText: trimmed,
        });
    }, []);

    const handleTogglePinProduct = useCallback(
        (product: LiveProductStock) => {
            const streamId = activeStreamIdRef.current;
            if (!streamId || !socketRef.current?.connected) {
                showPinError('Kết nối phòng Live chưa sẵn sàng để ghim sản phẩm.');
                return;
            }
            const nextProductId = pinnedProduct?.id === product.id ? null : product.id;
            setPinError('');
            setPinBusy(true);
            if (pinBusyTimerRef.current) {
                clearTimeout(pinBusyTimerRef.current);
            }
            pinBusyTimerRef.current = setTimeout(() => {
                pinBusyTimerRef.current = null;
                setPinBusy(false);
            }, 4000);

            socketRef.current.emit('pin_product', {
                livestreamId: streamId,
                productId: nextProductId,
            });
        },
        [pinnedProduct?.id, showPinError],
    );

    const handleUnpinProduct = useCallback(() => {
        if (!pinnedProduct) return;
        handleTogglePinProduct(pinnedProduct);
    }, [pinnedProduct, handleTogglePinProduct]);

    const sessionRevenue = recentOrders.reduce(
        (sum, ord) => sum + (typeof ord.totalAmount === 'number' ? ord.totalAmount : ord.price),
        0,
    );

    return (
        <Box
            sx={{
                bgcolor: liveStudioTokens.stageBg,
                minHeight: { xs: 'calc(100dvh - 56px)', md: 'calc(100dvh - 64px)' },
                color: liveStudioTokens.textPrimary,
                py: { xs: 1.5, md: 2 },
            }}
        >
            <Container maxWidth="xl" sx={{ px: { xs: 1.5, sm: 2.5 } }}>
                <StreamControlHeader
                    isStreaming={isStreaming}
                    streamTitle={streamTitle}
                    startedAt={streamStartedAt}
                    soundEnabled={soundEnabled}
                    viewerCount={viewerCount}
                    ordersCount={recentOrders.length}
                    sessionRevenue={sessionRevenue}
                    onTitleChange={setStreamTitle}
                    onToggleSound={handleToggleSound}
                    onStartLive={() => {
                        setStreamError('');
                        setSetupModalOpen(true);
                    }}
                    onEndLive={() => setEndConfirmOpen(true)}
                />

                <LiveSetupModal
                    open={setupModalOpen}
                    loading={starting}
                    initialTitle={streamTitle}
                    error={streamError}
                    onClose={() => {
                        setSetupModalOpen(false);
                        setStreamError('');
                    }}
                    onStartLive={handleStartLive}
                />

                <Dialog
                    open={endConfirmOpen}
                    onClose={ending ? undefined : () => setEndConfirmOpen(false)}
                    maxWidth="xs"
                    fullWidth
                    slotProps={{
                        paper: {
                            sx: {
                                bgcolor: liveStudioTokens.surfaceBg,
                                color: liveStudioTokens.textPrimary,
                                border: `1px solid ${liveStudioTokens.borderStrong}`,
                            },
                        },
                    }}
                >
                    <DialogTitle sx={{ fontWeight: 700, color: liveStudioTokens.textPrimary }}>
                        Xác nhận kết thúc Livestream?
                    </DialogTitle>
                    <DialogContent
                        dividers
                        sx={{ borderColor: liveStudioTokens.border }}
                    >
                        <Stack spacing={1.5}>
                            <Typography variant="body2" sx={{ color: liveStudioTokens.textSecondary }}>
                                Phiên phát sóng sẽ dừng ngay lập tức và khách hàng sẽ không thể tiếp tục chốt đơn trong phòng Live này.
                            </Typography>
                            <Paper
                                sx={{
                                    p: 1.5,
                                    borderRadius: 2,
                                    bgcolor: liveStudioTokens.surfaceElevated,
                                    border: `1px solid ${liveStudioTokens.border}`,
                                }}
                            >
                                <Stack spacing={0.75}>
                                    <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                                        <Typography variant="body2" sx={{ color: liveStudioTokens.textSecondary }}>
                                            Người đang xem
                                        </Typography>
                                        <Typography
                                            variant="body2"
                                            sx={{
                                                fontWeight: 700,
                                                color: liveStudioTokens.textPrimary,
                                                fontVariantNumeric: 'tabular-nums',
                                            }}
                                        >
                                            {viewerCount.toLocaleString('vi-VN')}
                                        </Typography>
                                    </Stack>
                                    <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                                        <Typography variant="body2" sx={{ color: liveStudioTokens.textSecondary }}>
                                            Đơn đã chốt
                                        </Typography>
                                        <Typography
                                            variant="body2"
                                            sx={{
                                                fontWeight: 700,
                                                color: liveStudioTokens.textPrimary,
                                                fontVariantNumeric: 'tabular-nums',
                                            }}
                                        >
                                            {recentOrders.length} đơn
                                        </Typography>
                                    </Stack>
                                    <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                                        <Typography variant="body2" sx={{ color: liveStudioTokens.textSecondary }}>
                                            Doanh thu tạm tính
                                        </Typography>
                                        <Typography
                                            variant="body2"
                                            sx={{
                                                fontWeight: 800,
                                                color: liveStudioTokens.orderEmeraldText,
                                                fontVariantNumeric: 'tabular-nums',
                                            }}
                                        >
                                            {sessionRevenue.toLocaleString('vi-VN')} ₫
                                        </Typography>
                                    </Stack>
                                </Stack>
                            </Paper>
                        </Stack>
                    </DialogContent>
                    <DialogActions sx={{ px: 3, py: 2 }}>
                        <Button
                            onClick={() => setEndConfirmOpen(false)}
                            disabled={ending}
                            sx={{
                                color: liveStudioTokens.textSecondary,
                                '&:hover': {
                                    bgcolor: liveStudioTokens.surfaceHover,
                                    color: liveStudioTokens.textPrimary,
                                },
                            }}
                        >
                            Tiếp tục Live
                        </Button>
                        <Button
                            variant="contained"
                            disabled={ending}
                            onClick={() => {
                                void handleEndLive();
                            }}
                            sx={{
                                bgcolor: liveStudioTokens.liveCrimson,
                                color: '#FFFFFF',
                                fontWeight: 700,
                                '&:hover': { bgcolor: '#BE123C' },
                            }}
                        >
                            {ending ? 'Đang kết thúc...' : 'Kết thúc Live'}
                        </Button>
                    </DialogActions>
                </Dialog>

                {!setupModalOpen && streamError && (
                    <Alert
                        severity="error"
                        onClose={() => setStreamError('')}
                        sx={{
                            mb: 2,
                            borderRadius: 2.5,
                            bgcolor: liveStudioTokens.liveCrimsonSoft,
                            border: `1px solid ${liveStudioTokens.liveCrimsonBorder}`,
                            color: '#FECDD3',
                            '& .MuiAlert-icon': { color: '#FB7185' },
                        }}
                    >
                        {streamError}
                    </Alert>
                )}

                {videoError && (
                    <Alert
                        severity="warning"
                        sx={{
                            mb: 2,
                            borderRadius: 2.5,
                            bgcolor: liveStudioTokens.spotlightSoft,
                            border: `1px solid ${liveStudioTokens.spotlightBorder}`,
                            color: liveStudioTokens.spotlightText,
                            '& .MuiAlert-icon': { color: liveStudioTokens.spotlightAccent },
                        }}
                    >
                        {videoError}
                    </Alert>
                )}

                {pinError && (
                    <Alert
                        severity="warning"
                        onClose={() => setPinError('')}
                        sx={{
                            mb: 2,
                            borderRadius: 2.5,
                            bgcolor: liveStudioTokens.spotlightSoft,
                            border: `1px solid ${liveStudioTokens.spotlightBorder}`,
                            color: liveStudioTokens.spotlightText,
                            '& .MuiAlert-icon': { color: liveStudioTokens.spotlightAccent },
                        }}
                    >
                        {pinError}
                    </Alert>
                )}

                {/* Asymmetric 2-Column Broadcast Cockpit */}
                <Grid container spacing={2.5} sx={{ alignItems: 'flex-start' }}>
                    {/* Left Broadcast Column (~62.5% on lg) */}
                    <Grid size={{ xs: 12, lg: 7.5 }}>
                        <WebCamPlayer
                            videoRef={videoRef}
                            camEnabled={camEnabled}
                            micEnabled={micEnabled}
                            isStreaming={isStreaming}
                            viewerCount={viewerCount}
                            startedAt={streamStartedAt}
                            latestOrder={latestOrder}
                            pinnedProduct={pinnedProduct}
                            switchingCamera={switchingCamera}
                            onToggleCam={() => {
                                void toggleCamera();
                            }}
                            onToggleMic={() => {
                                void toggleMic();
                            }}
                            onSwitchCamera={() => {
                                void switchCamera();
                            }}
                            onUnpinProduct={handleUnpinProduct}
                        />

                        {isStreaming && (
                            <Box sx={{ mt: 2 }}>
                                <LiveInventoryList
                                    livestreamId={currentStreamId}
                                    refreshTrigger={stockRefreshTick}
                                    pinnedProductId={pinnedProduct?.id ?? null}
                                    onTogglePin={handleTogglePinProduct}
                                    pinBusy={pinBusy}
                                />
                            </Box>
                        )}
                    </Grid>

                    {/* Right Operations Panel (~37.5% on lg) */}
                    <Grid size={{ xs: 12, lg: 4.5 }}>
                        <Paper
                            sx={{
                                bgcolor: liveStudioTokens.surfaceBg,
                                border: `1px solid ${liveStudioTokens.border}`,
                                borderRadius: 3,
                                height: { xs: 480, lg: 'calc(100dvh - 176px)' },
                                minHeight: { lg: 520 },
                                display: 'flex',
                                flexDirection: 'column',
                                overflow: 'hidden',
                                position: { lg: 'sticky' },
                                top: { lg: 80 },
                            }}
                        >
                            <Box
                                sx={{
                                    borderBottom: `1px solid ${liveStudioTokens.border}`,
                                    bgcolor: liveStudioTokens.surfaceBg,
                                    flexShrink: 0,
                                }}
                            >
                                <Tabs
                                    value={activeRightTab}
                                    onChange={handleChangeRightTab}
                                    variant="fullWidth"
                                    aria-label="Bảng điều hành bình luận và đơn hàng"
                                    sx={{
                                        minHeight: 48,
                                        '& .MuiTabs-indicator': {
                                            height: 2.5,
                                            bgcolor:
                                                activeRightTab === 0
                                                    ? liveStudioTokens.spotlightAccent
                                                    : liveStudioTokens.orderEmerald,
                                        },
                                        '& .MuiTab-root': {
                                            minHeight: 48,
                                            textTransform: 'none',
                                            fontWeight: 700,
                                            fontSize: '0.84rem',
                                            color: liveStudioTokens.textSecondary,
                                            px: 1.25,
                                            '&.Mui-selected': {
                                                color: liveStudioTokens.textPrimary,
                                            },
                                        },
                                    }}
                                >
                                    <Tab
                                        value={0}
                                        label={
                                            <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center' }}>
                                                <ChatBubbleOutlined
                                                    sx={{
                                                        fontSize: 17,
                                                        color:
                                                            activeRightTab === 0
                                                                ? liveStudioTokens.spotlightAccent
                                                                : liveStudioTokens.textSecondary,
                                                    }}
                                                />
                                                <span>Bình luận Live</span>
                                                <Chip
                                                    label={comments.length}
                                                    size="small"
                                                    sx={{
                                                        height: 20,
                                                        fontSize: '0.7rem',
                                                        fontWeight: 800,
                                                        fontVariantNumeric: 'tabular-nums',
                                                        bgcolor: liveStudioTokens.surfaceElevated,
                                                        color: liveStudioTokens.textSecondary,
                                                        border: `1px solid ${liveStudioTokens.border}`,
                                                    }}
                                                />
                                            </Stack>
                                        }
                                    />
                                    <Tab
                                        value={1}
                                        label={
                                            <Stack direction="row" spacing={0.85} sx={{ alignItems: 'center' }}>
                                                <ShoppingCartOutlined
                                                    sx={{
                                                        fontSize: 17,
                                                        color:
                                                            activeRightTab === 1
                                                                ? liveStudioTokens.orderEmerald
                                                                : liveStudioTokens.textSecondary,
                                                    }}
                                                />
                                                <span>Đơn chốt</span>
                                                <Chip
                                                    label={recentOrders.length}
                                                    size="small"
                                                    sx={{
                                                        height: 20,
                                                        fontSize: '0.7rem',
                                                        fontWeight: 800,
                                                        fontVariantNumeric: 'tabular-nums',
                                                        bgcolor: liveStudioTokens.orderEmeraldSoft,
                                                        color: liveStudioTokens.orderEmeraldText,
                                                        border: `1px solid ${liveStudioTokens.orderEmeraldBorder}`,
                                                    }}
                                                />
                                                {unreadOrdersCount > 0 && activeRightTab !== 1 && (
                                                    <Box
                                                        component="span"
                                                        aria-label={`${unreadOrdersCount} đơn chốt mới`}
                                                        sx={{
                                                            display: 'inline-flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            minWidth: 20,
                                                            height: 20,
                                                            px: 0.6,
                                                            borderRadius: 999,
                                                            bgcolor: liveStudioTokens.orderEmerald,
                                                            color: '#022C22',
                                                            fontSize: '0.7rem',
                                                            fontWeight: 800,
                                                            fontVariantNumeric: 'tabular-nums',
                                                            boxShadow:
                                                                '0 0 10px rgba(16, 185, 129, 0.55)',
                                                        }}
                                                    >
                                                        +{unreadOrdersCount}
                                                    </Box>
                                                )}
                                            </Stack>
                                        }
                                    />
                                </Tabs>
                            </Box>

                            <Box
                                role="tabpanel"
                                hidden={activeRightTab !== 0}
                                sx={{
                                    display: activeRightTab === 0 ? 'flex' : 'none',
                                    flexDirection: 'column',
                                    flex: 1,
                                    minHeight: 0,
                                }}
                            >
                                <LiveChatSidebar
                                    embedded
                                    isVisible={activeRightTab === 0}
                                    comments={comments}
                                    connected={isStreaming && socketConnected}
                                    onSendComment={handleSendSellerComment}
                                />
                            </Box>

                            <Box
                                role="tabpanel"
                                hidden={activeRightTab !== 1}
                                sx={{
                                    display: activeRightTab === 1 ? 'flex' : 'none',
                                    flexDirection: 'column',
                                    flex: 1,
                                    minHeight: 0,
                                }}
                            >
                                <RecentOrdersList
                                    embedded
                                    latestOrder={latestOrder}
                                    recentOrders={recentOrders}
                                />
                            </Box>
                        </Paper>
                    </Grid>
                </Grid>
            </Container>
        </Box>
    );
};

export default LiveStudio;
