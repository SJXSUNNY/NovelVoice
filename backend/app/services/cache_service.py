from datetime import datetime, timedelta
from typing import Optional
import hashlib
import json
import structlog

logger = structlog.get_logger(__name__)

CACHE_TTL_DAYS = 7


class CacheService:
    def __init__(self):
        self._cache: dict[str, dict] = {}

    def compute_hash(self, content: str) -> str:
        return hashlib.sha256(content.encode('utf-8')).hexdigest()

    def get(self, content: str) -> Optional[list[dict]]:
        content_hash = self.compute_hash(content)
        cached = self._cache.get(content_hash)

        if not cached:
            return None

        expires_at = datetime.fromisoformat(cached['expires_at'])
        if datetime.now() > expires_at:
            del self._cache[content_hash]
            logger.info("Cache expired and removed", hash=content_hash[:16])
            return None

        logger.info("Cache hit", hash=content_hash[:16])
        return cached['data']

    def set(self, content: str, data: list[dict]) -> None:
        content_hash = self.compute_hash(content)
        expires_at = datetime.now() + timedelta(days=CACHE_TTL_DAYS)

        self._cache[content_hash] = {
            'data': data,
            'created_at': datetime.now().isoformat(),
            'expires_at': expires_at.isoformat(),
        }

        logger.info("Cache stored", hash=content_hash[:16], ttl_days=CACHE_TTL_DAYS)

    def clear_expired(self) -> int:
        now = datetime.now()
        expired_keys = [
            k for k, v in self._cache.items()
            if datetime.fromisoformat(v['expires_at']) < now
        ]

        for key in expired_keys:
            del self._cache[key]

        if expired_keys:
            logger.info("Cleared expired cache entries", count=len(expired_keys))

        return len(expired_keys)

    def clear_all(self) -> None:
        self._cache.clear()
        logger.info("All cache cleared")


cache_service = CacheService()
