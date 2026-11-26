import fallbackSnapshot from '../data/fallbackData.json';
import { FullCourseData } from '../types';

export interface SyncState {
  data: FullCourseData;
  isLoading: boolean;
  isRefreshing: boolean;
  lastChecked: Date | null;
  remoteModified: string | null;
  etag: string | null;
  error: string | null;
  isLive: boolean;
}

const API_URL_KEY = 'physics_tracker_api_url';
const CACHED_DATA_KEY = 'physics_tracker_cached_data_v2';
const YANDEX_PUBLIC_KEY =
  'VESG9vwXX67+Wqh1qqbTNbp6eouoOD2Ktk/BhLbJ9oohFg9lIrgzKr8TmDuWrMduq/J6bpmRyOJonT3VoXnDag==';
const YANDEX_META_URL = `https://cloud-api.yandex.net/v1/disk/public/resources?public_key=${encodeURIComponent(
  YANDEX_PUBLIC_KEY
)}`;

interface YandexMetaResponse {
  name?: string;
  modified?: string;
  md5?: string;
  file?: string;
}

function loadInitialData(): FullCourseData {
  const fallback = fallbackSnapshot as unknown as FullCourseData;
  try {
    const raw = localStorage.getItem(CACHED_DATA_KEY);
    if (!raw) return fallback;
    const cached = JSON.parse(raw) as FullCourseData;
    if (!cached || !Array.isArray(cached.students) || cached.students.length === 0) {
      return fallback;
    }
    const cachedTime = cached.last_modified ? Date.parse(cached.last_modified) : 0;
    const fallbackTime = fallback.last_modified ? Date.parse(fallback.last_modified) : 0;
    if (fallbackTime > cachedTime) {
      return fallback;
    }
    return cached;
  } catch {
    return fallback;
  }
}

function persistCachedData(data: FullCourseData): void {
  try {
    localStorage.setItem(CACHED_DATA_KEY, JSON.stringify(data));
  } catch {
    // Ignore localStorage quota errors
  }
}

export const getCustomApiUrl = (): string => {
  return localStorage.getItem(API_URL_KEY) || '';
};

export const setCustomApiUrl = (url: string) => {
  if (url) {
    localStorage.setItem(API_URL_KEY, url.trim().replace(/\/+$/, ''));
  } else {
    localStorage.removeItem(API_URL_KEY);
  }
};

const isLocalHostEnv = (): boolean => {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
};

export class CourseDataService {
  private currentEtag: string | null = null;
  private currentData: FullCourseData = loadInitialData();
  private remoteModified: string | null = this.currentData.last_modified || null;
  private lastChecked: Date | null = null;
  private backendAvailable: boolean | null = null;

  private async fetchYandexMeta(): Promise<YandexMetaResponse> {
    // Plain GET without custom headers avoids CORS preflight issues against Yandex Disk API,
    // which responds with `cache-control: no-cache`.
    const res = await fetch(YANDEX_META_URL, { referrerPolicy: 'no-referrer' });
    if (!res.ok) {
      throw new Error(`Yandex API HTTP ${res.status}`);
    }
    return (await res.json()) as YandexMetaResponse;
  }

  private async syncDirectlyFromYandex(
    force: boolean
  ): Promise<{ data: FullCourseData; updated: boolean }> {
    const meta = await this.fetchYandexMeta();
    this.lastChecked = new Date();

    const remoteMd5 = meta.md5 || null;
    const remoteMod = meta.modified || null;
    const downloadUrl = meta.file;
    const fileName = meta.name || this.currentData.file_name;

    if (remoteMod) {
      this.remoteModified = remoteMod;
    }

    const md5Matches = Boolean(
      remoteMd5 && this.currentData.md5 && remoteMd5 === this.currentData.md5
    );

    // If MD5 hasn't changed and not forced, return instantly without re-downloading 792 KB
    if (!force && md5Matches) {
      if (remoteMod && remoteMod !== this.currentData.last_modified) {
        this.currentData = {
          ...this.currentData,
          last_modified: remoteMod,
        };
        persistCachedData(this.currentData);
      }
      return { data: this.currentData, updated: false };
    }

    if (!downloadUrl) {
      throw new Error('Ссылка на скачивание файла не получена от Яндекс.Диска');
    }

    // Omitting Referer prevents Yandex downloader from returning 403 cross-site anti-hotlink
    const dlResp = await fetch(downloadUrl, { referrerPolicy: 'no-referrer' });
    if (!dlResp.ok) {
      throw new Error(`Ошибка загрузки .xlsx: HTTP ${dlResp.status}`);
    }
    const arrayBuffer = await dlResp.arrayBuffer();

    const { parsePhysicsWorkbookBuffer } = await import('./excelParser');
    const parsedData = parsePhysicsWorkbookBuffer(arrayBuffer, {
      md5: remoteMd5,
      lastModified: remoteMod,
      fileName,
    });

    this.currentData = parsedData;
    this.remoteModified = parsedData.last_modified || remoteMod;
    if (remoteMd5) {
      this.currentEtag = `W/"${remoteMd5}"`;
    }
    persistCachedData(parsedData);

    return { data: parsedData, updated: true };
  }

  public async fetchData(force: boolean = false): Promise<{ data: FullCourseData; updated: boolean }> {
    const customApi = getCustomApiUrl();
    const shouldTryBackend =
      Boolean(customApi) || (isLocalHostEnv() && this.backendAvailable !== false);

    if (shouldTryBackend) {
      const url = `${customApi}/api/data${force ? '?force=true' : ''}`;
      const headers: Record<string, string> = {
        Accept: 'application/json',
      };
      if (!force && this.currentEtag) {
        headers['If-None-Match'] = this.currentEtag;
      }

      try {
        const response = await fetch(url, { method: 'GET', headers });
        this.lastChecked = new Date();

        if (response.status === 304) {
          this.backendAvailable = true;
          return { data: this.currentData, updated: false };
        }

        if (!response.ok) {
          if (response.status === 404 && !customApi) {
            this.backendAvailable = false;
          }
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        this.backendAvailable = true;
        const etagHeader = response.headers.get('ETag');
        if (etagHeader) this.currentEtag = etagHeader;

        const modifiedHeader = response.headers.get('X-File-Modified');
        if (modifiedHeader) this.remoteModified = modifiedHeader;

        const freshData: FullCourseData = await response.json();
        this.currentData = freshData;
        if (freshData.last_modified) {
          this.remoteModified = freshData.last_modified;
        }
        persistCachedData(freshData);

        return { data: freshData, updated: true };
      } catch (err) {
        if (customApi) {
          throw err;
        }
        // Fallback seamlessly to direct Yandex Disk browser sync
        this.backendAvailable = false;
      }
    }

    return await this.syncDirectlyFromYandex(force);
  }

  public getCurrentData(): FullCourseData {
    return this.currentData;
  }

  public getLastChecked(): Date | null {
    return this.lastChecked;
  }

  public getRemoteModified(): string | null {
    return this.remoteModified;
  }

  public getEtag(): string | null {
    return this.currentEtag;
  }
}

export const courseDataService = new CourseDataService();
