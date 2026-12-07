import React, { useEffect, useState } from 'react';
import { Button, useMediaQuery, useTheme } from '@mui/material';
import { useSearchParams } from 'react-router-dom';
import { ChatHeader } from '../../components/inbox/ChatHeader';
import { ChatInputBar } from '../../components/inbox/ChatInputBar';
import { CustomerSidebar } from '../../components/inbox/CustomerSidebar';
import {
  InboxSplitLayout,
  getConversationModeDisplay,
} from '../../components/inbox/InboxSplitLayout';
import { MessageList } from '../../components/inbox/MessageList';
import { useAuth } from '../../context/AuthContext';
import { useSellerInbox } from '../../hooks/useSellerInbox';

export const SellerInboxPage: React.FC = () => {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'), { noSsr: true });
  const [searchParams, setSearchParams] = useSearchParams();
  const buyerIdParam = searchParams.get('buyerId')?.trim() || null;
  const { user } = useAuth();
  const [mobilePane, setMobilePane] = useState<'list' | 'chat'>(() =>
    buyerIdParam ? 'chat' : 'list',
  );
  const inbox = useSellerInbox({
    autoSelectFirst: isDesktop,
    isChatVisible: isDesktop || mobilePane === 'chat',
    initialBuyerId: buyerIdParam,
  });
  const {
    customers,
    loadingCustomers,
    setSelectedCustomerId,
    conversation,
  } = inbox;

  useEffect(() => {
    if (!buyerIdParam || loadingCustomers) return;

    const matched = customers.some((customer) => customer.id === buyerIdParam);
    if (matched) {
      setSelectedCustomerId(buyerIdParam);
      setMobilePane('chat');
      requestAnimationFrame(() => {
        conversation.chatEndRef.current?.scrollIntoView({ behavior: 'auto' });
      });
    } else if (!isDesktop) {
      setMobilePane('list');
    }

    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('buyerId');
        return next;
      },
      { replace: true },
    );
  }, [
    buyerIdParam,
    customers,
    loadingCustomers,
    isDesktop,
    setSelectedCustomerId,
    setSearchParams,
    conversation.chatEndRef,
  ]);
  const { status, loading: loadingMode } = inbox.conversationMode;
  const { isAiMode, modeLabel } = getConversationModeDisplay(status, loadingMode);

  const handleSelectCustomer = (customerId: string) => {
    inbox.setSelectedCustomerId(customerId);
    setMobilePane('chat');
    requestAnimationFrame(() => {
      conversation.chatEndRef.current?.scrollIntoView({ behavior: 'auto' });
    });
  };

  const handleBackToList = () => {
    setMobilePane('list');
    if (!isDesktop) {
      inbox.setSelectedCustomerId(null);
    }
  };

  return (
    <InboxSplitLayout
      headerTitle="Tin nhắn khách hàng"
      headerDescription="Xem lịch sử tư vấn, tiếp quản khách hoặc bật lại trợ lý AI."
      mobilePane={mobilePane}
      hasError={Boolean(inbox.error)}
      emptyMessage={inbox.error || 'Chọn một khách hàng để xem lịch sử trò chuyện.'}
      sidebar={
        <CustomerSidebar
          customers={inbox.customers}
          selectedCustomerId={inbox.selectedCustomerId}
          loading={inbox.loadingCustomers}
          disabled={inbox.sending || inbox.changingMode}
          onSelect={handleSelectCustomer}
        />
      }
      chatContent={
        inbox.selectedCustomer ? (
          <>
            <ChatHeader
              name={inbox.selectedCustomer.name}
              statusText={modeLabel}
              isAiMode={isAiMode}
              onBack={handleBackToList}
              actions={
                <Button
                  variant={status?.mode === 'HUMAN' ? 'contained' : 'outlined'}
                  size="small"
                  color="primary"
                  disabled={
                    !status ||
                    loadingMode ||
                    inbox.sending ||
                    inbox.changingMode
                  }
                  onClick={() =>
                    inbox.handleChangeMode(
                      status?.mode === 'AI' ? 'HUMAN' : 'AI',
                    )
                  }
                >
                  {inbox.changingMode
                    ? 'Đang cập nhật...'
                    : status?.mode === 'HUMAN'
                      ? 'Bật lại AI'
                      : 'Tiếp quản'}
                </Button>
              }
            />
            <MessageList
              messages={conversation.messages}
              currentUserId={user?.id}
              view="seller"
              loading={conversation.loadingMessages}
              loadingMore={conversation.loadingMore}
              hasMore={conversation.hasMore}
              error={inbox.error}
              scrollContainerRef={conversation.scrollContainerRef}
              chatEndRef={conversation.chatEndRef}
              onScroll={conversation.handleScroll}
              onLoadMore={conversation.loadMore}
            />
            <ChatInputBar
              value={inbox.inputText}
              sending={inbox.sending || inbox.changingMode}
              view="seller"
              onChange={inbox.setInputText}
              onSend={inbox.handleSendMessage}
            />
          </>
        ) : null
      }
    />
  );
};

export default SellerInboxPage;
