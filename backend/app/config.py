"""Application configuration loaded from environment variables."""
from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # App
    APP_NAME: str = "IP-SAKTI Sahayak"
    APP_VERSION: str = "0.1.0"
    DEBUG: bool = False

    # CORS
    ALLOWED_ORIGINS: str = "http://localhost:5173"

    # ChromaDB
    CHROMA_HOST: str = "localhost"
    CHROMA_PORT: int = 8001
    CHROMA_COLLECTION: str = "ip_sakti_docs"

    # Neo4j
    NEO4J_URI: str = "bolt://localhost:7687"
    NEO4J_USER: str = "neo4j"
    NEO4J_PASSWORD: str = "changeme"

    # Ollama
    OLLAMA_BASE_URL: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "qwen3:1.7b"

    # Embeddings
    EMBEDDING_MODEL: str = "intfloat/multilingual-e5-small"

    # Retrieval
    TOP_K: int = 5

    # Admin
    ADMIN_API_KEY: str = "changeme-admin-key"

    # Upload
    MAX_UPLOAD_MB: int = 50
    UPLOAD_DIR: str = "data/sources"


@lru_cache
def get_settings() -> Settings:
    return Settings()
