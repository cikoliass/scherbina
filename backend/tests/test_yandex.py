import asyncio
from unittest.mock import AsyncMock, patch, MagicMock
from backend.app.yandex import YandexDiskService


def test_key_normalization():
    service = YandexDiskService("ya-disk-public://my-test-key-123==")
    assert service._normalize_key("ya-disk-public://my-test-key-123==") == "my-test-key-123=="
    assert service._normalize_key("raw-key-456") == "raw-key-456"


def test_cache_hit_logic():
    async def _test():
        service = YandexDiskService("sample-key")
        fake_dict = {"md5": "abc12345", "last_modified": "2026-11-13T10:00:00Z", "students": []}
        service._cached_dict = fake_dict
        service._cached_data = MagicMock()
        service._cached_md5 = "abc12345"
        service._cached_modified = "2026-11-13T10:00:00Z"

        # Mock get_resource_meta returning same MD5
        with patch.object(service, "get_resource_meta", new_callable=AsyncMock) as mock_meta:
            mock_meta.return_value = {
                "name": "2026-2027 - Физика - 10-4.xlsx",
                "md5": "abc12345",
                "modified": "2026-11-13T10:00:00Z",
                "file": "https://downloader.disk.yandex.ru/test",
            }
            data, updated, etag = await service.fetch_and_parse(force=False)
            assert not updated
            assert etag == 'W/"abc12345"'
            assert data["md5"] == "abc12345"
            assert mock_meta.called

    asyncio.run(_test())


def test_error_fallback_to_cache():
    async def _test():
        service = YandexDiskService("sample-key")
        fake_dict = {"md5": "abc12345", "cached": True}
        service._cached_dict = fake_dict
        service._cached_md5 = "abc12345"

        with patch.object(service, "get_resource_meta", new_callable=AsyncMock) as mock_meta:
            mock_meta.side_effect = Exception("Yandex Disk network timeout")
            data, updated, etag = await service.fetch_and_parse(force=False)
            assert not updated
            assert data == fake_dict

    asyncio.run(_test())
