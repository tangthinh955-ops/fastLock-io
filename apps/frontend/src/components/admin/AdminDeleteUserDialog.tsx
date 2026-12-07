import React, { useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import { extractApiErrorMessage, type AdminUser } from '../../hooks/useAdminUsers';
import { surfaceTokens } from '../../theme';
import { getRoleMeta } from '../../utils/roleConfig';

interface AdminDeleteUserDialogProps {
  open: boolean;
  user: AdminUser | null;
  isSelf?: boolean;
  isLastAdmin?: boolean;
  onClose: () => void;
  onConfirm: (id: string) => Promise<void>;
}

interface AdminDeleteUserDialogInnerProps {
  user: AdminUser;
  isSelf: boolean;
  isLastAdmin: boolean;
  onClose: () => void;
  onConfirm: (id: string) => Promise<void>;
}

const AdminDeleteUserDialogInner: React.FC<AdminDeleteUserDialogInnerProps> = ({
  user,
  isSelf,
  isLastAdmin,
  onClose,
  onConfirm,
}) => {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const products = user._count?.products ?? 0;
  const livestreams = user._count?.livestreams ?? 0;
  const orders = user._count?.orders ?? 0;
  const hasBusinessData = products > 0 || livestreams > 0 || orders > 0;
  const isBlocked = isSelf || isLastAdmin || hasBusinessData;

  const nonZeroRecords: string[] = [];
  if (products > 0) {
    nonZeroRecords.push(`${products.toLocaleString('vi-VN')} sản phẩm`);
  }
  if (livestreams > 0) {
    nonZeroRecords.push(`${livestreams.toLocaleString('vi-VN')} phiên live`);
  }
  if (orders > 0) {
    nonZeroRecords.push(`${orders.toLocaleString('vi-VN')} đơn hàng`);
  }

  const roleMeta = getRoleMeta(user.role);

  const handleClose = () => {
    if (!deleting) {
      onClose();
    }
  };

  const handleConfirm = async () => {
    if (isBlocked || deleting) {
      return;
    }

    setError(null);
    setDeleting(true);
    try {
      await onConfirm(user.id);
    } catch (err: unknown) {
      setError(
        extractApiErrorMessage(err, 'Không thể xóa tài khoản. Vui lòng thử lại.'),
      );
    } finally {
      setDeleting(false);
    }
  };

  const countItems = [
    { label: 'Sản phẩm', value: products },
    { label: 'Phiên live', value: livestreams },
    { label: 'Đơn hàng', value: orders },
  ];

  return (
    <Dialog
      open
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      slotProps={{
        paper: {
          sx: {
            mx: { xs: 1.5, sm: 3 },
            my: { xs: 1.5, sm: 4 },
            width: { xs: 'calc(100% - 24px)', sm: 'calc(100% - 48px)' },
            maxHeight: { xs: 'calc(100dvh - 24px)', sm: 'calc(100dvh - 64px)' },
            borderRadius: 3,
            overflow: 'hidden',
          },
        },
      }}
    >
      <DialogTitle
        sx={{
          fontWeight: 700,
          borderBottom: 1,
          borderColor: 'divider',
          py: { xs: 1.5, sm: 2 },
          px: { xs: 2, sm: 3 },
          flexShrink: 0,
        }}
      >
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: 2,
                bgcolor: isBlocked ? surfaceTokens.warningSoft : surfaceTokens.liveRedSoft,
                color: isBlocked ? surfaceTokens.warningMain : surfaceTokens.liveRed,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <WarningAmberOutlinedIcon fontSize="small" />
            </Box>
            <Typography variant="h6" sx={{ fontSize: '1.0625rem', fontWeight: 700 }}>
              {isBlocked ? 'Chưa thể xóa tài khoản' : 'Xác nhận xóa tài khoản'}
            </Typography>
          </Stack>

          <IconButton
            onClick={handleClose}
            disabled={deleting}
            size="small"
            aria-label="Đóng hộp thoại"
            sx={{ color: 'text.secondary' }}
          >
            <CloseOutlinedIcon fontSize="small" />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ pt: 2.5, pb: 2.5, px: { xs: 2, sm: 3 }, overflowY: 'auto' }}>
        <Stack spacing={2}>
          {error && (
            <Alert severity="error" sx={{ borderRadius: 2 }}>
              {error}
            </Alert>
          )}

          <Paper
            variant="outlined"
            sx={{
              p: { xs: 1.5, sm: 2 },
              borderRadius: 2.5,
              bgcolor: surfaceTokens.pageBg,
              borderColor: surfaceTokens.borderSubtle,
            }}
          >
            <Stack
              direction="row"
              spacing={1}
              useFlexGap
              sx={{
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                rowGap: 1,
              }}
            >
              <Stack
                direction="row"
                spacing={1.25}
                sx={{ alignItems: 'center', minWidth: 0, flex: '1 1 170px' }}
              >
                <Avatar
                  sx={{
                    width: 40,
                    height: 40,
                    fontWeight: 700,
                    bgcolor: roleMeta.bg,
                    color: roleMeta.color,
                    flexShrink: 0,
                  }}
                >
                  {(user.name || user.email || 'U').charAt(0).toUpperCase()}
                </Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    variant="subtitle2"
                    sx={{ fontWeight: 700, color: 'text.primary', overflowWrap: 'anywhere' }}
                  >
                    {user.name || 'Người dùng ẩn danh'}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ overflowWrap: 'anywhere' }}
                  >
                    {user.email}
                  </Typography>
                </Box>
              </Stack>

              <Chip
                label={roleMeta.label}
                size="small"
                variant="outlined"
                sx={{
                  fontWeight: 700,
                  borderRadius: 1.5,
                  bgcolor: roleMeta.bg,
                  color: roleMeta.color,
                  borderColor: roleMeta.borderColor,
                  flexShrink: 0,
                }}
              />
            </Stack>

            <Divider sx={{ my: 1.5 }} />

            <Stack direction="row" spacing={0.75} useFlexGap sx={{ flexWrap: 'wrap', rowGap: 0.75 }}>
              {countItems.map((item) => (
                <Chip
                  key={item.label}
                  size="small"
                  variant="outlined"
                  label={`${item.label}: ${item.value.toLocaleString('vi-VN')}`}
                  sx={{
                    fontVariantNumeric: 'tabular-nums',
                    fontWeight: item.value > 0 ? 700 : 500,
                    bgcolor: item.value > 0 ? surfaceTokens.warningSoft : surfaceTokens.cardBg,
                    color: item.value > 0 ? surfaceTokens.warningText : surfaceTokens.textMuted,
                    borderColor:
                      item.value > 0 ? surfaceTokens.warningMain : surfaceTokens.borderSubtle,
                  }}
                />
              ))}
            </Stack>
          </Paper>

          {isSelf && (
            <Alert severity="warning" sx={{ borderRadius: 2 }}>
              Bạn không thể tự xóa tài khoản đang đăng nhập của chính mình.
            </Alert>
          )}

          {!isSelf && isLastAdmin && (
            <Alert severity="warning" sx={{ borderRadius: 2 }}>
              Không thể xóa quản trị viên cuối cùng của hệ thống. Hãy cấp quyền ADMIN cho một tài
              khoản khác trước khi thực hiện.
            </Alert>
          )}

          {hasBusinessData && (
            <Alert severity="warning" sx={{ borderRadius: 2 }}>
              Không thể xóa vĩnh viễn vì tài khoản này vẫn còn dữ liệu nghiệp vụ liên quan:{' '}
              <strong>{nonZeroRecords.join(', ')}</strong>. Hệ thống chặn xóa cứng để bảo toàn lịch
              sử giao dịch và dữ liệu livestream.
            </Alert>
          )}

          {!isBlocked && (
            <Alert severity="warning" sx={{ borderRadius: 2 }}>
              Hành động này sẽ <strong>xóa vĩnh viễn</strong> tài khoản và không thể hoàn tác. Các
              dữ liệu phụ trợ liên quan (Knowledge Base, tin nhắn trực tiếp nếu có) cũng sẽ bị xóa.
            </Alert>
          )}
        </Stack>
      </DialogContent>

      <DialogActions
        disableSpacing
        sx={{
          px: { xs: 2, sm: 3 },
          py: { xs: 1.5, sm: 2 },
          borderTop: 1,
          borderColor: 'divider',
          gap: 1,
          flexDirection: { xs: 'column-reverse', sm: 'row' },
          alignItems: { xs: 'stretch', sm: 'center' },
          flexShrink: 0,
        }}
      >
        <Button
          onClick={handleClose}
          disabled={deleting}
          color="inherit"
          sx={{ minHeight: 44, px: 2, width: { xs: '100%', sm: 'auto' } }}
        >
          {isBlocked ? 'Đóng' : 'Hủy'}
        </Button>
        <Button
          onClick={handleConfirm}
          variant="contained"
          color="error"
          disabled={isBlocked || deleting}
          startIcon={
            deleting ? (
              <CircularProgress size={16} color="inherit" />
            ) : (
              <DeleteOutlinedIcon fontSize="small" />
            )
          }
          sx={{ minHeight: 44, px: 2.5, fontWeight: 700, width: { xs: '100%', sm: 'auto' } }}
        >
          Xóa tài khoản
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export const AdminDeleteUserDialog: React.FC<AdminDeleteUserDialogProps> = ({
  open,
  user,
  isSelf = false,
  isLastAdmin = false,
  onClose,
  onConfirm,
}) => {
  if (!open || !user) {
    return null;
  }

  return (
    <AdminDeleteUserDialogInner
      key={user.id}
      user={user}
      isSelf={isSelf}
      isLastAdmin={isLastAdmin}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
};
