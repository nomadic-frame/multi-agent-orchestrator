"""Pydantic models for Agent, Task, and Message entities."""

from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime
from enum import Enum
import uuid


class AgentStatus(str, Enum):
    IDLE = "idle"
    BUSY = "busy"
    ERROR = "error"
    OFFLINE = "offline"
    RESTARTING = "restarting"


class TaskStatus(str, Enum):
    PENDING = "pending"
    ASSIGNED = "assigned"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    CANCELLED = "cancelled"
    DLQ = "dlq"


class CostTier(str, Enum):
    CHEAP = "cheap"
    PREMIUM = "premium"
    AUTO = "auto"


class AgentBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=255)
    skills: List[str] = Field(default_factory=list)
    cost_tier: CostTier = CostTier.AUTO
    max_concurrent_tasks: int = Field(default=5, ge=1, le=100)


class AgentCreate(AgentBase):
    pass


class AgentUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    skills: Optional[List[str]] = None
    cost_tier: Optional[CostTier] = None
    max_concurrent_tasks: Optional[int] = Field(None, ge=1, le=100)
    status: Optional[AgentStatus] = None


class Agent(AgentBase):
    id: uuid.UUID
    status: AgentStatus = AgentStatus.IDLE
    current_tasks: int = 0
    total_tasks: int = 0
    failed_tasks: int = 0
    last_heartbeat: Optional[datetime] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class TaskBase(BaseModel):
    payload: Dict[str, Any] = Field(default_factory=dict)
    priority: int = Field(default=5, ge=1, le=10)
    skill_tags: List[str] = Field(default_factory=list)
    cost_preference: CostTier = CostTier.AUTO


class TaskCreate(TaskBase):
    pass


class Task(TaskBase):
    id: uuid.UUID
    agent_id: Optional[uuid.UUID] = None
    status: TaskStatus = TaskStatus.PENDING
    result: Optional[Dict[str, Any]] = None
    retry_count: int = 0
    max_retries: int = 6
    error_message: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class MessageBase(BaseModel):
    sender_id: Optional[uuid.UUID] = None
    recipient_id: Optional[uuid.UUID] = None
    stream_name: str = Field(..., min_length=1)
    payload: Dict[str, Any] = Field(default_factory=dict)


class MessageCreate(MessageBase):
    pass


class Message(MessageBase):
    id: uuid.UUID
    acked: bool = False
    ack_deadline: Optional[datetime] = None
    delivery_attempts: int = 0
    max_delivery_attempts: int = 3
    created_at: datetime
    delivered_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class HealthStatus(BaseModel):
    status: str
    version: str
    environment: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)


class QueueMetrics(BaseModel):
    total_tasks: int
    pending_tasks: int
    running_tasks: int
    failed_tasks: int
    dlq_tasks: int
    avg_wait_time_ms: float
    avg_processing_time_ms: float