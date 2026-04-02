"""Inter-Agent Message Schema"""

from datetime import datetime
from enum import Enum
from typing import Optional, Dict, Any
from pydantic import BaseModel, Field

class MessageStatus(str, Enum):
    PENDING = "pending"
    DELIVERED = "delivered"
    ACKNOWLEDGED = "acknowledged"
    EXPIRED = "expired"
    DLQ = "dlq"

class Message(BaseModel):
    """Message model for inter-agent communication"""
    id: str = Field(..., description="Unique message identifier")
    
    # Routing
    sender_id: str = Field(..., description="Sending agent ID")
    recipient_id: str = Field(..., description="Target agent ID")
    
    # Content
    payload: Dict[str, Any] = Field(..., description="Message payload")
    message_type: str = Field(default="default", description="Type of message")
    
    # Tracking
    status: MessageStatus = Field(default=MessageStatus.PENDING)
    delivery_attempts: int = Field(default=0, ge=0)
    max_delivery_attempts: int = Field(default=3)
    
    # Timing
    created_at: datetime = Field(default_factory=datetime.utcnow)
    ack_deadline: Optional[datetime] = None
    acknowledged_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    
    # Ordering
    sequence_number: Optional[int] = None
    stream_id: Optional[str] = None
    
    def is_expired(self) -> bool:
        """Check if message has expired"""
        if self.expires_at:
            return datetime.utcnow() > self.expires_at
        return False
    
    def should_redeliver(self) -> bool:
        """Check if message should be redelivered"""
        if self.status == MessageStatus.ACKNOWLEDGED:
            return False
        if self.delivery_attempts >= self.max_delivery_attempts:
            return False
        if self.is_expired():
            return False
        return True

class MessageSendRequest(BaseModel):
    """Request to send a message"""
    sender_id: str
    recipient_id: str
    payload: Dict[str, Any]
    message_type: str = "default"
    ttl_seconds: Optional[int] = 300

class MessageAckRequest(BaseModel):
    """Request to acknowledge a message"""
    message_id: str
    agent_id: str

class MessageBatch(BaseModel):
    """Batch of messages"""
    messages: list[Message]
    has_more: bool = False
