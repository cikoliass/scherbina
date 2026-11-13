import os

# Yandex Disk Public Resource Key
# Supports both ya-disk-public://... and raw key
DEFAULT_PUBLIC_KEY = "VESG9vwXX67+Wqh1qqbTNbp6eouoOD2Ktk/BhLbJ9oohFg9lIrgzKr8TmDuWrMduq/J6bpmRyOJonT3VoXnDag=="

RAW_KEY_ENV = os.getenv("YANDEX_PUBLIC_KEY", DEFAULT_PUBLIC_KEY)
if RAW_KEY_ENV.startswith("ya-disk-public://"):
    YANDEX_PUBLIC_KEY = RAW_KEY_ENV.replace("ya-disk-public://", "", 1)
else:
    YANDEX_PUBLIC_KEY = RAW_KEY_ENV

YANDEX_API_URL = "https://cloud-api.yandex.net/v1/disk/public/resources"
REQUEST_TIMEOUT = int(os.getenv("REQUEST_TIMEOUT", "15"))
POLL_INTERVAL_SECONDS = int(os.getenv("POLL_INTERVAL_SECONDS", "30"))
CACHE_DIR = os.getenv("CACHE_DIR", "cache")
LOCAL_SAMPLE_FALLBACK = os.getenv("LOCAL_SAMPLE_FALLBACK", "sample.xlsx")
