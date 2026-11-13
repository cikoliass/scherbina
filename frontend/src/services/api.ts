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
      console.warn('Backend fetch failed, using available data:', err.message);
      // If we already have current data, return it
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
