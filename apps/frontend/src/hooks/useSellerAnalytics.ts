import { useCallback, useEffect, useRef, useState } from 'react';
import axios from 'axios';
import apiClient from '../api/client';
import type {
  AnalyticsRangeDays,
  SellerAnalyticsResponse,
} from '../types/sellerAnalytics';

const DEFAULT_WEEKLY_TARGET = 5_000_000;

interface UseSellerAnalyticsParams {
  sellerId: string;
  enabled: boolean;
}

const getWeeklyTargetStorageKey = (sellerId: string): string =>
  `liveorder_weekly_target_${sellerId}`;

const readWeeklyTarget = (sellerId: string): number => {
  if (typeof window === 'undefined' || !sellerId) {
    return DEFAULT_WEEKLY_TARGET;
  }
  try {
    const raw = window.localStorage.getItem(getWeeklyTargetStorageKey(sellerId));
    if (!raw) return DEFAULT_WEEKLY_TARGET;
    const parsed = Number(raw);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.round(parsed);
    }
    return DEFAULT_WEEKLY_TARGET;
  } catch {
    return DEFAULT_WEEKLY_TARGET;
  }
};

const extractErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError<{ message?: string | string[] }>(error)) {
    const apiMessage = error.response?.data?.message;
    if (Array.isArray(apiMessage) && apiMessage.length > 0) {
      return apiMessage.join(', ');
    }
    if (typeof apiMessage === 'string' && apiMessage.trim()) {
      return apiMessage;
    }
  }
  return 'Không thể tải dữ liệu báo cáo doanh thu. Vui lòng thử lại.';
};

export const useSellerAnalytics = ({
  sellerId,
  enabled,
}: UseSellerAnalyticsParams) => {
  const [days, setDays] = useState<AnalyticsRangeDays>(7);
  const [data, setData] = useState<SellerAnalyticsResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [weeklyTarget, setWeeklyTargetState] = useState<number>(() =>
    readWeeklyTarget(sellerId),
  );
  const requestIdRef = useRef<number>(0);

  useEffect(() => {
    setWeeklyTargetState(readWeeklyTarget(sellerId));
    setData(null);
    setError('');
  }, [sellerId]);

  const setWeeklyTarget = useCallback(
    (nextTarget: number) => {
      if (!Number.isFinite(nextTarget) || nextTarget <= 0) {
        return;
      }
      const rounded = Math.round(nextTarget);
      setWeeklyTargetState(rounded);
      if (typeof window !== 'undefined' && sellerId) {
        try {
          window.localStorage.setItem(
            getWeeklyTargetStorageKey(sellerId),
            String(rounded),
          );
        } catch {
          // Ignore storage quota / privacy mode errors
        }
      }
    },
    [sellerId],
  );

  const loadAnalytics = useCallback(async () => {
    if (!enabled || !sellerId) {
      if (!sellerId) {
        requestIdRef.current += 1;
        setData(null);
        setError('');
        setLoading(false);
      }
      return;
    }

    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError('');

    try {
      const res = await apiClient.get<SellerAnalyticsResponse>(
        '/orders/seller/analytics',
        { params: { days } },
      );
      if (requestId !== requestIdRef.current) return;
      setData(res.data);
    } catch (requestError: unknown) {
      if (requestId !== requestIdRef.current) return;
      setError(extractErrorMessage(requestError));
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [days, enabled, sellerId]);

  useEffect(() => {
    if (!enabled || !sellerId) return;
    void loadAnalytics();
    return () => {
      requestIdRef.current += 1;
    };
  }, [enabled, loadAnalytics, sellerId]);

  const refresh = useCallback(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  return {
    days,
    setDays,
    data,
    loading,
    error,
    weeklyTarget,
    setWeeklyTarget,
    refresh,
  };
};
