import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  IconButton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import CheckCircleOutlinedIcon from '@mui/icons-material/CheckCircleOutlined';
import InboxOutlinedIcon from '@mui/icons-material/InboxOutlined';
import OpenInNewRoundedIcon from '@mui/icons-material/OpenInNewRounded';
import RemoveRoundedIcon from '@mui/icons-material/RemoveRounded';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import apiClient from '../../api/client';
import { surfaceTokens } from '../../theme';
import {
  formatCountdownMMSS,
  isValidVnPhone,
} from '../../utils/liveFormatters';

const DEFAULT_HOLD_MS = 2 * 60 * 1000;

export interface DraftOrderProduct {
  id: string;
  sku: string;
  name: string;
  price: number;
  stock: number;
  imageUrl?: string | null;
}

export interface DefaultShippingInfo {
  recipientName: string;
  shippingPhone: string;
  shippingAddress: string;
}

export interface DraftOrderData {
  buyerId: string;
  livestreamId: string;
  product: DraftOrderProduct;
  defaultShipping: DefaultShippingInfo;
}

export interface ConfirmedOrderResponse {
  id: string;
  totalAmount?: number;
  expiresAt?: string | null;
  payment?: {
    orderCode?: number;
    checkoutUrl?: string | null;
    qrUrl?: string | null;
  } | null;
}

interface OrderConfirmModalProps {
  open: boolean;
  data: DraftOrderData | null;
  onClose: () => void;
  onSuccess: (order: ConfirmedOrderResponse) => void;
  onOpenInbox?: () => void;
}

export const OrderConfirmModal: React.FC<OrderConfirmModalProps> = ({
  open,
  data,
  onClose,
  onSuccess,
  onOpenInbox,
}) => {
  const [quantity, setQuantity] = useState(1);
  const [recipientName, setRecipientName] = useState('');
  const [shippingPhone, setShippingPhone] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [shippingNote, setShippingNote] = useState('');
  const [saveAsDefault, setSaveAsDefault] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successOrder, setSuccessOrder] =
    useState<ConfirmedOrderResponse | null>(null);
  const [expiresAtMs, setExpiresAtMs] = useState<number | null>(null);
  const [remainingMs, setRemainingMs] = useState<number>(DEFAULT_HOLD_MS);

  // Tự động điền (Pre-fill) thông tin giao hàng đã lưu của tài khoản
  useEffect(() => {
    if (!data) return;
    setQuantity(1);
    setRecipientName(data.defaultShipping.recipientName || '');
    setShippingPhone(data.defaultShipping.shippingPhone || '');
    setShippingAddress(data.defaultShipping.shippingAddress || '');
    setShippingNote('');
    setErrorMessage('');
    setSuccessOrder(null);
    setExpiresAtMs(null);
    setRemainingMs(DEFAULT_HOLD_MS);
  }, [data]);

  // Đếm ngược thời gian giữ hàng 2 phút sau khi chốt đơn thành công
  useEffect(() => {
    if (!successOrder || expiresAtMs === null) return;
    const updateRemaining = () => {
      setRemainingMs(Math.max(0, expiresAtMs - Date.now()));
    };
    updateRemaining();
    const timer = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(timer);
  }, [successOrder, expiresAtMs]);

  if (!data) return null;

  const { product } = data;
  const maxQuantity = Math.max(1, product.stock);
  const clampedQuantity = Math.min(Math.max(1, quantity), maxQuantity);
  const totalPrice = product.price * clampedQuantity;

  const handleConfirm = async () => {
    if (!recipientName.trim()) {
      setErrorMessage('Vui lòng nhập họ tên người nhận hàng');
      return;
    }
    if (!shippingPhone.trim()) {
      setErrorMessage('Vui lòng nhập số điện thoại nhận hàng');
      return;
    }
    if (!isValidVnPhone(shippingPhone)) {
      setErrorMessage('Số điện thoại không hợp lệ (VD: 0912345678).');
      return;
    }
    if (!shippingAddress.trim()) {
      setErrorMessage('Vui lòng nhập địa chỉ nhận hàng chi tiết');
      return;
    }

    setSubmitting(true);
    setErrorMessage('');

    try {
      const res = await apiClient.post<ConfirmedOrderResponse>(
        '/orders/confirm',
        {
          livestreamId: data.livestreamId,
          productId: product.id,
          quantity: clampedQuantity,
          recipientName: recipientName.trim(),
          shippingPhone: shippingPhone.trim(),
          shippingAddress: shippingAddress.trim(),
          shippingNote: shippingNote.trim() || undefined,
          saveAsDefault,
        },
      );

      const parsedExpiry = res.data.expiresAt
        ? Date.parse(res.data.expiresAt)
        : Number.NaN;
      const targetExpiry = Number.isFinite(parsedExpiry)
        ? parsedExpiry
        : Date.now() + DEFAULT_HOLD_MS;

      setExpiresAtMs(targetExpiry);
      setRemainingMs(Math.max(0, targetExpiry - Date.now()));
      setSuccessOrder(res.data);
      onSuccess(res.data);
    } catch (err: unknown) {
      const apiErr = err as {
        response?: { data?: { message?: string | string[] } };
      };
      const rawMsg = apiErr.response?.data?.message;
      const msg = Array.isArray(rawMsg)
        ? rawMsg.join(', ')
        : rawMsg ||
          'Không thể xác nhận chốt đơn. Sản phẩm có thể đã hết hàng!';
      setErrorMessage(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const isExpired = remainingMs <= 0;
  const countdownText = formatCountdownMMSS(remainingMs);

  return (
    <Dialog
      open={open}
      onClose={submitting ? undefined : onClose}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle
        sx={{
          pb: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
          <ShoppingBagOutlinedIcon color="primary" />
          <Typography component="div" variant="h6" sx={{ fontWeight: 800 }}>
            Xác nhận Chốt Đơn
          </Typography>
        </Stack>
        <Chip
          label={product.sku}
          color="primary"
          variant="outlined"
          size="small"
          sx={{ fontWeight: 800, flexShrink: 0 }}
        />
      </DialogTitle>

      <DialogContent
        dividers
        sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}
      >
        {successOrder ? (
          <Box
            sx={{
              py: 1.5,
              textAlign: 'center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 1.5,
            }}
          >
            <CheckCircleOutlinedIcon color="success" sx={{ fontSize: 52 }} />
            <Typography
              component="div"
              variant="h6"
              sx={{ fontWeight: 800, color: 'success.main' }}
            >
              Chốt Đơn Thành Công!
            </Typography>
            <Typography component="div" variant="body2" color="text.secondary">
              Đơn hàng <strong>#{successOrder.id.slice(0, 8)}</strong> đã được
              tạo. Mã thanh toán VietQR đã được gửi tự động vào Hộp thư của bạn!
            </Typography>

            <Alert
              severity={isExpired ? 'error' : 'warning'}
              sx={{ width: '100%', textAlign: 'left', borderRadius: 2 }}
            >
              {isExpired ? (
                <>
                  Đã hết thời gian giữ hàng (
                  <Box
                    component="strong"
                    sx={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {countdownText}
                  </Box>
                  ). Nếu bạn chưa thanh toán, đơn hàng có thể đã tự động hủy và
                  hoàn lại kho.
                </>
              ) : (
                <>
                  Còn lại{' '}
                  <Box
                    component="strong"
                    sx={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {countdownText}
                  </Box>{' '}
                  để thanh toán — quá hạn chưa thanh toán, đơn hàng sẽ tự động
                  hủy và hoàn lại kho.
                </>
              )}
            </Alert>

            {successOrder.payment?.qrUrl && (
              <Box
                component="img"
                src={successOrder.payment.qrUrl}
                alt="Mã thanh toán VietQR payOS"
                sx={{
                  width: '100%',
                  maxWidth: 210,
                  height: 'auto',
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: 'divider',
                  p: 1,
                  bgcolor: '#FFFFFF',
                }}
              />
            )}

            {successOrder.payment?.checkoutUrl && (
              <Button
                component="a"
                href={successOrder.payment.checkoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="contained"
                color="error"
                endIcon={<OpenInNewRoundedIcon fontSize="small" />}
                sx={{ fontWeight: 700, minHeight: 44, px: 3 }}
              >
                Thanh toán ngay qua payOS
              </Button>
            )}
          </Box>
        ) : (
          <>
            {errorMessage && (
              <Alert severity="error" onClose={() => setErrorMessage('')}>
                {errorMessage}
              </Alert>
            )}

            {/* Tóm tắt sản phẩm đang chốt & bộ chọn số lượng */}
            <Box
              sx={{
                p: 1.5,
                bgcolor: surfaceTokens.pageBg,
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 2,
              }}
            >
              <Stack
                direction="row"
                spacing={1.5}
                sx={{ justifyContent: 'space-between', alignItems: 'flex-start' }}
              >
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography
                    component="div"
                    variant="subtitle2"
                    sx={{ fontWeight: 700 }}
                    title={product.name}
                    noWrap
                  >
                    {product.name}
                  </Typography>
                  <Typography
                    component="div"
                    variant="caption"
                    color="text.secondary"
                  >
                    Mã SKU: <strong>{product.sku}</strong> · Còn lại:{' '}
                    {product.stock} cái
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'right', flexShrink: 0 }}>
                  <Typography
                    component="div"
                    variant="subtitle1"
                    sx={{
                      fontWeight: 800,
                      color: 'error.main',
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {totalPrice.toLocaleString('vi-VN')} đ
                  </Typography>
                  {clampedQuantity > 1 && (
                    <Typography
                      component="div"
                      variant="caption"
                      color="text.secondary"
                      sx={{ fontVariantNumeric: 'tabular-nums' }}
                    >
                      {product.price.toLocaleString('vi-VN')} đ ×{' '}
                      {clampedQuantity}
                    </Typography>
                  )}
                </Box>
              </Stack>

              <Stack
                direction="row"
                sx={{
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  mt: 1.25,
                  pt: 1.25,
                  borderTop: '1px dashed',
                  borderColor: 'divider',
                }}
              >
                <Typography
                  variant="body2"
                  sx={{ fontWeight: 600, color: 'text.secondary' }}
                >
                  Số lượng đặt mua
                </Typography>

                <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                  <IconButton
                    aria-label="Giảm số lượng"
                    disabled={clampedQuantity <= 1 || submitting}
                    onClick={() =>
                      setQuantity((prev) => Math.max(1, prev - 1))
                    }
                    sx={{
                      width: 44,
                      height: 44,
                      minWidth: 44,
                      minHeight: 44,
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: 2,
                      bgcolor: 'background.paper',
                    }}
                  >
                    <RemoveRoundedIcon fontSize="small" />
                  </IconButton>

                  <Typography
                    variant="subtitle1"
                    sx={{
                      minWidth: 32,
                      textAlign: 'center',
                      fontWeight: 800,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {clampedQuantity}
                  </Typography>

                  <IconButton
                    aria-label="Tăng số lượng"
                    disabled={clampedQuantity >= maxQuantity || submitting}
                    onClick={() =>
                      setQuantity((prev) => Math.min(maxQuantity, prev + 1))
                    }
                    sx={{
                      width: 44,
                      height: 44,
                      minWidth: 44,
                      minHeight: 44,
                      border: '1px solid',
                      borderColor: 'divider',
                      borderRadius: 2,
                      bgcolor: 'background.paper',
                    }}
                  >
                    <AddRoundedIcon fontSize="small" />
                  </IconButton>
                </Stack>
              </Stack>
            </Box>

            <Divider>
              <Typography
                component="div"
                variant="caption"
                sx={{ color: 'text.secondary', fontWeight: 600 }}
              >
                THÔNG TIN GIAO HÀNG
              </Typography>
            </Divider>

            <TextField
              label="Họ và tên người nhận"
              required
              fullWidth
              size="small"
              value={recipientName}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setRecipientName(e.target.value)
              }
              placeholder="VD: Nguyễn Văn A"
            />

            <TextField
              label="Số điện thoại nhận hàng"
              required
              fullWidth
              size="small"
              type="tel"
              value={shippingPhone}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setShippingPhone(e.target.value)
              }
              placeholder="VD: 0912345678"
            />

            <TextField
              label="Địa chỉ giao hàng chi tiết"
              required
              fullWidth
              multiline
              rows={2}
              size="small"
              value={shippingAddress}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setShippingAddress(e.target.value)
              }
              placeholder="VD: Số 12, Đường Nguyễn Văn Bảo, Phường 4, Gò Vấp, TP.HCM"
            />

            <TextField
              label="Ghi chú đơn hàng (Tùy chọn)"
              fullWidth
              size="small"
              value={shippingNote}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                setShippingNote(e.target.value)
              }
              placeholder="VD: Giao giờ hành chính, gọi trước khi giao"
            />

            <FormControlLabel
              control={
                <Checkbox
                  checked={saveAsDefault}
                  onChange={(e) => setSaveAsDefault(e.target.checked)}
                  color="primary"
                  size="small"
                />
              }
              label={
                <Typography
                  component="span"
                  variant="body2"
                  sx={{ color: 'text.secondary' }}
                >
                  Lưu làm thông tin giao hàng mặc định cho các lần mua sau
                </Typography>
              }
            />
          </>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
        {successOrder ? (
          <Stack
            direction={{ xs: 'column-reverse', sm: 'row' }}
            spacing={1}
            sx={{ width: '100%' }}
          >
            {onOpenInbox && (
              <Button
                variant="outlined"
                color="primary"
                fullWidth
                startIcon={<InboxOutlinedIcon fontSize="small" />}
                onClick={() => {
                  onClose();
                  onOpenInbox();
                }}
                sx={{ fontWeight: 700 }}
              >
                Mở Hộp thư
              </Button>
            )}
            <Button
              variant="contained"
              color="primary"
              fullWidth
              onClick={onClose}
              sx={{ fontWeight: 700 }}
            >
              Đã hiểu, quay lại Live
            </Button>
          </Stack>
        ) : (
          <>
            <Button onClick={onClose} disabled={submitting} color="inherit">
              Hủy
            </Button>
            <Button
              variant="contained"
              color="error"
              onClick={handleConfirm}
              disabled={submitting}
              sx={{ px: 3, fontWeight: 700 }}
            >
              {submitting ? (
                <CircularProgress size={24} color="inherit" />
              ) : (
                'Xác nhận Chốt Đơn'
              )}
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
};
