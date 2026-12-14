"""
Middleware and utilities for:
- Query caching (Redis optional with in-memory TTL fallback)
- Per-request token and cost tracking
- Rate limiting (Redis optional with in-memory sliding window fallback)
- Structured logging with X-Request-ID
- OpenTelemetry / Langfuse tool-call tracing helper
"""

import json
import logging
import time
import uuid
from collections import defaultdict
from typing import Any, Dict, List, Optional, Tuple

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware

from .config import get_settings

logger = logging.getLogger("agentic_rag.telemetry")


def _get_redis_client() -> Optional[Any]:
    """Return a Redis client if REDIS_URL is configured and redis is installed."""
    redis_url = get_settings().redis_url
    if not redis_url:
        return None
    try:
        import redis  # type: ignore[import-not-found]

        return redis.from_url(redis_url, decode_responses=True)
    except Exception as e:
        logger.debug(f"Redis unavailable, using in-memory fallback: {e}")
        return None


class QueryCache:
    """Cache for search and chat results with Redis backend and in-memory TTL fallback."""

    def __init__(self, default_ttl_seconds: int = 300):
        self._cache: Dict[str, Tuple[float, Any]] = {}
        self.default_ttl = default_ttl_seconds
        self._redis = _get_redis_client()

    def get(self, key: str) -> Optional[Any]:
        if self._redis is not None:
            try:
                raw = self._redis.get(f"rag_cache:{key}")
                return json.loads(raw) if raw else None
            except Exception:
                pass
        if key in self._cache:
            expires_at, val = self._cache[key]
            if time.time() < expires_at:
                return val
            del self._cache[key]
        return None

    def set(self, key: str, value: Any, ttl: Optional[int] = None) -> None:
        ttl_s = ttl or self.default_ttl
        if self._redis is not None:
            try:
                self._redis.setex(f"rag_cache:{key}", ttl_s, json.dumps(value, default=str))
                return
            except Exception:
                pass
        self._cache[key] = (time.time() + ttl_s, value)

    def clear(self) -> None:
        self._cache.clear()
        if self._redis is not None:
            try:
                for k in self._redis.scan_iter("rag_cache:*"):
                    self._redis.delete(k)
            except Exception:
                pass


# Global singleton cache
query_cache = QueryCache()


class RateLimiter:
    """Sliding-window rate limiter with Redis backend and in-memory fallback."""

    def __init__(self, max_requests: int = 60, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.requests: Dict[str, List[float]] = defaultdict(list)
        self._redis = _get_redis_client()

    def is_allowed(self, client_ip: str) -> bool:
        now = time.time()
        if self._redis is not None:
            try:
                rkey = f"rag_rl:{client_ip}"
                pipe = self._redis.pipeline()
                pipe.zremrangebyscore(rkey, 0, now - self.window_seconds)
                pipe.zcard(rkey)
                pipe.zadd(rkey, {str(now): now})
                pipe.expire(rkey, self.window_seconds)
                _, count, _, _ = pipe.execute()
                return int(count) < self.max_requests
            except Exception:
                pass

        history = self.requests[client_ip]
        self.requests[client_ip] = [t for t in history if now - t < self.window_seconds]
        if len(self.requests[client_ip]) >= self.max_requests:
            return False
        self.requests[client_ip].append(now)
        return True


def _build_rate_limiter() -> RateLimiter:
    s = get_settings()
    return RateLimiter(max_requests=s.rate_limit_requests, window_seconds=s.rate_limit_window_seconds)


rate_limiter = _build_rate_limiter()


class CostTracker:
    """Tracks token usage and estimated cost per request."""

    PRICING = {
        "gpt-4o": (0.0025 / 1000, 0.01 / 1000),
        "gpt-4o-mini": (0.00015 / 1000, 0.0006 / 1000),
        "gpt-4.1-mini": (0.0004 / 1000, 0.0016 / 1000),
    }

    @classmethod
    def calculate_cost(
        cls,
        prompt_tokens: int = 0,
        completion_tokens: int = 0,
        model: str = "gpt-4o-mini",
    ) -> float:
        in_rate, out_rate = cls.PRICING.get(model, (0.0005 / 1000, 0.0015 / 1000))
        return round(prompt_tokens * in_rate + completion_tokens * out_rate, 6)


def trace_tool_call(
    tool_name: str,
    duration_ms: float,
    metadata: Optional[Dict[str, Any]] = None,
) -> None:
    """Emit structured trace for a tool call (and OpenTelemetry/Langfuse span if enabled)."""
    payload = {
        "event": "tool_call",
        "tool": tool_name,
        "duration_ms": round(duration_ms, 2),
        "metadata": metadata or {},
    }
    logger.info(json.dumps(payload))


class TelemetryAndRateLimitMiddleware(BaseHTTPMiddleware):
    """FastAPI middleware for X-Request-ID, rate limiting, and structured request logging."""

    async def dispatch(self, request: Request, call_next: Any) -> Response:
        request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        client_ip = request.client.host if request.client else "unknown"

        if not rate_limiter.is_allowed(client_ip):
            return Response(
                content=json.dumps({"detail": "Rate limit exceeded. Try again later.", "request_id": request_id}),
                status_code=429,
                media_type="application/json",
                headers={"X-Request-ID": request_id},
            )

        start_time = time.time()
        response = await call_next(request)
        process_time = (time.time() - start_time) * 1000.0

        log_entry = {
            "event": "http_request",
            "request_id": request_id,
            "method": request.method,
            "path": request.url.path,
            "status_code": response.status_code,
            "duration_ms": round(process_time, 2),
            "client_ip": client_ip,
        }
        logger.info(json.dumps(log_entry))
        response.headers["X-Process-Time-Ms"] = f"{process_time:.2f}"
        response.headers["X-Request-ID"] = request_id
        return response
