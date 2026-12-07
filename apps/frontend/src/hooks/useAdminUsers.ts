import { useCallback, useEffect, useRef, useState } from 'react';
import apiClient from '../api/client';

export type AdminRole = 'ADMIN' | 'SELLER' | 'BUYER';

export interface AdminUserCounts {
  products: number;
  livestreams: number;
  orders: number;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  createdAt: string;
  _count?: AdminUserCounts;
}

export interface AdminRoleCounts {
  total: number;
  ADMIN: number;
  SELLER: number;
  BUYER: number;
}

export interface CreateAdminUserPayload {
  name: string;
  email: string;
  password: string;
  role: AdminRole;
}

export interface UpdateAdminUserPayload {
  name?: string;
  email?: string;
  role?: AdminRole;
  password?: string;
}

interface AdminUsersResponse {
  data: AdminUser[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
  roleCounts?: AdminRoleCounts;
}

const DEFAULT_ROLE_COUNTS: AdminRoleCounts = {
  total: 0,
  ADMIN: 0,
  SELLER: 0,
  BUYER: 0,
};

const SEARCH_DEBOUNCE_MS = 300;

export function extractApiErrorMessage(err: unknown, fallback: string): string {
  const axiosLike = err as {
    isAxiosError?: boolean;
    response?: { data?: { message?: string | string[] } };
  };
  const serverMessage = axiosLike?.response?.data?.message;

  if (Array.isArray(serverMessage)) {
    const joined = serverMessage
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean)
      .join('. ');
    if (joined) {
      return joined;
    }
  }

  if (typeof serverMessage === 'string' && serverMessage.trim().length > 0) {
    return serverMessage.trim();
  }

  if (!axiosLike?.isAxiosError && !axiosLike?.response && err instanceof Error) {
    const trimmed = err.message.trim();
    if (trimmed) {
      return trimmed;
    }
  }

  return fallback;
}

export function useAdminUsers() {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [roleCounts, setRoleCounts] = useState<AdminRoleCounts>(DEFAULT_ROLE_COUNTS);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [search, setSearchState] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilterState] = useState<'' | AdminRole>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const requestIdRef = useRef(0);
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const fetchUsers = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);

    try {
      const params: Record<string, string | number> = {
        page: page + 1,
        limit: rowsPerPage,
      };
      if (debouncedSearch) {
        params.search = debouncedSearch;
      }
      if (roleFilter) {
        params.role = roleFilter;
      }

      const response = await apiClient.get<AdminUsersResponse>('/users', { params });
      if (requestId !== requestIdRef.current) {
        return;
      }

      const nextUsers = Array.isArray(response.data?.data) ? response.data.data : [];
      const nextTotal = response.data?.meta?.total ?? 0;

      setUsers(nextUsers);
      setTotalUsers(nextTotal);
      setRoleCounts(
        response.data?.roleCounts ?? {
          ...DEFAULT_ROLE_COUNTS,
          total: nextTotal,
        },
      );
    } catch (err: unknown) {
      if (requestId !== requestIdRef.current) {
        return;
      }
      setError(
        extractApiErrorMessage(err, 'Không thể tải danh sách người dùng. Vui lòng thử lại.'),
      );
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [page, rowsPerPage, debouncedSearch, roleFilter]);

  useEffect(() => {
    void fetchUsers();
    return () => {
      requestIdRef.current += 1;
    };
  }, [fetchUsers]);

  const setSearch = useCallback((value: string) => {
    setSearchState(value);
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    const trimmed = value.trim();
    if (!trimmed) {
      setDebouncedSearch('');
      setPage(0);
      return;
    }

    debounceTimerRef.current = setTimeout(() => {
      setDebouncedSearch(trimmed);
      setPage(0);
      debounceTimerRef.current = null;
    }, SEARCH_DEBOUNCE_MS);
  }, []);

  const setRoleFilter = useCallback((nextRole: '' | AdminRole) => {
    setRoleFilterState(nextRole);
    setPage(0);
  }, []);

  const setRowsPerPageAndReset = useCallback((nextRowsPerPage: number) => {
    setRowsPerPage(nextRowsPerPage);
    setPage(0);
  }, []);

  const clearFilters = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setSearchState('');
    setDebouncedSearch('');
    setRoleFilterState('');
    setPage(0);
  }, []);

  const refresh = useCallback(async () => {
    await fetchUsers();
  }, [fetchUsers]);

  const createUser = useCallback(
    async (payload: CreateAdminUserPayload): Promise<AdminUser> => {
      try {
        const response = await apiClient.post<AdminUser>('/users', {
          name: payload.name.trim(),
          email: payload.email.trim(),
          password: payload.password,
          role: payload.role,
        });
        await fetchUsers();
        return response.data;
      } catch (err: unknown) {
        throw new Error(
          extractApiErrorMessage(err, 'Không thể tạo tài khoản. Vui lòng thử lại.'),
        );
      }
    },
    [fetchUsers],
  );

  const updateUser = useCallback(
    async (id: string, payload: UpdateAdminUserPayload): Promise<AdminUser> => {
      try {
        const body: UpdateAdminUserPayload = {};
        if (payload.name !== undefined) {
          body.name = payload.name.trim();
        }
        if (payload.email !== undefined) {
          body.email = payload.email.trim();
        }
        if (payload.role !== undefined) {
          body.role = payload.role;
        }
        if (payload.password !== undefined && payload.password.trim().length > 0) {
          body.password = payload.password;
        }

        const response = await apiClient.patch<AdminUser>(`/users/${id}`, body);
        await fetchUsers();
        return response.data;
      } catch (err: unknown) {
        throw new Error(
          extractApiErrorMessage(err, 'Không thể cập nhật tài khoản. Vui lòng thử lại.'),
        );
      }
    },
    [fetchUsers],
  );

  const deleteUser = useCallback(
    async (id: string): Promise<void> => {
      try {
        await apiClient.delete(`/users/${id}`);
      } catch (err: unknown) {
        throw new Error(
          extractApiErrorMessage(err, 'Không thể xóa tài khoản. Vui lòng thử lại.'),
        );
      }

      if (users.length === 1 && page > 0) {
        setPage((prev) => Math.max(0, prev - 1));
      } else {
        await fetchUsers();
      }
    },
    [fetchUsers, page, users.length],
  );

  return {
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
    setRowsPerPage: setRowsPerPageAndReset,
    setSearch,
    setRoleFilter,
    clearFilters,
    refresh,
    createUser,
    updateUser,
    deleteUser,
  };
}
