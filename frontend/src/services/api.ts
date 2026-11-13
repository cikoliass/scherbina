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

// LocalStorage key for custom API endpoint if user wants to point to another backend
const API_URL_KEY = 'physics_tracker_api_url';
const YANDEX_PUBLIC_KEY =
  'VESG9vwXX67+Wqh1qqbTNbp6eouoOD2Ktk/BhLbJ9oohFg9lIrgzKr8TmDuWrMduq/J6bpmRyOJonT3VoXnDag==';
const YANDEX_META_URL = `https://cloud-api.yandex.net/v1/disk/public/resources?public_key=${encodeURIComponent(
  YANDEX_PUBLIC_KEY
)}`;

async function checkYandexLiveMeta(): Promise<{ modified?: string; md5?: string } | null> {
  try {
    const res = await fetch(YANDEX_META_URL, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    });
    if (res.ok) {
      const json = await res.json();
      return {
        modified: json.modified,
        md5: json.md5,
      };
    }
  } catch (e) {
    console.warn('Direct Yandex Disk metadata check failed:', e);
  }
  return null;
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

const resolveApiBase = (): string => {
  const custom = getCustomApiUrl();
  if (custom) return custom;
  // If Vite dev server or standard same-origin backend
  return '';
};

export class CourseDataService {
  private currentEtag: string | null = null;
  private currentData: FullCourseData = fallbackSnapshot as unknown as FullCourseData;
  private remoteModified: string | null = (fallbackSnapshot as unknown as FullCourseData).last_modified || null;
  private lastChecked: Date | null = null;

  public async fetchData(force: boolean = false): Promise<{ data: FullCourseData; updated: boolean }> {
    const apiBase = resolveApiBase();
    const url = `${apiBase}/api/data${force ? '?force=true' : ''}`;

    const headers: Record<string, string> = {
      'Accept': 'application/json',
    };

    if (!force && this.currentEtag) {
      headers['If-None-Match'] = this.currentEtag;
    }

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers,
      });

      this.lastChecked = new Date();

      // Check 304 Not Modified
      if (response.status === 304) {
        return { data: this.currentData, updated: false };
      }

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const etagHeader = response.headers.get('ETag');
      if (etagHeader) {
        this.currentEtag = etagHeader;
      }

      const modifiedHeader = response.headers.get('X-File-Modified');
      if (modifiedHeader) {
        this.remoteModified = modifiedHeader;
      }

      const freshData: FullCourseData = await response.json();
      this.currentData = freshData;
      if (freshData.last_modified) {
        this.remoteModified = freshData.last_modified;
      }

      return { data: freshData, updated: true };
    } catch (err: any) {
      // Backend unavailable (e.g. static hosting on GitHub Pages)
      // Check Yandex Disk API directly via CORS to get live modification timestamp
      const liveMeta = await checkYandexLiveMeta();
      if (liveMeta?.modified) {
        this.remoteModified = liveMeta.modified;
        this.currentData = {
          ...this.currentData,
          last_modified: liveMeta.modified,
          md5: liveMeta.md5 || this.currentData.md5,
        };
      }
      this.lastChecked = new Date();
      return { data: this.currentData, updated: false };
    }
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
