import { useState, useEffect, useCallback, useRef } from 'react';
import { FullCourseData } from '../types';
import { courseDataService } from '../services/api';
import fallbackSnapshot from '../data/fallbackData.json';

const POLLING_INTERVAL_MS = 30000; // 30 seconds

export function useCourseSync() {
  const [data, setData] = useState<FullCourseData>(fallbackSnapshot as unknown as FullCourseData);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [lastChecked, setLastChecked] = useState<Date | null>(new Date());
  const [remoteModified, setRemoteModified] = useState<string | null>(
    (fallbackSnapshot as unknown as FullCourseData).last_modified || null
  );
  const [secondsAgo, setSecondsAgo] = useState<number>(0);
  const [isLiveOnline, setIsLiveOnline] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const lastCheckedRef = useRef<Date | null>(lastChecked);
  lastCheckedRef.current = lastChecked;

  const performFetch = useCallback(async (force: boolean = false) => {
    if (force) {
      setIsRefreshing(true);
    }
    setError(null);
    try {
      const res = await courseDataService.fetchData(force);
      setData(res.data);
      const now = courseDataService.getLastChecked() || new Date();
      setLastChecked(now);
      setRemoteModified(courseDataService.getRemoteModified());
      setSecondsAgo(0);
      setIsLiveOnline(true);
    } catch (err: any) {
      setError(err?.message || 'Ошибка обновления');
      setIsLiveOnline(false);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  // Polling & Visibility handling
  useEffect(() => {
    performFetch(false);

    let intervalId: any = null;

    const startPolling = () => {
      if (intervalId) clearInterval(intervalId);
      intervalId = setInterval(() => {
        if (document.visibilityState === 'visible') {
          performFetch(false);
        }
      }, POLLING_INTERVAL_MS);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        const last = lastCheckedRef.current;
        const now = Date.now();
        if (!last || now - last.getTime() >= POLLING_INTERVAL_MS) {
          performFetch(false);
        }
        startPolling();
      } else {
        if (intervalId) clearInterval(intervalId);
      }
    };

    startPolling();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (intervalId) clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [performFetch]);

  // Tick timer for "seconds ago" display
  useEffect(() => {
    const timer = setInterval(() => {
      if (lastCheckedRef.current) {
        const elapsed = Math.floor((Date.now() - lastCheckedRef.current.getTime()) / 1000);
        setSecondsAgo(Math.max(0, elapsed));
      }
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const refreshNow = useCallback(() => {
    return performFetch(true);
  }, [performFetch]);

  return {
    data,
    isLoading,
    isRefreshing,
    lastChecked,
    remoteModified,
    secondsAgo,
    isLiveOnline,
    error,
    refreshNow,
  };
}
