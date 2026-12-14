"""
Centralized application configuration using pydantic-settings.
"""

from functools import lru_cache
from typing import List, Optional

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables / .env."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Server & CORS
    app_env: str = Field(default="development")
    app_port: int = Field(default=8058)
    log_level: str = Field(default="INFO")
    cors_origins: List[str] = Field(
        default_factory=lambda: ["http://localhost:3000", "http://localhost:5173"]
    )

    # Security
    api_key: Optional[str] = Field(default=None, description="Optional API key for write endpoints")

    # Databases & Cache
    database_url: Optional[str] = Field(default=None)
    neo4j_uri: str = Field(default="bolt://localhost:7687")
    neo4j_user: str = Field(default="neo4j")
    neo4j_password: Optional[str] = Field(default=None)
    redis_url: Optional[str] = Field(default=None)

    # Upload validation
    max_upload_bytes: int = Field(default=10 * 1024 * 1024, description="10 MB default")
    allowed_extensions: List[str] = Field(
        default_factory=lambda: [".md", ".txt", ".pdf", ".json"]
    )
    allowed_mime_types: List[str] = Field(
        default_factory=lambda: [
            "text/markdown",
            "text/plain",
            "application/pdf",
            "application/json",
            "application/octet-stream",
        ]
    )

    # Retrieval & Reranking
    enable_reranker: bool = Field(default=False)
    reranker_model: str = Field(default="BAAI/bge-reranker-base")
    default_alpha: float = Field(default=0.5, ge=0.0, le=1.0)

    # Rate Limiting
    rate_limit_requests: int = Field(default=60)
    rate_limit_window_seconds: int = Field(default=60)

    # Observability
    otel_enabled: bool = Field(default=False)
    langfuse_enabled: bool = Field(default=False)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached Settings instance."""
    return Settings()
