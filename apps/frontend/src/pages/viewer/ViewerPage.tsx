import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Stack,
  Typography,
} from '@mui/material';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import LiveTvRoundedIcon from '@mui/icons-material/LiveTvRounded';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import SwapHorizRoundedIcon from '@mui/icons-material/SwapHorizRounded';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { LiveCommentPanel } from '../../components/viewer/LiveCommentPanel';
import { LivePinnedProductStrip } from '../../components/viewer/LivePinnedProductStrip';
import {
  LiveProductsCatalogModal,
  type LiveProductItem,
} from '../../components/viewer/LiveProductsCatalogModal';
import { LiveShopChatWidget } from '../../components/viewer/LiveShopChatWidget';
import { LiveVideoPlayer } from '../../components/viewer/LiveVideoPlayer';
import { OrderConfirmModal } from '../../components/viewer/OrderConfirmModal';
import { ShopLiveDirectory } from '../../components/viewer/ShopLiveDirectory';
import {
  ShopStorefrontView,
  type ShopStorefrontInfo,
} from '../../components/viewer/ShopStorefrontView';
import { useAuth } from '../../context/AuthContext';
import { useLiveKitViewer } from '../../hooks/useLiveKitViewer';
import { useViewerLivestream } from '../../hooks/useViewerLivestream';
import { liveStudioTokens, surfaceTokens } from '../../theme';

const TOP_BAR_BTN_SX = {
  minHeight: { xs: 36, md: 36 },
  px: { xs: 1, sm: 1.5 },
  minWidth: 'auto',
  borderRadius: 2,
  fontWeight: 600,
  fontSize: { xs: '0.75rem', sm: '0.8125rem' },
  whiteSpace: 'nowrap',
  flexShrink: 0,
} as const;

export const ViewerPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedSellerId = searchParams.get('sellerId');
  const chatParam = searchParams.get('chat');
  const tabParam = searchParams.get('tab');
  const { user, token } = useAuth();
  const livestream = useViewerLivestream({
    buyerId: user?.id,
    buyerName: user?.name,
    token,
    selectedSellerId,
  });
  const isShopLive = Boolean(
    livestream.activeStream || livestream.selectedShop?.isLive,
  );
  const activeTab: 'live' | 'store' =
    tabParam === 'store'
      ? 'store'
      : tabParam === 'live'
        ? 'live'
        : isShopLive
          ? 'live'
          : 'store';
  const livekit = useLiveKitViewer({
    livestreamId: livestream.activeStream?.id,
    isLive: Boolean(livestream.activeStream) && activeTab === 'live',
    authToken: token,
  });
  const [inputText, setInputText] = useState('');
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [liveProducts, setLiveProducts] = useState<LiveProductItem[]>([]);
  const [chatPrefillMessage, setChatPrefillMessage] = useState<string | null>(null);
  const [chatWidgetOpen, setChatWidgetOpen] = useState<boolean>(
    () => searchParams.get('chat') === 'open',
  );
  const prevSellerIdRef = useRef<string | null>(selectedSellerId);
  const prevChatParamRef = useRef<string | null>(chatParam);
  const commentInputRef = useRef<HTMLInputElement | null>(null);
  const pendingCommentFocusRef = useRef(false);

  useEffect(() => {
    setInputText('');
    setCatalogOpen(false);
    setLiveProducts([]);
    setChatPrefillMessage(null);
  }, [selectedSellerId]);

  useEffect(() => {
    if (!selectedSellerId) {
      setChatWidgetOpen(false);
    } else if (chatParam === 'open') {
      setChatWidgetOpen(true);
    } else if (
      prevSellerIdRef.current !== selectedSellerId ||
      prevChatParamRef.current === 'open'
    ) {
      setChatWidgetOpen(false);
    }
    prevSellerIdRef.current = selectedSellerId;
    prevChatParamRef.current = chatParam;
  }, [selectedSellerId, chatParam]);

  const focusCommentInputNextFrame = useCallback(() => {
    requestAnimationFrame(() => {
      const input = commentInputRef.current;
      if (!input) return;
      input.focus();
      const length = input.value.length;
      input.setSelectionRange?.(length, length);
    });
  }, []);

  useEffect(() => {
    if (activeTab === 'live' && pendingCommentFocusRef.current) {
      pendingCommentFocusRef.current = false;
      focusCommentInputNextFrame();
    }
  }, [activeTab, focusCommentInputNextFrame]);

  const handleSelectSkuForComment = useCallback(
    (sku: string) => {
      setInputText(`${sku} `);
      if (commentInputRef.current) {
        focusCommentInputNextFrame();
      } else {
        pendingCommentFocusRef.current = true;
      }
    },
    [focusCommentInputNextFrame],
  );

  const handleConsumePrefill = useCallback(() => setChatPrefillMessage(null), []);

  const handleSendMessage = () => {
    const text = inputText.trim();
    if (!text) return;
    if (livestream.sendComment(text)) setInputText('');
  };

  const effectivePinnedProduct = useMemo(() => {
    const pinned = livestream.pinnedProduct;
    if (!pinned) return null;
    const synced = liveProducts.find((item) => item.id === pinned.id);
    if (!synced) return pinned;
    return {
      ...pinned,
      stock: synced.stock,
      price: synced.price,
      name: synced.name,
      imageUrl: synced.imageUrl ?? pinned.imageUrl,
    };
  }, [livestream.pinnedProduct, liveProducts]);

  const otherLiveCount = livestream.shops.filter(
    (shop) => shop.isLive && shop.id !== selectedSellerId,
  ).length;
  const currentShopName =
    livestream.selectedShop?.name ||
    livestream.activeStream?.seller.name ||
    'Phòng Livestream';
  const productCount = livestream.selectedShop?.productCount ?? 0;
  const storeTabLabel = livestream.selectedShop
    ? `Cửa hàng (${productCount})`
    : 'Cửa hàng';
  const isLiveRoomLayout = Boolean(selectedSellerId && activeTab === 'live');
  const storefrontShop: ShopStorefrontInfo | null = selectedSellerId
    ? livestream.selectedShop
      ? {
          ...livestream.selectedShop,
          isLive: isShopLive,
          activeStream: livestream.activeStream,
        }
      : {
          id: selectedSellerId,
          name: currentShopName,
          productCount: 0,
          isLive: isShopLive,
          activeStream: livestream.activeStream,
          kbHighlights: [],
        }
    : null;

  return (
    <Box
      sx={
        isLiveRoomLayout
          ? {
              flex: 1,
              width: '100%',
              height: { xs: 'calc(100dvh - 56px)', md: 'calc(100dvh - 64px)' },
              maxHeight: { xs: 'calc(100dvh - 56px)', md: 'calc(100dvh - 64px)' },
              overflow: 'hidden',
              bgcolor: liveStudioTokens.stageBg,
              color: liveStudioTokens.textPrimary,
              display: 'flex',
              flexDirection: 'column',
            }
          : {
              flex: 1,
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
            }
      }
    >
      <Container
        maxWidth="xl"
        disableGutters
        sx={
          isLiveRoomLayout
            ? {
                flex: 1,
                minHeight: 0,
                overflow: 'hidden',
                px: { xs: 0, md: 3 },
                py: { xs: 0, md: 2 },
                display: 'flex',
                flexDirection: 'column',
              }
            : {
                flex: 1,
                px: { xs: 2, md: 3 },
                py: { xs: 2, md: 2.5 },
                display: 'flex',
                flexDirection: 'column',
              }
        }
      >
        {!selectedSellerId ? (
          <ShopLiveDirectory
            shops={livestream.shops}
            loading={livestream.loading}
            error={livestream.error}
            onRefresh={livestream.loadActiveStream}
            onSelectShop={(id) => setSearchParams({ sellerId: id, tab: 'live' })}
            onOpenStore={(id) => setSearchParams({ sellerId: id, tab: 'store' })}
            onOpenConsult={(id) => setSearchParams({ sellerId: id, chat: 'open' })}
          />
        ) : (
          <>
            {/* Selected Room Top Bar */}
            <Stack
              direction="row"
              spacing={0.75}
              sx={{
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: { xs: isLiveRoomLayout ? 'nowrap' : 'wrap', md: 'nowrap' },
                px: isLiveRoomLayout ? { xs: 1, md: 1.75 } : 0,
                py: isLiveRoomLayout ? { xs: 0.65, md: 0.9 } : 0,
                mb: isLiveRoomLayout ? { xs: 0, md: 1.5 } : 2,
                borderRadius: isLiveRoomLayout ? { xs: 0, md: 2.5 } : 0,
                bgcolor: isLiveRoomLayout
                  ? liveStudioTokens.surfaceBg
                  : 'transparent',
                border: isLiveRoomLayout
                  ? { xs: 'none', md: `1px solid ${liveStudioTokens.border}` }
                  : 'none',
                borderBottom: isLiveRoomLayout
                  ? `1px solid ${liveStudioTokens.border}`
                  : 'none',
                flexShrink: 0,
                gap: 0.75,
                overflowX: isLiveRoomLayout
                  ? { xs: 'auto', md: 'visible' }
                  : 'visible',
                scrollbarWidth: 'none',
                '&::-webkit-scrollbar': { display: 'none' },
              }}
            >
              <Stack
                direction="row"
                spacing={0.75}
                sx={{ alignItems: 'center', minWidth: 0, flex: 1 }}
              >
                <Button
                  variant="outlined"
                  size="small"
                  aria-label="Quay lại danh sách Shop"
                  onClick={() => setSearchParams({})}
                  sx={{
                    minHeight: { xs: 36, md: 36 },
                    minWidth: { xs: 36, sm: 'auto' },
                    px: { xs: 0.75, sm: 1.5 },
                    borderRadius: 2,
                    borderColor: isLiveRoomLayout
                      ? liveStudioTokens.borderStrong
                      : 'divider',
                    color: isLiveRoomLayout
                      ? liveStudioTokens.textPrimary
                      : 'text.primary',
                    bgcolor: isLiveRoomLayout
                      ? liveStudioTokens.surfaceElevated
                      : 'background.paper',
                    flexShrink: 0,
                    gap: 0.5,
                    ...(isLiveRoomLayout && {
                      '&:hover': {
                        bgcolor: liveStudioTokens.surfaceHover,
                        borderColor: liveStudioTokens.textSecondary,
                      },
                    }),
                  }}
                >
                  <ArrowBackRoundedIcon fontSize="small" />
                  <Box
                    component="span"
                    sx={{
                      display: { xs: 'none', sm: 'inline' },
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Danh sách Shop
                  </Box>
                </Button>
                <Typography
                  variant="subtitle1"
                  noWrap
                  sx={{
                    fontWeight: 700,
                    color: isLiveRoomLayout
                      ? liveStudioTokens.textPrimary
                      : 'text.primary',
                    minWidth: 0,
                    fontSize: { xs: '0.88rem', sm: '1rem' },
                  }}
                  title={currentShopName}
                >
                  {currentShopName}
                </Typography>
                <Chip
                  size="small"
                  label={isShopLive ? 'LIVE' : 'OFFLINE'}
                  sx={{
                    height: 22,
                    fontWeight: 700,
                    fontSize: '0.7rem',
                    flexShrink: 0,
                    bgcolor: isShopLive
                      ? isLiveRoomLayout
                        ? liveStudioTokens.liveCrimson
                        : surfaceTokens.liveRed
                      : isLiveRoomLayout
                        ? liveStudioTokens.surfaceElevated
                        : surfaceTokens.mutedBg,
                    color: isShopLive
                      ? '#FFFFFF'
                      : isLiveRoomLayout
                        ? liveStudioTokens.textSecondary
                        : 'text.secondary',
                    ...(isLiveRoomLayout &&
                      !isShopLive && {
                        border: `1px solid ${liveStudioTokens.border}`,
                      }),
                  }}
                />
              </Stack>

              <Stack
                direction="row"
                spacing={0.75}
                sx={{ alignItems: 'center', flexShrink: 0 }}
              >
                <Button
                  variant={activeTab === 'live' ? 'contained' : 'outlined'}
                  color={isLiveRoomLayout ? 'inherit' : isShopLive ? 'error' : 'primary'}
                  size="small"
                  startIcon={<LiveTvRoundedIcon sx={{ fontSize: 16 }} />}
                  onClick={() =>
                    setSearchParams({ sellerId: selectedSellerId, tab: 'live' })
                  }
                  sx={
                    isLiveRoomLayout
                      ? {
                          ...TOP_BAR_BTN_SX,
                          bgcolor: isShopLive
                            ? liveStudioTokens.liveCrimsonSoft
                            : liveStudioTokens.primarySoft,
                          color: isShopLive
                            ? '#FECDD3'
                            : liveStudioTokens.primaryText,
                          border: `1px solid ${
                            isShopLive
                              ? liveStudioTokens.liveCrimsonBorder
                              : liveStudioTokens.primaryBorder
                          }`,
                          '&:hover': {
                            bgcolor: isShopLive
                              ? 'rgba(225, 29, 72, 0.28)'
                              : 'rgba(59, 130, 246, 0.28)',
                          },
                        }
                      : TOP_BAR_BTN_SX
                  }
                >
                  <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                    Phòng Live
                  </Box>
                  <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>
                    Live
                  </Box>
                </Button>
                <Button
                  variant={activeTab === 'store' ? 'contained' : 'outlined'}
                  color={isLiveRoomLayout ? 'inherit' : 'primary'}
                  size="small"
                  startIcon={<StorefrontOutlinedIcon sx={{ fontSize: 16 }} />}
                  onClick={() =>
                    setSearchParams({ sellerId: selectedSellerId, tab: 'store' })
                  }
                  sx={
                    isLiveRoomLayout
                      ? {
                          ...TOP_BAR_BTN_SX,
                          bgcolor: liveStudioTokens.surfaceElevated,
                          borderColor: liveStudioTokens.borderStrong,
                          color: liveStudioTokens.textPrimary,
                          '&:hover': {
                            bgcolor: liveStudioTokens.surfaceHover,
                            borderColor: liveStudioTokens.textSecondary,
                          },
                        }
                      : TOP_BAR_BTN_SX
                  }
                >
                  {storeTabLabel}
                </Button>
                {otherLiveCount > 0 && (
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<SwapHorizRoundedIcon sx={{ fontSize: 16 }} />}
                    onClick={() => setSearchParams({})}
                    sx={{
                      ...TOP_BAR_BTN_SX,
                      bgcolor: isLiveRoomLayout
                        ? liveStudioTokens.primarySoft
                        : surfaceTokens.primarySoft,
                      color: isLiveRoomLayout
                        ? liveStudioTokens.primaryText
                        : surfaceTokens.primaryMain,
                      borderColor: isLiveRoomLayout
                        ? liveStudioTokens.primaryBorder
                        : surfaceTokens.primaryBorder,
                      ...(isLiveRoomLayout && {
                        '&:hover': {
                          bgcolor: 'rgba(59, 130, 246, 0.28)',
                          borderColor: liveStudioTokens.primaryText,
                        },
                      }),
                    }}
                  >
                    Đổi phòng ({otherLiveCount} live)
                  </Button>
                )}
              </Stack>
            </Stack>

            {activeTab === 'live' ? (
              <Box
                sx={{
                  flex: 1,
                  minHeight: 0,
                  display: 'flex',
                  flexDirection: { xs: 'column', md: 'row' },
                  gap: { xs: 0, md: 2.5 },
                  overflow: 'hidden',
                }}
              >
                {/* Left Column: Live Video Stage + Pinned Live Products Strip */}
                <Box
                  sx={{
                    flex: { xs: 'none', md: 2 },
                    minWidth: 0,
                    minHeight: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: { xs: 0, md: 1.5 },
                  }}
                >
                  <LiveVideoPlayer
                    isLive={isShopLive}
                    title={livestream.activeStream?.title}
                    startedAt={livestream.activeStream?.startedAt}
                    viewerCount={livestream.viewerCount}
                    videoRef={livekit.videoRef}
                    audioRef={livekit.audioRef}
                    videoStatus={livekit.videoStatus}
                    hasVideo={livekit.hasVideo}
                    videoMutedBySeller={livekit.videoMutedBySeller}
                    muted={livekit.muted}
                    videoError={livekit.videoError}
                    pinnedProduct={effectivePinnedProduct}
                    onQuickOrder={handleSelectSkuForComment}
                    onToggleMute={() => {
                      void livekit.toggleMute();
                    }}
                    onRetry={livekit.retry}
                  />

                  <LivePinnedProductStrip
                    livestreamId={livestream.activeStream?.id}
                    stockVersion={livestream.stockVersion}
                    pinnedProductId={effectivePinnedProduct?.id ?? null}
                    onProductsSynced={setLiveProducts}
                    onQuickOrder={handleSelectSkuForComment}
                    onOpenCatalog={() => setCatalogOpen(true)}
                  />
                </Box>

                {/* Right Column: Live Comment Panel */}
                <LiveCommentPanel
                  activeStream={livestream.activeStream}
                  shopName={
                    livestream.selectedShop?.name ||
                    livestream.activeStream?.seller.name
                  }
                  canConsult={Boolean(
                    livestream.selectedShop || livestream.activeStream,
                  )}
                  loading={livestream.loading}
                  connected={livestream.connected}
                  error={livestream.error}
                  comments={livestream.comments}
                  currentUserId={user?.id}
                  currentUserName={user?.name}
                  inputText={inputText}
                  onInputChange={setInputText}
                  onSend={handleSendMessage}
                  onRetry={livestream.loadActiveStream}
                  onReconnect={livestream.reconnectSocket}
                  onOpenConsult={() => {
                    if (selectedSellerId) setChatWidgetOpen(true);
                  }}
                  onOpenCatalog={() => setCatalogOpen(true)}
                  inputRef={commentInputRef}
                  productCount={
                    livestream.selectedShop ? productCount : undefined
                  }
                />
              </Box>
            ) : !tabParam && livestream.loading && !livestream.selectedShop ? (
              <Box
                sx={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  py: 8,
                }}
              >
                <CircularProgress size={32} />
              </Box>
            ) : (
              storefrontShop && (
                <ShopStorefrontView
                  shop={storefrontShop}
                  onGoToLive={() =>
                    setSearchParams({ sellerId: selectedSellerId, tab: 'live' })
                  }
                  onBuyInLive={(sku) => {
                    setSearchParams({ sellerId: selectedSellerId, tab: 'live' });
                    handleSelectSkuForComment(sku);
                  }}
                  onAskAi={(prefillPrompt) => {
                    if (prefillPrompt.trim()) setChatPrefillMessage(prefillPrompt);
                    setChatWidgetOpen(true);
                  }}
                />
              )
            )}

            {(livestream.selectedShop || livestream.activeStream) && (
              <LiveShopChatWidget
                sellerId={selectedSellerId}
                shopName={currentShopName}
                open={chatWidgetOpen}
                hideFloatingFab={activeTab === 'live'}
                prefillMessage={chatPrefillMessage}
                onConsumePrefill={handleConsumePrefill}
                onOpen={() => setChatWidgetOpen(true)}
                onClose={() => {
                  setChatWidgetOpen(false);
                  if (searchParams.get('chat')) {
                    setSearchParams(
                      {
                        sellerId: selectedSellerId,
                        ...(tabParam ? { tab: tabParam } : {}),
                      },
                      { replace: true },
                    );
                  }
                }}
                onOpenFullInbox={() =>
                  navigate(`/inbox?sellerId=${selectedSellerId}`)
                }
              />
            )}

            <OrderConfirmModal
              open={Boolean(livestream.draftOrder)}
              data={livestream.draftOrder}
              onClose={() => livestream.setDraftOrder(null)}
              onSuccess={() => {}}
              onOpenInbox={() => navigate(`/inbox?sellerId=${selectedSellerId}`)}
            />

            <LiveProductsCatalogModal
              open={catalogOpen}
              livestreamId={livestream.activeStream?.id}
              shopName={currentShopName}
              stockVersion={livestream.stockVersion}
              onClose={() => setCatalogOpen(false)}
              onSelectSku={handleSelectSkuForComment}
            />
          </>
        )}
      </Container>
    </Box>
  );
};

export default ViewerPage;
