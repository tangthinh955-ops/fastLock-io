import React, { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Container,
  FormControl,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Snackbar,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import type { SelectChangeEvent } from '@mui/material';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import CloseOutlinedIcon from '@mui/icons-material/CloseOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import PersonAddAlt1OutlinedIcon from '@mui/icons-material/PersonAddAlt1Outlined';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import RefreshOutlinedIcon from '@mui/icons-material/RefreshOutlined';
import SearchOutlinedIcon from '@mui/icons-material/SearchOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import { AdminDeleteUserDialog } from '../../components/admin/AdminDeleteUserDialog';
import { AdminUserFormModal } from '../../components/admin/AdminUserFormModal';
import { AdminUserList } from '../../components/admin/AdminUserList';
import { useAuth } from '../../context/AuthContext';
import {
  useAdminUsers,
  type AdminRole,
  type AdminUser,
  type CreateAdminUserPayload,
  type UpdateAdminUserPayload,
} from '../../hooks/useAdminUsers';
import { surfaceTokens } from '../../theme';

interface ToastState {
  open: boolean;
  message: string;
  severity: 'success' | 'error';
}

interface KpiCardConfig {
  key: '' | AdminRole;
  label: string;
  count: number;
  icon: React.ReactNode;
  accentColor: string;
  softBg: string;
  borderColor: string;
}

export const AdminDashboard: React.FC = () => {
  const { user: currentUser } = useAuth();
  const {
    users,
    totalUsers,
    roleCounts,
    page,
    rowsPerPage,
    search,
    roleFilter,
    loading,
    error,
    setPage,
    setRowsPerPage,
    setSearch,
    setRoleFilter,
    clearFilters,
    refresh,
    createUser,
    updateUser,
    deleteUser,
  } = useAdminUsers();

  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [deletingUser, setDeletingUser] = useState<AdminUser | null>(null);
  const [toast, setToast] = useState<ToastState>({
    open: false,
    message: '',
    severity: 'success',
  });

  const hasActiveFilter = Boolean(search.trim() || roleFilter);

  const showToast = (message: string, severity: 'success' | 'error' = 'success') => {
    setToast({ open: true, message, severity });
  };

  const handleCloseToast = () => {
    setToast((prev) => ({ ...prev, open: false }));
  };

  const handleOpenCreate = () => {
    setEditingUser(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (targetUser: AdminUser) => {
    setEditingUser(targetUser);
    setFormOpen(true);
  };

  const handleCloseForm = () => {
    setFormOpen(false);
    setEditingUser(null);
  };

  const handleSubmitForm = async (
    payload: CreateAdminUserPayload | UpdateAdminUserPayload,
  ) => {
    if (editingUser) {
      await updateUser(editingUser.id, payload as UpdateAdminUserPayload);
      handleCloseForm();
      showToast('Đã cập nhật thông tin tài khoản');
      return;
    }

    await createUser(payload as CreateAdminUserPayload);
    handleCloseForm();
    showToast('Đã tạo tài khoản thành công');
  };

  const handleOpenDelete = (targetUser: AdminUser) => {
    setDeletingUser(targetUser);
  };

  const handleCloseDelete = () => {
    setDeletingUser(null);
  };

  const handleConfirmDelete = async (id: string) => {
    await deleteUser(id);
    setDeletingUser(null);
    showToast('Đã xóa tài khoản');
  };

  const handleChangePage = (_event: unknown, newPage: number) => {
    setPage(newPage);
  };

  const handleChangeRowsPerPage = (event: React.ChangeEvent<HTMLInputElement>) => {
    setRowsPerPage(parseInt(event.target.value, 10));
  };

  const handleRoleSelectChange = (event: SelectChangeEvent) => {
    setRoleFilter(event.target.value as '' | AdminRole);
  };

  const handleToggleKpiRole = (targetRole: '' | AdminRole) => {
    if (targetRole === '') {
      setRoleFilter('');
      return;
    }
    setRoleFilter(roleFilter === targetRole ? '' : targetRole);
  };

  const kpiCards: KpiCardConfig[] = [
    {
      key: '',
      label: 'Tổng tài khoản',
      count: roleCounts.total,
      icon: <GroupOutlinedIcon fontSize="small" />,
      accentColor: surfaceTokens.textPrimary,
      softBg: surfaceTokens.mutedBg,
      borderColor: surfaceTokens.borderStrong,
    },
    {
      key: 'ADMIN',
      label: 'Admin',
      count: roleCounts.ADMIN,
      icon: <AdminPanelSettingsOutlinedIcon fontSize="small" />,
      accentColor: surfaceTokens.liveRedText,
      softBg: surfaceTokens.liveRedSoft,
      borderColor: surfaceTokens.liveRedBorder,
    },
    {
      key: 'SELLER',
      label: 'Seller',
      count: roleCounts.SELLER,
      icon: <StorefrontOutlinedIcon fontSize="small" />,
      accentColor: surfaceTokens.primaryMain,
      softBg: surfaceTokens.primarySoft,
      borderColor: surfaceTokens.primaryBorder,
    },
    {
      key: 'BUYER',
      label: 'Buyer',
      count: roleCounts.BUYER,
      icon: <PersonOutlinedIcon fontSize="small" />,
      accentColor: surfaceTokens.successText,
      softBg: surfaceTokens.successSoft,
      borderColor: surfaceTokens.successBorder,
    },
  ];

  const isEditingLastAdmin = Boolean(
    editingUser && editingUser.role === 'ADMIN' && roleCounts.ADMIN <= 1,
  );
  const isDeletingSelf = Boolean(
    deletingUser && currentUser?.id && deletingUser.id === currentUser.id,
  );
  const isDeletingLastAdmin = Boolean(
    deletingUser && deletingUser.role === 'ADMIN' && roleCounts.ADMIN <= 1,
  );

  return (
    <Box
      sx={{
        minHeight: { xs: 'calc(100dvh - 56px)', md: 'calc(100dvh - 64px)' },
        bgcolor: 'background.default',
        py: { xs: 2.5, md: 4 },
      }}
    >
      <Container maxWidth="xl" sx={{ px: { xs: 1.5, sm: 3 } }}>
        {/* Header Section */}
        <Paper
          variant="outlined"
          sx={{
            p: { xs: 2, sm: 3 },
            mb: 2.5,
            borderRadius: 3,
            bgcolor: 'background.paper',
            borderColor: surfaceTokens.borderSubtle,
            display: 'flex',
            flexDirection: { xs: 'column', sm: 'row' },
            alignItems: { xs: 'stretch', sm: 'center' },
            justifyContent: 'space-between',
            gap: 2,
          }}
        >
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'flex-start', minWidth: 0 }}>
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: 2.5,
                bgcolor: surfaceTokens.primarySoft,
                color: 'primary.main',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <AdminPanelSettingsOutlinedIcon />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="h5"
                sx={{
                  fontWeight: 800,
                  color: 'text.primary',
                  fontSize: { xs: '1.25rem', sm: '1.5rem' },
                  mb: 0.5,
                }}
              >
                Quản lý người dùng
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Tạo mới, chỉnh sửa, phân quyền và kiểm soát dữ liệu tài khoản trên LiveOrder
              </Typography>
            </Box>
          </Stack>

          <Button
            variant="contained"
            color="primary"
            startIcon={<PersonAddAlt1OutlinedIcon />}
            onClick={handleOpenCreate}
            sx={{
              minHeight: 44,
              px: 2.5,
              fontWeight: 700,
              flexShrink: 0,
              alignSelf: { xs: 'stretch', sm: 'center' },
            }}
          >
            Thêm tài khoản
          </Button>
        </Paper>

        {/* Role KPI Summary Cards */}
        <Grid container spacing={1.5} sx={{ mb: 2.5 }}>
          {kpiCards.map((card) => {
            const isActive = roleFilter === card.key;
            return (
              <Grid key={card.label} size={{ xs: 6, md: 3 }} sx={{ display: 'flex' }}>
                <ButtonBase
                  onClick={() => handleToggleKpiRole(card.key)}
                  aria-pressed={isActive}
                  sx={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    textAlign: 'left',
                    borderRadius: 3,
                  }}
                >
                  <Paper
                    variant="outlined"
                    sx={{
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      p: { xs: 1.5, sm: 2.25 },
                      borderRadius: 3,
                      bgcolor: isActive ? card.softBg : 'background.paper',
                      borderColor: isActive ? card.borderColor : surfaceTokens.borderSubtle,
                      boxShadow: isActive ? `inset 0 0 0 1px ${card.borderColor}` : 'none',
                      transition: 'background-color 150ms ease, border-color 150ms ease',
                      '&:hover': {
                        borderColor: card.borderColor,
                        bgcolor: isActive ? card.softBg : surfaceTokens.pageBg,
                      },
                    }}
                  >
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: 'flex-start', justifyContent: 'space-between', mb: 1 }}
                    >
                      <Typography
                        variant="caption"
                        sx={{
                          fontWeight: 700,
                          color: isActive ? card.accentColor : 'text.secondary',
                          fontSize: { xs: '0.75rem', sm: '0.8125rem' },
                          lineHeight: 1.3,
                          minWidth: 0,
                        }}
                      >
                        {card.label}
                      </Typography>
                      <Box
                        sx={{
                          width: 32,
                          height: 32,
                          borderRadius: 2,
                          bgcolor: isActive ? surfaceTokens.cardBg : card.softBg,
                          color: card.accentColor,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        {card.icon}
                      </Box>
                    </Stack>
                    <Typography
                      variant="h5"
                      sx={{
                        fontWeight: 800,
                        color: 'text.primary',
                        fontVariantNumeric: 'tabular-nums',
                        fontSize: { xs: '1.375rem', sm: '1.625rem' },
                        lineHeight: 1.2,
                      }}
                    >
                      {card.count.toLocaleString('vi-VN')}
                    </Typography>
                  </Paper>
                </ButtonBase>
              </Grid>
            );
          })}
        </Grid>

        {/* Search & Filter Toolbar */}
        <Paper
          variant="outlined"
          sx={{
            p: { xs: 1.5, sm: 2 },
            mb: 2,
            borderRadius: 3,
            bgcolor: 'background.paper',
            borderColor: surfaceTokens.borderSubtle,
          }}
        >
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={1.25}
            sx={{ alignItems: { xs: 'stretch', md: 'center' } }}
          >
            <TextField
              fullWidth
              size="small"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm theo tên hoặc email..."
              sx={{
                '& .MuiInputBase-root': {
                  minHeight: { xs: 44, md: 40 },
                },
              }}
              slotProps={{
                htmlInput: {
                  'aria-label': 'Tìm theo tên hoặc email',
                },
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchOutlinedIcon
                        fontSize="small"
                        sx={{ color: surfaceTokens.textMuted }}
                      />
                    </InputAdornment>
                  ),
                  endAdornment: search ? (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        edge="end"
                        onClick={() => setSearch('')}
                        aria-label="Xóa từ khóa tìm kiếm"
                        sx={{ minWidth: 32, minHeight: 32 }}
                      >
                        <CloseOutlinedIcon fontSize="small" />
                      </IconButton>
                    </InputAdornment>
                  ) : null,
                },
              }}
            />

            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.25}
              sx={{ alignItems: { xs: 'stretch', sm: 'center' }, flexShrink: 0 }}
            >
              <FormControl
                size="small"
                sx={{
                  minWidth: { xs: '100%', sm: 190 },
                  flex: { sm: 1, md: 'none' },
                  flexShrink: 0,
                  '& .MuiInputBase-root': {
                    minHeight: { xs: 44, md: 40 },
                  },
                }}
              >
                <InputLabel id="admin-role-filter-label">Vai trò</InputLabel>
                <Select
                  labelId="admin-role-filter-label"
                  id="admin-role-filter-select"
                  label="Vai trò"
                  value={roleFilter}
                  onChange={handleRoleSelectChange}
                >
                  <MenuItem value="">Tất cả vai trò</MenuItem>
                  <MenuItem value="ADMIN">Admin</MenuItem>
                  <MenuItem value="SELLER">Seller</MenuItem>
                  <MenuItem value="BUYER">Buyer</MenuItem>
                </Select>
              </FormControl>

              <Stack direction="row" spacing={1} useFlexGap sx={{ flexShrink: 0 }}>
                {hasActiveFilter && (
                  <Button
                    variant="text"
                    color="inherit"
                    onClick={clearFilters}
                    sx={{
                      color: 'text.secondary',
                      px: 1.5,
                      whiteSpace: 'nowrap',
                      flex: { xs: 1, sm: 'none' },
                      minWidth: 0,
                    }}
                  >
                    Xóa lọc
                  </Button>
                )}

                <Tooltip title="Làm mới danh sách" arrow>
                  <Box
                    component="span"
                    sx={{ display: 'flex', flex: { xs: 1, sm: 'none' }, minWidth: 0 }}
                  >
                    <Button
                      variant="outlined"
                      color="inherit"
                      disabled={loading}
                      onClick={() => {
                        void refresh();
                      }}
                      startIcon={<RefreshOutlinedIcon fontSize="small" />}
                      aria-label="Làm mới danh sách"
                      sx={{
                        width: '100%',
                        px: 2,
                        whiteSpace: 'nowrap',
                        borderColor: surfaceTokens.borderStrong,
                        color: 'text.primary',
                      }}
                    >
                      Làm mới
                    </Button>
                  </Box>
                </Tooltip>
              </Stack>
            </Stack>
          </Stack>
        </Paper>

        {error && (
          <Alert
            severity="error"
            sx={{ mb: 2, borderRadius: 2 }}
            action={
              <Button
                color="inherit"
                size="small"
                onClick={() => {
                  void refresh();
                }}
              >
                Thử lại
              </Button>
            }
          >
            {error}
          </Alert>
        )}

        <AdminUserList
          users={users}
          loading={loading}
          page={page}
          rowsPerPage={rowsPerPage}
          totalUsers={totalUsers}
          currentUserId={currentUser?.id}
          adminCount={roleCounts.ADMIN}
          hasActiveFilter={hasActiveFilter}
          onClearFilters={clearFilters}
          onEdit={handleOpenEdit}
          onDelete={handleOpenDelete}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
        />

        <AdminUserFormModal
          open={formOpen}
          user={editingUser}
          currentUserId={currentUser?.id}
          isLastAdmin={isEditingLastAdmin}
          onClose={handleCloseForm}
          onSubmit={handleSubmitForm}
        />

        <AdminDeleteUserDialog
          open={Boolean(deletingUser)}
          user={deletingUser}
          isSelf={isDeletingSelf}
          isLastAdmin={isDeletingLastAdmin}
          onClose={handleCloseDelete}
          onConfirm={handleConfirmDelete}
        />

        <Snackbar
          open={toast.open}
          autoHideDuration={3500}
          onClose={handleCloseToast}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        >
          <Alert
            onClose={handleCloseToast}
            severity={toast.severity}
            variant="filled"
            sx={{ width: '100%', borderRadius: 2, fontWeight: 600 }}
          >
            {toast.message}
          </Alert>
        </Snackbar>
      </Container>
    </Box>
  );
};
