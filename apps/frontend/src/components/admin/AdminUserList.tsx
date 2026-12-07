import React from 'react';
import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  IconButton,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import AdminPanelSettingsOutlinedIcon from '@mui/icons-material/AdminPanelSettingsOutlined';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import EmailOutlinedIcon from '@mui/icons-material/EmailOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import PersonOutlinedIcon from '@mui/icons-material/PersonOutlined';
import SearchOffOutlinedIcon from '@mui/icons-material/SearchOffOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import type { AdminRole, AdminUser } from '../../hooks/useAdminUsers';
import { surfaceTokens } from '../../theme';
import { getRoleMeta } from '../../utils/roleConfig';

export type { AdminUser } from '../../hooks/useAdminUsers';

interface AdminUserListProps {
  users: AdminUser[];
  loading: boolean;
  page: number;
  rowsPerPage: number;
  totalUsers: number;
  currentUserId?: string;
  adminCount?: number;
  hasActiveFilter?: boolean;
  onClearFilters?: () => void;
  onEdit: (user: AdminUser) => void;
  onDelete: (user: AdminUser) => void;
  onPageChange: (_event: unknown, newPage: number) => void;
  onRowsPerPageChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
}

const formatJoinDate = (iso: string) =>
  new Date(iso).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

const renderRoleIcon = (role: AdminRole) => {
  if (role === 'ADMIN') return <AdminPanelSettingsOutlinedIcon fontSize="small" />;
  if (role === 'SELLER') return <StorefrontOutlinedIcon fontSize="small" />;
  return <PersonOutlinedIcon fontSize="small" />;
};

const getUserCounts = (user: AdminUser) => ({
  products: user._count?.products ?? 0,
  livestreams: user._count?.livestreams ?? 0,
  orders: user._count?.orders ?? 0,
});

const getDeleteState = (
  user: AdminUser,
  currentUserId?: string,
  adminCount?: number,
) => {
  const isSelf = Boolean(currentUserId && user.id === currentUserId);
  const isLastAdmin =
    typeof adminCount === 'number' && user.role === 'ADMIN' && adminCount <= 1;
  const counts = getUserCounts(user);
  const hasBusinessData =
    counts.products > 0 || counts.livestreams > 0 || counts.orders > 0;
  const isBlockedNonSelf = !isSelf && (isLastAdmin || hasBusinessData);

  let tooltip = 'Xóa tài khoản';
  if (isSelf) {
    tooltip = 'Không thể tự xóa tài khoản của bạn';
  } else if (isBlockedNonSelf) {
    tooltip = 'Xem lý do chưa thể xóa';
  }

  return { isSelf, isBlockedNonSelf, tooltip };
};

const RoleChip: React.FC<{ role: AdminRole }> = ({ role }) => {
  const meta = getRoleMeta(role);
  return (
    <Chip
      icon={renderRoleIcon(role)}
      label={meta.label}
      size="small"
      variant="outlined"
      sx={{
        fontWeight: 700,
        borderRadius: 1.5,
        px: 0.5,
        bgcolor: meta.bg,
        color: meta.color,
        borderColor: meta.borderColor,
        '& .MuiChip-icon': { color: meta.color },
      }}
    />
  );
};

const UserIdentity: React.FC<{ user: AdminUser; isSelf: boolean }> = ({
  user,
  isSelf,
}) => {
  const roleMeta = getRoleMeta(user.role);
  const avatarBg =
    user.role === 'BUYER' ? surfaceTokens.mutedBg : roleMeta.bg;
  const avatarColor =
    user.role === 'BUYER' ? surfaceTokens.textPrimary : roleMeta.color;

  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', minWidth: 0 }}>
      <Avatar
        sx={{
          bgcolor: avatarBg,
          color: avatarColor,
          fontWeight: 700,
          width: 40,
          height: 40,
          flexShrink: 0,
        }}
      >
        {(user.name || user.email || 'U').charAt(0).toUpperCase()}
      </Avatar>
      <Box sx={{ minWidth: 0 }}>
        <Stack
          direction="row"
          spacing={0.75}
          useFlexGap
          sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.25 }}
        >
          <Typography
            variant="subtitle2"
            sx={{ fontWeight: 700, color: 'text.primary', overflowWrap: 'anywhere' }}
          >
            {user.name || 'Người dùng ẩn danh'}
          </Typography>
          {isSelf && (
            <Chip
              label="Bạn"
              size="small"
              variant="outlined"
              sx={{
                height: 20,
                fontSize: '0.6875rem',
                fontWeight: 700,
                borderRadius: 1,
                bgcolor: surfaceTokens.primarySoft,
                color: surfaceTokens.primaryMain,
                borderColor: surfaceTokens.primaryBorder,
                '& .MuiChip-label': { px: 0.75 },
              }}
            />
          )}
        </Stack>
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{ fontFamily: 'monospace', fontSize: '0.75rem' }}
        >
          #{user.id.substring(0, 8)}
        </Typography>
      </Box>
    </Stack>
  );
};

const UserDataBadges: React.FC<{ user: AdminUser; emptyLabel: string }> = ({
  user,
  emptyLabel,
}) => {
  const { products, livestreams, orders } = getUserCounts(user);
  const badges: string[] = [];

  if (products > 0) {
    badges.push(`${products.toLocaleString('vi-VN')} SP`);
  }
  if (livestreams > 0) {
    badges.push(`${livestreams.toLocaleString('vi-VN')} Live`);
  }
  if (orders > 0) {
    badges.push(`${orders.toLocaleString('vi-VN')} Đơn`);
  }

  if (badges.length === 0) {
    return (
      <Typography variant="caption" sx={{ color: surfaceTokens.textMuted, fontWeight: 500 }}>
        {emptyLabel}
      </Typography>
    );
  }

  return (
    <Stack direction="row" spacing={0.5} useFlexGap sx={{ flexWrap: 'wrap', rowGap: 0.5 }}>
      {badges.map((label) => (
        <Chip
          key={label}
          label={label}
          size="small"
          variant="outlined"
          sx={{
            height: 24,
            fontSize: '0.75rem',
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
            borderRadius: 1.5,
            bgcolor: surfaceTokens.mutedBg,
            color: surfaceTokens.textSecondary,
            borderColor: surfaceTokens.borderSubtle,
            '& .MuiChip-label': { px: 0.875 },
          }}
        />
      ))}
    </Stack>
  );
};

export const AdminUserList: React.FC<AdminUserListProps> = ({
  users,
  loading,
  page,
  rowsPerPage,
  totalUsers,
  currentUserId,
  adminCount,
  hasActiveFilter = false,
  onClearFilters,
  onEdit,
  onDelete,
  onPageChange,
  onRowsPerPageChange,
}) => {
  const isInitialLoading = loading && users.length === 0;
  const isRefreshing = loading && users.length > 0;

  const renderStateContent = () => {
    if (isInitialLoading) {
      return (
        <Stack spacing={1.5} sx={{ py: 7, alignItems: 'center' }}>
          <CircularProgress size={36} />
          <Typography variant="body2" color="text.secondary">
            Đang tải danh sách tài khoản...
          </Typography>
        </Stack>
      );
    }

    if (hasActiveFilter) {
      return (
        <Stack spacing={1.25} sx={{ py: 7, px: 2, textAlign: 'center', alignItems: 'center' }}>
          <SearchOffOutlinedIcon sx={{ fontSize: 40, color: surfaceTokens.textMuted }} />
          <Typography variant="subtitle1" sx={{ fontWeight: 700, color: 'text.primary' }}>
            Không tìm thấy tài khoản phù hợp
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Thử điều chỉnh từ khóa tìm kiếm hoặc chuyển sang bộ lọc vai trò khác.
          </Typography>
          {onClearFilters && (
            <Button
              variant="outlined"
              size="small"
              onClick={onClearFilters}
              sx={{ mt: 0.5, px: 2 }}
            >
              Xóa bộ lọc
            </Button>
          )}
        </Stack>
      );
    }

    return (
      <Stack spacing={1} sx={{ py: 7, px: 2, textAlign: 'center', alignItems: 'center' }}>
        <GroupOutlinedIcon sx={{ fontSize: 40, color: surfaceTokens.textMuted }} />
        <Typography variant="body1" color="text.secondary">
          Chưa có dữ liệu người dùng.
        </Typography>
      </Stack>
    );
  };

  return (
    <Paper
      variant="outlined"
      sx={{
        position: 'relative',
        borderRadius: 3,
        overflow: 'hidden',
        bgcolor: 'background.paper',
        borderColor: surfaceTokens.borderSubtle,
      }}
    >
      {isRefreshing && (
        <LinearProgress
          sx={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            zIndex: 2,
          }}
        />
      )}

      {/* Desktop Table */}
      <Box sx={{ display: { xs: 'none', md: 'block' } }}>
        <TableContainer>
          <Table>
            <TableHead sx={{ bgcolor: surfaceTokens.pageBg }}>
              <TableRow>
                <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.75rem', letterSpacing: '0.03em', whiteSpace: 'nowrap' }}>
                  NGƯỜI DÙNG
                </TableCell>
                <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.75rem', letterSpacing: '0.03em', whiteSpace: 'nowrap' }}>
                  LIÊN HỆ
                </TableCell>
                <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.75rem', letterSpacing: '0.03em', whiteSpace: 'nowrap' }}>
                  VAI TRÒ
                </TableCell>
                <TableCell sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.75rem', letterSpacing: '0.03em', whiteSpace: 'nowrap' }}>
                  DỮ LIỆU
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.75rem', letterSpacing: '0.03em', whiteSpace: 'nowrap' }}>
                  NGÀY THAM GIA
                </TableCell>
                <TableCell align="right" sx={{ fontWeight: 700, color: 'text.secondary', fontSize: '0.75rem', letterSpacing: '0.03em', whiteSpace: 'nowrap' }}>
                  THAO TÁC
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody
              sx={{
                opacity: isRefreshing ? 0.55 : 1,
                transition: 'opacity 150ms ease',
              }}
            >
              {isInitialLoading || users.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6}>{renderStateContent()}</TableCell>
                </TableRow>
              ) : (
                users.map((user) => {
                  const { isSelf, isBlockedNonSelf, tooltip } = getDeleteState(
                    user,
                    currentUserId,
                    adminCount,
                  );

                  return (
                    <TableRow key={user.id} hover>
                      <TableCell>
                        <UserIdentity user={user} isSelf={isSelf} />
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
                          <EmailOutlinedIcon
                            sx={{ fontSize: 17, color: surfaceTokens.textMuted, flexShrink: 0 }}
                          />
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ fontWeight: 500, wordBreak: 'break-word' }}
                          >
                            {user.email}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <RoleChip role={user.role} />
                      </TableCell>
                      <TableCell>
                        <UserDataBadges user={user} emptyLabel="Chưa có" />
                      </TableCell>
                      <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                        <Stack
                          direction="row"
                          spacing={0.75}
                          sx={{ alignItems: 'center', justifyContent: 'flex-end' }}
                        >
                          <CalendarTodayOutlinedIcon
                            sx={{ fontSize: 15, color: surfaceTokens.textMuted, flexShrink: 0 }}
                          />
                          <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{
                              fontWeight: 500,
                              fontVariantNumeric: 'tabular-nums',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {formatJoinDate(user.createdAt)}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell align="right">
                        <Stack
                          direction="row"
                          spacing={0.5}
                          sx={{ justifyContent: 'flex-end', alignItems: 'center' }}
                        >
                          <Tooltip title="Chỉnh sửa tài khoản" arrow>
                            <IconButton
                              size="small"
                              onClick={() => onEdit(user)}
                              aria-label={`Chỉnh sửa ${user.name || user.email}`}
                              sx={{
                                color: 'text.secondary',
                                '&:hover': {
                                  color: 'primary.main',
                                  bgcolor: surfaceTokens.primarySoft,
                                },
                              }}
                            >
                              <EditOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>

                          <Tooltip title={tooltip} arrow>
                            <span>
                              <IconButton
                                size="small"
                                disabled={isSelf}
                                onClick={() => onDelete(user)}
                                aria-label={`Xóa ${user.name || user.email}`}
                                sx={{
                                  color: isBlockedNonSelf
                                    ? surfaceTokens.warningMain
                                    : 'error.main',
                                  '&:hover': {
                                    bgcolor: isBlockedNonSelf
                                      ? surfaceTokens.warningSoft
                                      : surfaceTokens.liveRedSoft,
                                  },
                                }}
                              >
                                <DeleteOutlinedIcon fontSize="small" />
                              </IconButton>
                            </span>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Box>

      {/* Mobile User Cards */}
      <Box
        sx={{
          display: { xs: 'block', md: 'none' },
          p: { xs: 1.25, sm: 2 },
          opacity: isRefreshing ? 0.55 : 1,
          transition: 'opacity 150ms ease',
        }}
      >
        {isInitialLoading || users.length === 0 ? (
          renderStateContent()
        ) : (
          <Stack spacing={1.5}>
            {users.map((user) => {
              const { isSelf, isBlockedNonSelf, tooltip } = getDeleteState(
                user,
                currentUserId,
                adminCount,
              );

              return (
                <Paper
                  key={user.id}
                  variant="outlined"
                  sx={{
                    p: { xs: 1.5, sm: 2 },
                    borderRadius: 2.5,
                    bgcolor: 'background.paper',
                    borderColor: surfaceTokens.borderSubtle,
                  }}
                >
                  <Stack
                    direction="row"
                    spacing={1}
                    useFlexGap
                    sx={{
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      flexWrap: 'wrap',
                      rowGap: 1,
                    }}
                  >
                    <Box sx={{ minWidth: 0, flex: '1 1 165px' }}>
                      <UserIdentity user={user} isSelf={isSelf} />
                    </Box>
                    <Box sx={{ flexShrink: 0 }}>
                      <RoleChip role={user.role} />
                    </Box>
                  </Stack>

                  <Divider sx={{ my: 1.5 }} />

                  <Stack spacing={1}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <EmailOutlinedIcon
                        sx={{ fontSize: 16, color: surfaceTokens.textMuted, flexShrink: 0 }}
                      />
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ overflowWrap: 'anywhere' }}
                      >
                        {user.email}
                      </Typography>
                    </Stack>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <CalendarTodayOutlinedIcon
                        sx={{ fontSize: 16, color: surfaceTokens.textMuted, flexShrink: 0 }}
                      />
                      <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{ fontVariantNumeric: 'tabular-nums' }}
                      >
                        Tham gia: {formatJoinDate(user.createdAt)}
                      </Typography>
                    </Stack>
                    <Stack
                      direction="row"
                      spacing={1}
                      useFlexGap
                      sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}
                    >
                      <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
                        Dữ liệu:
                      </Typography>
                      <UserDataBadges user={user} emptyLabel="Chưa có dữ liệu" />
                    </Stack>
                  </Stack>

                  <Divider sx={{ my: 1.5 }} />

                  <Stack direction="row" spacing={1} useFlexGap>
                    <Button
                      variant="outlined"
                      color="primary"
                      onClick={() => onEdit(user)}
                      startIcon={<EditOutlinedIcon fontSize="small" />}
                      sx={{ flex: 1, minWidth: 0, minHeight: 44 }}
                    >
                      Sửa
                    </Button>
                    <Tooltip title={tooltip} arrow>
                      <Box component="span" sx={{ flex: 1, minWidth: 0, display: 'flex' }}>
                        <Button
                          variant="outlined"
                          color={isBlockedNonSelf ? 'warning' : 'error'}
                          fullWidth
                          disabled={isSelf}
                          onClick={() => onDelete(user)}
                          startIcon={<DeleteOutlinedIcon fontSize="small" />}
                          sx={{ minWidth: 0, minHeight: 44 }}
                        >
                          Xóa
                        </Button>
                      </Box>
                    </Tooltip>
                  </Stack>
                </Paper>
              );
            })}
          </Stack>
        )}
      </Box>

      {/* Pagination */}
      <Box sx={{ borderTop: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={totalUsers}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={onPageChange}
          onRowsPerPageChange={onRowsPerPageChange}
          labelRowsPerPage="Số dòng:"
          labelDisplayedRows={({ from, to, count }) => `${from}–${to} / ${count}`}
          sx={{
            '& .MuiTablePagination-toolbar': {
              flexWrap: 'wrap',
              justifyContent: { xs: 'space-between', sm: 'flex-end' },
              alignItems: 'center',
              rowGap: 0.5,
              columnGap: { xs: 0.75, sm: 1 },
              px: { xs: 1.25, sm: 2 },
              py: 0.75,
              minHeight: 52,
            },
            '& .MuiTablePagination-spacer': {
              display: { xs: 'none', sm: 'block' },
            },
            '& .MuiTablePagination-input': {
              ml: { xs: 0.25, sm: 1 },
              mr: { xs: 'auto', sm: 4 },
            },
            '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows': {
              color: 'text.secondary',
              fontWeight: 600,
              fontVariantNumeric: 'tabular-nums',
              fontSize: { xs: '0.8125rem', sm: '0.875rem' },
              m: 0,
            },
            '& .MuiTablePagination-actions': {
              ml: { xs: 0, sm: 2.5 },
              display: 'flex',
              alignItems: 'center',
            },
            '& .MuiTablePagination-actions button': {
              minWidth: 44,
              minHeight: 44,
            },
          }}
        />
      </Box>
    </Paper>
  );
};
