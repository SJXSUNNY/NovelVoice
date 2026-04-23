from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    # TTS Service Configuration
    TTS_HOST: str = "127.0.0.1"
    TTS_PORT: int = 5000
    TTS_MODEL_PATH: str = "./models"
    TTS_VOICE_ID: str = "default"

    # GPU Configuration
    CUDA_DEVICE: str = "cuda:0"
    USE_FLOAT16: bool = True

    # Bearer Token for authentication
    BEARER_TOKEN: str = "dev-token-change-in-production"

    # LLM Configuration (for analysis service)
    LLM_BASE_URL: str = "http://192.168.x.x:8080"
    LLM_API_KEY: str = ""
    LLM_MODEL: str = "local-model"

    # Logging
    LOG_LEVEL: str = "INFO"

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


@lru_cache()
def get_settings() -> Settings:
    return Settings()
