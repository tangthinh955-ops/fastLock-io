import React, { useState, useEffect, useCallback } from 'react';
import { Container, Snackbar, Alert, Box, Tabs, Tab } from '@mui/material';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import AssessmentOutlinedIcon from '@mui/icons-material/AssessmentOutlined';
import apiClient from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { ProductStatsHeader } from '../../components/product/ProductStatsHeader';
import { ProductTableList } from '../../components/product/ProductTableList';
import { ProductFormModal } from '../../components/product/ProductFormModal';
import { SellerOrderTable, type Order } from '../../components/order/SellerOrderTable';
import { SellerRevenueDashboard } from '../../components/analytics/SellerRevenueDashboard';

export interface Product {
  id: string;
  sku: string;
  name: string;
  price: number;
  stock: number;
  imageUrl?: string;
  sellerId: string;
  createdAt?: string;
}

export const SellerDashboard: React.FC = () => {
  const { user } = useAuth();
  const sellerId = user?.id ?? '';

  const [currentTab, setCurrentTab] = useState<number>(0);

  // Sản phẩm state
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');

  const [openModal, setOpenModal] = useState<boolean>(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formSku, setFormSku] = useState<string>('');
  const [formName, setFormName] = useState<string>('');
  const [formPrice, setFormPrice] = useState<string>('');
  const [formStock, setFormStock] = useState<string>('');
  const [formImageUrl, setFormImageUrl] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // Đơn hàng state
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState<boolean>(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('');
  const [orderPage, setOrderPage] = useState<number>(1);
  const [orderTotalPages, setOrderTotalPages] = useState<number>(1);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  const [toast, setToast] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  const fetchProducts = useCallback(async () => {
    if (!sellerId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await apiClient.get('/products', { params: { sellerId } });
      setProducts(res.data);
    } catch (err: any) {
      console.error('Lỗi khi tải danh sách sản phẩm:', err);
      setToast({ open: true, message: 'Không thể kết nối đến máy chủ backend!', severity: 'error' });
    } finally {
      setLoading(false);
    }
  }, [sellerId]);

  const fetchOrders = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const params: any = { page: orderPage, limit: 10 };
      if (orderStatusFilter) {
        params.status = orderStatusFilter;
      }
      const res = await apiClient.get('/orders/seller', { params });
      setOrders(res.data.data);
      setOrderTotalPages(res.data.totalPages || 1);
    } catch (err: any) {
      console.error('Lỗi khi tải danh sách đơn hàng:', err);
      setToast({ open: true, message: 'Không thể tải danh sách đơn hàng!', severity: 'error' });
    } finally {
      setOrdersLoading(false);
    }
  }, [orderPage, orderStatusFilter]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    if (currentTab === 1) {
      fetchOrders();
    }
  }, [currentTab, fetchOrders]);

  const handleOpenAddModal = () => {
    setEditingProduct(null);
    setFormSku(''); setFormName(''); setFormPrice(''); setFormStock(''); setFormImageUrl('');
    setFormError(null); setOpenModal(true);
  };

  const handleOpenEditModal = (product: Product) => {
    setEditingProduct(product);
    setFormSku(product.sku); setFormName(product.name); setFormPrice(product.price.toString());
    setFormStock(product.stock.toString()); setFormImageUrl(product.imageUrl || '');
    setFormError(null); setOpenModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmedSku = formSku.trim();
    if (!trimmedSku || !formName.trim() || !formPrice.trim() || !formStock.trim()) {
      setFormError('Vui lòng điền đầy đủ các thông tin bắt buộc!');
      return;
    }
    if (/\s/.test(trimmedSku)) {
      setFormError('Mã SKU không được chứa khoảng trắng!');
      return;
    }
    const priceNum = Number(formPrice);
    const stockNum = Number(formStock);
    if (!Number.isFinite(priceNum) || priceNum < 0) {
      setFormError('Giá bán phải là số hợp lệ!');
      return;
    }
    if (!Number.isInteger(stockNum) || stockNum < 0) {
      setFormError('Tồn kho phải là số nguyên không âm!');
      return;
    }

    setSubmitting(true);
    try {
      if (editingProduct) {
        await apiClient.patch(`/products/${editingProduct.id}`, {
          sku: formSku.trim().toUpperCase(), name: formName.trim(), price: priceNum, stock: stockNum, imageUrl: formImageUrl.trim(),
        });
        setToast({ open: true, message: `Đã cập nhật sản phẩm ${formSku}!`, severity: 'success' });
      } else {
        await apiClient.post('/products', {
          sku: formSku.trim().toUpperCase(), name: formName.trim(), price: priceNum, stock: stockNum, imageUrl: formImageUrl.trim() || undefined, sellerId,
        });
        setToast({ open: true, message: `Thêm sản phẩm ${formSku} thành công!`, severity: 'success' });
      }
      setOpenModal(false);
      fetchProducts();
    } catch (err: any) {
      const apiMsg = err.response?.data?.message;
      setFormError(Array.isArray(apiMsg) ? apiMsg.join(', ') : apiMsg || 'Không thể lưu sản phẩm.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (product: Product) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa sản phẩm "${product.name}"?`)) return;
    try {
      await apiClient.delete(`/products/${product.id}`);
      setToast({ open: true, message: `Đã xóa sản phẩm ${product.sku}`, severity: 'success' });
      fetchProducts();
    } catch {
      setToast({ open: true, message: 'Xóa sản phẩm thất bại!', severity: 'error' });
    }
  };

  const handleSyncPayos = async (orderId: string) => {
    if (updatingOrderId === orderId) return;
    setUpdatingOrderId(orderId);
    try {
      const res = await apiClient.post<{ status?: string; synced?: boolean; payosStatus?: string }>(
        `/payments/orders/${orderId}/sync`,
      );
      if (res.data?.status === 'PAID') {
        setToast({
          open: true,
          message: res.data.synced
            ? 'Đã xác nhận thanh toán từ payOS và gửi thông báo vào Inbox khách!'
            : 'Đơn hàng đã ở trạng thái Đã thanh toán.',
          severity: 'success',
        });
      } else {
        setToast({
          open: true,
          message: `payOS báo đơn chưa thanh toán (${res.data?.payosStatus || 'PENDING'}).`,
          severity: 'error',
        });
      }
      fetchOrders();
      fetchProducts();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Không thể đối soát trạng thái payOS!';
      setToast({ open: true, message: msg, severity: 'error' });
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: 'PAID' | 'CANCELLED') => {
    if (updatingOrderId === orderId) return;
    setUpdatingOrderId(orderId);
    try {
      await apiClient.patch(`/orders/${orderId}/status`, { status: newStatus });
      setToast({
        open: true,
        message: newStatus === 'PAID' ? 'Đã xác nhận thanh toán đơn hàng!' : 'Đã hủy đơn hàng & hoàn kho thành công!',
        severity: 'success',
      });
      fetchOrders();
      fetchProducts();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Thao tác cập nhật đơn hàng thất bại!';
      setToast({ open: true, message: msg, severity: 'error' });
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const filteredProducts = products.filter(
    (p) => p.sku.toLowerCase().includes(searchQuery.toLowerCase()) || p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <Container
      maxWidth="xl"
      sx={{
        py: { xs: 2.5, md: 4 },
        px: { xs: 2, sm: 3 },
      }}
    >
      {/* Navigation Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: { xs: 2.5, md: 3 } }}>
        <Tabs
          value={currentTab}
          onChange={(_, val) => setCurrentTab(val)}
          textColor="primary"
          indicatorColor="primary"
          variant="scrollable"
          scrollButtons="auto"
          allowScrollButtonsMobile
        >
          <Tab
            icon={<Inventory2OutlinedIcon />}
            iconPosition="start"
            label="Sản phẩm & Tồn kho"
            sx={{ fontWeight: 600, fontSize: '0.9375rem', minHeight: 48, py: 1 }}
          />
          <Tab
            icon={<ReceiptLongOutlinedIcon />}
            iconPosition="start"
            label="Đơn hàng Livestream"
            sx={{ fontWeight: 600, fontSize: '0.9375rem', minHeight: 48, py: 1 }}
          />
          <Tab
            icon={<AssessmentOutlinedIcon />}
            iconPosition="start"
            label="Doanh thu & Báo cáo"
            sx={{ fontWeight: 600, fontSize: '0.9375rem', minHeight: 48, py: 1 }}
          />
        </Tabs>
      </Box>

      {/* Tab 0: Danh sách sản phẩm */}
      {currentTab === 0 && (
        <>
          <ProductStatsHeader products={products} onRefresh={fetchProducts} />
          <ProductTableList
            products={filteredProducts} loading={loading} searchQuery={searchQuery}
            onSearchChange={setSearchQuery} onOpenAddModal={handleOpenAddModal}
            onOpenEditModal={handleOpenEditModal} onDelete={handleDelete}
          />
          <ProductFormModal
            open={openModal} editingProduct={editingProduct} formSku={formSku} formName={formName}
            formPrice={formPrice} formStock={formStock} formImageUrl={formImageUrl} formError={formError}
            submitting={submitting} onClose={() => setOpenModal(false)} onSkuChange={setFormSku}
            onNameChange={setFormName} onPriceChange={setFormPrice} onStockChange={setFormStock}
            onImageUrlChange={setFormImageUrl} onSubmit={handleSubmit}
          />
        </>
      )}

      {/* Tab 1: Danh sách đơn hàng */}
      {currentTab === 1 && (
        <SellerOrderTable
          orders={orders}
          loading={ordersLoading}
          updatingOrderId={updatingOrderId}
          statusFilter={orderStatusFilter}
          onStatusFilterChange={(val) => {
            setOrderStatusFilter(val);
            setOrderPage(1);
          }}
          onUpdateStatus={handleUpdateOrderStatus}
          onSyncPayos={handleSyncPayos}
          onRefresh={fetchOrders}
          page={orderPage}
          totalPages={orderTotalPages}
          onPageChange={setOrderPage}
        />
      )}

      {/* Tab 2: Doanh thu & Báo cáo ERP */}
      {currentTab === 2 && (
        <SellerRevenueDashboard
          sellerId={sellerId}
          enabled={currentTab === 2}
          onSwitchToOrders={() => setCurrentTab(1)}
        />
      )}

      <Snackbar open={toast.open} autoHideDuration={4000} onClose={() => setToast({ ...toast, open: false })} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert severity={toast.severity} sx={{ width: '100%', borderRadius: 2 }}>{toast.message}</Alert>
      </Snackbar>
    </Container>
  );
};
