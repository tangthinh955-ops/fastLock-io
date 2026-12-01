import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
    Alert,
    Box,
    Button,
    Container,
    Dialog,
    DialogActions,
    DialogContent,
    DialogTitle,
    Grid,
    Paper,
    Stack,
    Typography,
} from '@mui/material';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '../../context/AuthContext';
import apiClient from '../../api/client';
import { SOCKET_URL } from '../../config/env';
import { useLiveKitPublisher } from '../../hooks/useLiveKitPublisher';
import { StreamControlHeader } from '../../components/stream/StreamControlHeader';
import { LiveSetupModal, type LiveSetupData } from '../../components/stream/LiveSetupModal';
import { LiveInventoryList } from '../../components/stream/LiveInventoryList';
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

    const startingRef = useRef(false);
    const studioMountedRef = useRef(true);
    const activeStreamIdRef = useRef<string | null>(null);
    const soundEnabledRef = useRef(true);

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

    const handleToggleSound = useCallback(() => {
        setSoundEnabled((prev) => {
            const next = !prev;
            soundEnabledRef.current = next;
            return next;
        });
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
            });

            socket.on(
                'room_joined',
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

            socket.on('comment_received', (comment: CommentItem) => {
                setComments((prev) => [...prev, comment].slice(-150));
            });

            socket.on('new_order', (orderData: OrderNotification) => {
                setLatestOrder(orderData);
                setRecentOrders((prev) => [orderData, ...prev].slice(0, 100));
                setStockRefreshTick((prev) => prev + 1);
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
        [token],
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
            setComments([]);
            setRecentOrders([]);
            setLatestOrder(null);
            setViewerCount(0);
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
                setStreamError('Không thể tạo phiên Live. Vui lòng kiểm tra lại kết nối máy chủ Backend!');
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
                setIsStreaming(false);
                setCurrentStreamId(null);
                setStreamStartedAt(null);
                setLatestOrder(null);
                setViewerCount(0);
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

    const sessionRevenue = recentOrders.reduce(
        (sum, ord) => sum + (typeof ord.totalAmount === 'number' ? ord.totalAmount : ord.price),
        0,
    );

    return (
        <Box
            sx={{
                bgcolor: 'background.default',
                minHeight: { xs: 'calc(100dvh - 56px)', md: 'calc(100dvh - 64px)' },
                color: 'text.primary',
                py: { xs: 2, md: 3 },
            }}
        >
            <Container maxWidth="xl" sx={{ px: { xs: 2, sm: 3 } }}>
                <StreamControlHeader
                    isStreaming={isStreaming}
                    streamTitle={streamTitle}
                    startedAt={streamStartedAt}
                    soundEnabled={soundEnabled}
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
                >
                    <DialogTitle sx={{ fontWeight: 700 }}>
                        Xác nhận kết thúc Livestream?
                    </DialogTitle>
                    <DialogContent dividers>
                        <Stack spacing={1.5}>
                            <Typography variant="body2" color="text.secondary">
                                Phiên phát sóng sẽ dừng ngay lập tức và khách hàng sẽ không thể tiếp tục chốt đơn trong phòng Live này.
                            </Typography>
                            <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2, bgcolor: 'background.default' }}>
                                <Stack spacing={0.75}>
                                    <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                                        <Typography variant="body2" color="text.secondary">
                                            Người đang xem
                                        </Typography>
                                        <Typography variant="body2" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                                            {viewerCount.toLocaleString('vi-VN')}
                                        </Typography>
                                    </Stack>
                                    <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                                        <Typography variant="body2" color="text.secondary">
                                            Đơn đã chốt
                                        </Typography>
                                        <Typography variant="body2" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
                                            {recentOrders.length} đơn
                                        </Typography>
                                    </Stack>
                                    <Stack direction="row" sx={{ justifyContent: 'space-between' }}>
                                        <Typography variant="body2" color="text.secondary">
                                            Doanh thu tạm tính
                                        </Typography>
                                        <Typography variant="body2" color="success.main" sx={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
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
                            color="inherit"
                        >
                            Tiếp tục Live
                        </Button>
                        <Button
                            variant="contained"
                            color="error"
                            disabled={ending}
                            onClick={() => {
                                void handleEndLive();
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
                        sx={{ mb: 2, borderRadius: 2 }}
                    >
                        {streamError}
                    </Alert>
                )}

                {videoError && (
                    <Alert severity="warning" sx={{ mb: 2, borderRadius: 2 }}>
                        {videoError}
                    </Alert>
                )}

                <Grid container spacing={2.5} sx={{ alignItems: 'flex-start' }}>
                    <Grid size={{ xs: 12, lg: 6 }}>
                        <WebCamPlayer
                            videoRef={videoRef}
                            camEnabled={camEnabled}
                            micEnabled={micEnabled}
                            isStreaming={isStreaming}
                            viewerCount={viewerCount}
                            startedAt={streamStartedAt}
                            latestOrder={latestOrder}
                            switchingCamera={switchingCamera}
                            onToggleCam={() => { void toggleCamera(); }}
                            onToggleMic={() => { void toggleMic(); }}
                            onSwitchCamera={() => { void switchCamera(); }}
                        />
                        {isStreaming && (
                            <Box sx={{ mt: 2.5 }}>
                                <LiveInventoryList
                                    livestreamId={currentStreamId}
                                    refreshTrigger={stockRefreshTick}
                                />
                            </Box>
                        )}
                    </Grid>

                    <Grid size={{ xs: 12, md: 6, lg: 3 }}>
                        <RecentOrdersList latestOrder={latestOrder} recentOrders={recentOrders} />
                    </Grid>

                    <Grid size={{ xs: 12, md: 6, lg: 3 }}>
                        <LiveChatSidebar
                            comments={comments}
                            connected={isStreaming && socketConnected}
                            onSendComment={handleSendSellerComment}
                        />
                    </Grid>
                </Grid>
            </Container>
        </Box>
    );
};

export default LiveStudio;
