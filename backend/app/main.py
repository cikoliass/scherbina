from __future__ import annotations
import os
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, Header, HTTPException, Query, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from .models import FullCourseData
from .yandex import yandex_service

app = FastAPI(
    title="Physics 10-4 Grade & Debt Tracker API",
    description="Real-Time tracker for physics grades, debts, practicums, and homework parsed from Yandex.Disk",
    version="1.0.0",
)

# Enable CORS for frontend clients (GitHub Pages, localhost, Vercel, etc.)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["ETag", "Last-Modified", "X-Cache-Status", "X-File-Modified"],
)


@app.get("/api/health")
async def health_check():
    return {"status": "ok", "service": "physics-10-4-tracker"}


@app.get("/api/status")
async def get_sync_status():
    """Quick metadata and cache status check without downloading Excel."""
    return yandex_service.get_status_info()


@app.get("/api/data")
async def get_course_data(
    response: Response,
    force: bool = Query(False, description="Force re-download and re-parse even if MD5 unchanged"),
    if_none_match: Optional[str] = Header(None, description="Client ETag for 304 Not Modified"),
):
    """
    Returns full physics course data.
    If client provides matching If-None-Match header and MD5 hasn't changed, returns 304 Not Modified.
    """
    try:
        data_dict, was_updated, etag = await yandex_service.fetch_and_parse(force=force)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Failed to fetch or parse course data: {str(e)}",
        )

    # Set caching and metadata response headers
    response.headers["ETag"] = etag
    response.headers["Cache-Control"] = "public, max-age=15, stale-while-revalidate=30"
    response.headers["X-Cache-Status"] = "MISS" if was_updated else "HIT"
    if data_dict.get("last_modified"):
        response.headers["X-File-Modified"] = str(data_dict["last_modified"])

    # 304 Not Modified evaluation
    if not force and if_none_match:
        # Strip weak tag prefix for comparison if needed
        clean_client_etag = if_none_match.strip().strip('"').replace("W/", "")
        clean_current_etag = etag.strip().strip('"').replace("W/", "")
        if clean_client_etag == clean_current_etag:
            return Response(
                status_code=status.HTTP_304_NOT_MODIFIED,
                headers={
                    "ETag": etag,
                    "Cache-Control": "public, max-age=15, stale-while-revalidate=30",
                    "X-Cache-Status": "HIT-304",
                },
            )

    return data_dict


@app.post("/api/refresh")
async def force_refresh():
    """Forces an immediate re-fetch from Yandex.Disk."""
    try:
        data_dict, was_updated, etag = await yandex_service.fetch_and_parse(force=True)
        return {
            "status": "refreshed",
            "updated": was_updated,
            "md5": data_dict.get("md5"),
            "modified": data_dict.get("last_modified"),
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Refresh failed: {str(e)}",
        )


# Serve built frontend static files if available
FRONTEND_DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIST), html=True), name="static")
