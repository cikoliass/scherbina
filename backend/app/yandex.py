from __future__ import annotations
import asyncio
import io
import json
import logging
import urllib.parse
from datetime import datetime, timezone
from typing import Any, Dict, Optional, Tuple

import httpx

from .config import (
    DEFAULT_PUBLIC_KEY,
    LOCAL_SAMPLE_FALLBACK,
    REQUEST_TIMEOUT,
    YANDEX_API_URL,
    YANDEX_PUBLIC_KEY,
)
from .models import FullCourseData
from .parser import parse_physics_workbook

logger = logging.getLogger("scherbina.yandex")
logging.basicConfig(level=logging.INFO)


class YandexDiskService:
    def __init__(self, public_key: str = YANDEX_PUBLIC_KEY):
        self.public_key = public_key
        self._cached_data: Optional[FullCourseData] = None
        self._cached_dict: Optional[Dict[str, Any]] = None
        self._cached_md5: Optional[str] = None
        self._cached_modified: Optional[str] = None
        self._last_checked_at: Optional[str] = None
        self._lock = asyncio.Lock()

    def _normalize_key(self, key: str) -> str:
        s = key.strip()
        if s.startswith("ya-disk-public://"):
            return s.replace("ya-disk-public://", "", 1)
        return s

    async def get_resource_meta(self, client: httpx.AsyncClient) -> Dict[str, Any]:
        """Fetch metadata from Yandex Disk Public API."""
        clean_key = self._normalize_key(self.public_key)
        encoded_key = urllib.parse.quote(clean_key, safe="")
        url = f"{YANDEX_API_URL}?public_key={encoded_key}"
        
        headers = {
            "User-Agent": "PhysicsTracker/1.0 (Mozilla/5.0)",
            "Accept": "application/json",
        }
        
        resp = await client.get(url, headers=headers, timeout=REQUEST_TIMEOUT)
        resp.raise_for_status()
        return resp.json()

    async def fetch_and_parse(self, force: bool = False) -> Tuple[Dict[str, Any], bool, str]:
        """
        Main method to retrieve physics course data.
        Returns:
            (data_dict, was_updated: bool, etag: str)
        """
        async with self._lock:
            now_iso = datetime.now(timezone.utc).isoformat()
            meta: Optional[Dict[str, Any]] = None
            remote_md5: Optional[str] = None
            remote_modified: Optional[str] = None
            download_url: Optional[str] = None
            file_name: str = "2026-2027 - Физика - 10-4.xlsx"

            # 1. Attempt to fetch remote metadata
            try:
                async with httpx.AsyncClient() as client:
                    meta = await self.get_resource_meta(client)
                    remote_md5 = meta.get("md5")
                    remote_modified = meta.get("modified")
                    download_url = meta.get("file")
                    if meta.get("name"):
                        file_name = meta.get("name")
                    self._last_checked_at = now_iso
            except Exception as e:
                logger.warning(f"Could not fetch metadata from Yandex.Disk: {e}")
                # If we have cache, serve it
                if self._cached_dict is not None:
                    logger.info("Serving existing in-memory cache due to metadata fetch error")
                    etag = f'W/"{self._cached_md5 or "cached"}"'
                    return self._cached_dict, False, etag
                # If no cache yet, try local fallback sample.xlsx
                try:
                    logger.info(f"Loading fallback from local {LOCAL_SAMPLE_FALLBACK}")
                    parsed = parse_physics_workbook(LOCAL_SAMPLE_FALLBACK, md5="local_fallback", last_modified=now_iso)
                    self._cached_data = parsed
                    self._cached_dict = parsed.model_dump()
                    self._cached_md5 = "local_fallback"
                    self._cached_modified = now_iso
                    return self._cached_dict, True, 'W/"local_fallback"'
                except Exception as fallback_err:
                    logger.error(f"Fallback to local sample also failed: {fallback_err}")
                    raise RuntimeError(f"Yandex.Disk unavailable and no local data found: {e}")

            # 2. Check if cache is still valid
            if (
                not force
                and self._cached_data is not None
                and self._cached_md5 == remote_md5
                and remote_md5 is not None
            ):
                logger.info(f"Cache HIT (md5 match: {remote_md5}). Returning cached JSON instantly.")
                etag = f'W/"{self._cached_md5}"'
                return self._cached_dict, False, etag

            # 3. MD5 changed or forced -> download fresh .xlsx and parse in-memory
            logger.info(f"Cache MISS or forced (Remote MD5: {remote_md5}, Cached MD5: {self._cached_md5}). Downloading .xlsx...")
            if not download_url:
                raise ValueError("Download URL not provided in Yandex.Disk metadata")

            try:
                async with httpx.AsyncClient() as client:
                    download_resp = await client.get(download_url, timeout=REQUEST_TIMEOUT * 2, follow_redirects=True)
                    download_resp.raise_for_status()
                    file_bytes = download_resp.content

                # Parse in-memory via BytesIO
                file_obj = io.BytesIO(file_bytes)
                parsed_data = parse_physics_workbook(file_obj, md5=remote_md5, last_modified=remote_modified)
                parsed_data.file_name = file_name

                # Update in-memory cache
                self._cached_data = parsed_data
                self._cached_dict = parsed_data.model_dump()
                self._cached_md5 = remote_md5
                self._cached_modified = remote_modified

                etag = f'W/"{remote_md5}"'
                logger.info(f"Successfully downloaded, parsed and cached workbook. MD5={remote_md5}")
                return self._cached_dict, True, etag
            except Exception as e:
                logger.error(f"Error downloading or parsing Excel file: {e}")
                if self._cached_dict is not None:
                    logger.info("Serving stale cache after failed download/parse")
                    return self._cached_dict, False, f'W/"{self._cached_md5}"'
                raise

    def get_status_info(self) -> Dict[str, Any]:
        """Returns service status and sync metadata."""
        return {
            "status": "ok",
            "has_cache": self._cached_dict is not None,
            "cached_md5": self._cached_md5,
            "cached_modified": self._cached_modified,
            "last_checked_at": self._last_checked_at,
            "students_count": len(self._cached_data.students) if self._cached_data else 0,
            "total_debts": self._cached_data.stats.total_active_debts if self._cached_data else 0,
        }


# Global singleton instance
yandex_service = YandexDiskService()
