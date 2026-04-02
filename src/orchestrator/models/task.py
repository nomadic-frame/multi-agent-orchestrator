"""Task and Job Models"""

from datetime import datetime
from enum import Enum
from typing import Optional, Dict, Any, List
from pydantic import BaseModel, Field

class TaskStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    DLQ = "dlq"  # Dead Letter Queue

class Task(BaseModel):
    """Task model representing a unit of work"""
    id: str = Field(..., description="Unique task identifier")
    status: TaskStatus = Field(default=TaskStatus.PENDING)
    
    # Assignment
    agent_id: Optional[str] = None
    skill_tags: List[str] = Field(default_factory=list)
    cost_preference: str = "auto"
    
    # Payload and result
    payload: Dict[str, Any] = Field(default_factory=dict)
    result: Optional[Dict[str, Any]] = None
    error_message: Optional[str] = None
    
    # Retry tracking
    retry_count: int = Field(default=0, ge=0)
    max_retries: int = Field(default=6)
    retry_history: List[Dict[str, Any]] = Field(default_factory=list)
    
    # Timing
    created_at: datetime = Field(default_factory=datetime.utcnow)
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    
    # Cost tracking
    input_tokens: int = Field(default=0)
    output_tokens: int = Field(default=0)
    estimated_cost: float = Field(default=0.0)
    
    def mark_started(self, agent_id: str):
        """Mark task as started"""
        self.status = TaskStatus.RUNNING
        self.agent_id = agent_id
        self.started_at = datetime.utcnow()
    
    def mark_completed(self, result: Dict[str, Any]):
        """Mark task as completed"""
        self.status = TaskStatus.COMPLETED
        self.result = result
        self.completed_at = datetime.utcnow()
    
    def mark_failed(self, error: str, retryable: bool = True) -> bool:
        """Mark task as failed, returns True if should retry"""
        self.error_message = error
        self.retry_count += 1
        self.retry_history.append({
            "attempt": self.retry_count,
            "error": error,
            "timestamp": datetime.utcnow().isoformat()
        })
        
        if retryable and self.retry_count < self.max_retries:
            self.status = TaskStatus.PENDING
            self.agent_id = None
            return True
        else:
            self.status = TaskStatus.DLQ
            self.completed_at = datetime.utcnow()
            return False

class TaskSubmissionRequest(BaseModel):
    """Request to submit a new task"""
    payload: Dict[str, Any]
    skill_tags: List[str] = Field(default_factory=list)
    cost_preference: str = "auto"
    max_retries: int = 6

class TaskRetryRequest(BaseModel):
    """Request to retry a failed task"""
    reset_retry_count: bool = False
