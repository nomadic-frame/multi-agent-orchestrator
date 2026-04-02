"""Configuration settings for the orchestrator."""

from pydantic_settings import BaseSettings
from typing import List, Optional


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # Server
    port: int = 8000
    host: str = "0.0.0.0"
    environment: str = "development"
    log_level: str = "info"
    
    # Database
    database_url: str = "postgresql://postgres:postgres@localhost:5432/orchestrator"
    
    # Redis
    redis_url: str = "redis://localhost:6379"
    
    # Retry configuration
    max_retries: int = 6
    retry_backoff_base: float = 1.0
    retry_backoff_multiplier: float = 2.0
    retry_max_delay: float = 32.0
    
    # Failure detection
    infinite_loop_threshold: int = 50  # tasks in 5 minutes
    cascade_failure_threshold: int = 5  # agents in 30 seconds
    auto_correction_limit: int = 3  # per 10 minutes
    
    # Load balancer
    default_agent_capacity: int = 5
    default_queue_size: int = 1000
    
    # Webhook for human escalation
    escalation_webhook_url: Optional[str] = None
    
    class Config:
        env_prefix = ""
        case_sensitive = False


settings = Settings()