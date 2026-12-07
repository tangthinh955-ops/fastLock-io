import React, { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormHelperText,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import PersonAddAlt1OutlinedIcon from '@mui/icons-material/PersonAddAlt1Outlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import {
  extractApiErrorMessage,
  type AdminRole,
  type AdminUser,
  type CreateAdminUserPayload,
  type UpdateAdminUserPayload,
} from '../../hooks/useAdminUsers';
import { surfaceTokens } from '../../theme';

interface AdminUserFormModalProps {
  open: boolean;
  user: AdminUser | null;
  currentUserId?: string;
  isLastAdmin?: boolean;
  onClose: () => void;
  onSubmit: (
    payload: CreateAdminUserPayload | UpdateAdminUserPayload,
  ) => Promise<void>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ROLE_OPTIONS: ReadonlyArray<{ value: AdminRole; label: string; description: string }> = [
  { value: 'BUYER', label: 'Buyer', description: 'Người mua — xem live, chốt đơn & nhắn tin' },
  { value: 'SELLER', label: 'Seller', description: 'Người bán — quản lý sản phẩm & livestream' },
  { value: 'ADMIN', label: 'Admin', description: 'Quản trị viên — quản lý toàn bộ tài khoản' },
];

interface AdminUserFormModalInnerProps {
  user: AdminUser | null;
  currentUserId?: string;
  isLastAdmin: boolean;
  onClose: () => void;
  onSubmit: (
    payload: CreateAdminUserPayload | UpdateAdminUserPayload,
  ) => Promise<void>;
}

const AdminUserFormModalInner: React.FC<AdminUserFormModalInnerProps> = ({
  user,
  currentUserId,
  isLastAdmin,
  onClose,
  onSubmit,
}) => {
  const isEdit = Boolean(user);
  const isEditingSelf = Boolean(user && currentUserId && user.id === currentUserId);
  const isRoleLocked = isEditingSelf || isLastAdmin;

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [role, setRole] = useState<AdminRole>(user?.role ?? 'BUYER');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleClose = () => {
    if (!submitting) {
      onClose();
    }
  };

  const handleRoleChange = (event: SelectChangeEvent) => {
    setRole(event.target.value as AdminRole);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) {
      return;
    }

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError('Vui lòng nhập họ và tên.');
      return;
    }

    if (!trimmedEmail) {
      setError('Vui lòng nhập địa chỉ email.');
      return;
    }

    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setError('Địa chỉ email không đúng định dạng.');
      return;
    }

    const trimmedPassword = password.trim();

    if (!isEdit) {
      if (trimmedPassword.length === 0) {
        setError('Vui lòng nhập mật khẩu cho tài khoản mới.');
        return;
      }
      if (trimmedPassword.length < 6) {
        setError('Mật khẩu phải có ít nhất 6 ký tự.');
        return;
      }
    } else if (trimmedPassword.length > 0 && trimmedPassword.length < 6) {
      setError('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }

    setError(null);
    setSubmitting(true);

    try {
      if (isEdit) {
        const payload: UpdateAdminUserPayload = {
          name: trimmedName,
          email: trimmedEmail,
        };
        if (!isRoleLocked) {
          payload.role = role;
        }
        if (trimmedPassword.length > 0) {
          payload.password = trimmedPassword;
        }
        await onSubmit(payload);
      } else {
        const payload: CreateAdminUserPayload = {
          name: trimmedName,
          email: trimmedEmail,
          password: trimmedPassword,
          role,
        };
        await onSubmit(payload);
      }
    } catch (err: unknown) {
      setError(
        extractApiErrorMessage(
          err,
          isEdit
            ? 'Không thể cập nhật tài khoản. Vui lòng thử lại.'
            : 'Không thể tạo tài khoản. Vui lòng thử lại.',
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  let roleHelperText = 'Chọn quyền truy cập phù hợp cho tài khoản này.';
  if (isEditingSelf) {
    roleHelperText = 'Bạn không thể tự thay đổi vai trò của chính mình.';
  } else if (isLastAdmin) {
    roleHelperText = 'Không thể hạ quyền quản trị viên cuối cùng của hệ thống.';
  }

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
                bgcolor: surfaceTokens.primarySoft,
                color: 'primary.main',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              {isEdit ? (
                <EditOutlinedIcon fontSize="small" />
              ) : (
                <PersonAddAlt1OutlinedIcon fontSize="small" />
              )}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="h6" sx={{ fontSize: '1.0625rem', fontWeight: 700, lineHeight: 1.3 }}>
                {isEdit ? 'Cập nhật tài khoản' : 'Thêm tài khoản mới'}
              </Typography>
              {user && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: 'block', fontFamily: 'monospace' }}
                >
                  #{user.id.slice(0, 8)}
                </Typography>
              )}
            </Box>
          </Stack>

          <IconButton
            onClick={handleClose}
            disabled={submitting}
            size="small"
            aria-label="Đóng hộp thoại"
            sx={{ color: 'text.secondary' }}
          >
            <CloseOutlinedIcon fontSize="small" />
          </IconButton>
        </Stack>
      </DialogTitle>

      <Box
        component="form"
        onSubmit={handleSubmit}
        noValidate
        sx={{
          display: 'flex',
          flexDirection: 'column',
          minHeight: 0,
          flex: '1 1 auto',
          overflow: 'hidden',
        }}
      >
        <DialogContent sx={{ pt: 2.5, pb: 2.5, px: { xs: 2, sm: 3 }, overflowY: 'auto' }}>
          {error && (
            <Alert severity="error" sx={{ mb: 2.5, borderRadius: 2 }}>
              {error}
            </Alert>
          )}

          <Stack spacing={2.25}>
            <TextField
              label="Họ và tên"
              fullWidth
              required
              disabled={submitting}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Nguyễn Văn A"
              slotProps={{
                htmlInput: { maxLength: 100 },
              }}
            />

            <TextField
              label="Email"
              type="email"
              fullWidth
              required
              disabled={submitting}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nguoidung@example.com"
              autoComplete="off"
            />

            <FormControl fullWidth disabled={isRoleLocked || submitting}>
              <InputLabel id="admin-user-role-label">Vai trò</InputLabel>
              <Select
                labelId="admin-user-role-label"
                id="admin-user-role-select"
                label="Vai trò"
                value={role}
                onChange={handleRoleChange}
                MenuProps={{
                  slotProps: {
                    paper: {
                      sx: {
                        maxWidth: 'calc(100vw - 32px)',
                      },
                    },
                  },
                }}
                renderValue={(selected) => {
                  const found = ROLE_OPTIONS.find((option) => option.value === selected);
                  return found ? found.label.toUpperCase() : selected;
                }}
              >
                {ROLE_OPTIONS.map((option) => (
                  <MenuItem
                    key={option.value}
                    value={option.value}
                    sx={{ whiteSpace: 'normal', alignItems: 'flex-start', py: 1 }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" sx={{ fontWeight: 700, color: 'text.primary' }}>
                        {option.label.toUpperCase()}
                      </Typography>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: 'block', lineHeight: 1.4, overflowWrap: 'break-word' }}
                      >
                        {option.description}
                      </Typography>
                    </Box>
                  </MenuItem>
                ))}
              </Select>
              <FormHelperText
                sx={{
                  color: isRoleLocked ? surfaceTokens.warningMain : 'text.secondary',
                  fontWeight: isRoleLocked ? 600 : 400,
                }}
              >
                {roleHelperText}
              </FormHelperText>
            </FormControl>

            <TextField
              label={isEdit ? 'Mật khẩu mới (tùy chọn)' : 'Mật khẩu'}
              type={showPassword ? 'text' : 'password'}
              fullWidth
              required={!isEdit}
              disabled={submitting}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder={
                isEdit ? 'Để trống nếu giữ nguyên mật khẩu hiện tại' : 'Tối thiểu 6 ký tự'
              }
              autoComplete="new-password"
              helperText={
                isEdit
                  ? 'Chỉ nhập khi cần đặt lại mật khẩu (tối thiểu 6 ký tự).'
                  : 'Mật khẩu cần tối thiểu 6 ký tự.'
              }
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={() => setShowPassword((prev) => !prev)}
                        disabled={submitting}
                        edge="end"
                        aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                      >
                        {showPassword ? (
                          <VisibilityOffOutlinedIcon fontSize="small" />
                        ) : (
                          <VisibilityOutlinedIcon fontSize="small" />
                        )}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />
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
            disabled={submitting}
            color="inherit"
            sx={{ minHeight: 44, px: 2, width: { xs: '100%', sm: 'auto' } }}
          >
            Hủy
          </Button>
          <Button
            type="submit"
            variant="contained"
            color="primary"
            disabled={submitting}
            startIcon={submitting ? <CircularProgress size={16} color="inherit" /> : null}
            sx={{ minHeight: 44, px: 2.5, fontWeight: 700, width: { xs: '100%', sm: 'auto' } }}
          >
            {isEdit ? 'Lưu thay đổi' : 'Tạo tài khoản'}
          </Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
};

export const AdminUserFormModal: React.FC<AdminUserFormModalProps> = ({
  open,
  user,
  currentUserId,
  isLastAdmin = false,
  onClose,
  onSubmit,
}) => {
  if (!open) {
    return null;
  }

  return (
    <AdminUserFormModalInner
      key={user?.id ?? 'new'}
      user={user}
      currentUserId={currentUserId}
      isLastAdmin={isLastAdmin}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  );
};
