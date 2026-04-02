"""Inter-agent messaging API endpoints."""

from fastapi import APIRouter, HTTPException
from typing import List
import uuid
from datetime import datetime, timedelta

from orchestrator.models.agent import Message, MessageCreate

router = APIRouter()

# In-memory store for now - will use Redis Streams in Phase 2
_messages: dict[uuid.UUID, Message] = {}


@router.get("", response_model=List[Message])
async def list_messages(
    recipient_id: uuid.UUID | None = None,
    stream_name: str | None = None,
    unacked_only: bool = False
):
    """List messages with optional filters."""
    messages = list(_messages.values())
    
    if recipient_id:
        messages = [m for m in messages if m.recipient_id == recipient_id]
    if stream_name:
        messages = [m for m in messages if m.stream_name == stream_name]
    if unacked_only:
        messages = [m for m in messages if not m.acked]
    
    return messages


@router.post("", response_model=Message)
async def send_message(message_create: MessageCreate):
    """Send a message between agents."""
    message = Message(
        id=uuid.uuid4(),
        sender_id=message_create.sender_id,
        recipient_id=message_create.recipient_id,
        stream_name=message_create.stream_name,
        payload=message_create.payload,
        ack_deadline=datetime.utcnow() + timedelta(seconds=30),
        created_at=datetime.utcnow()
    )
    _messages[message.id] = message
    return message


@router.post("/{message_id}/ack")
async def ack_message(message_id: uuid.UUID):
    """Acknowledge receipt of a message."""
    if message_id not in _messages:
        raise HTTPException(status_code=404, detail="Message not found")
    
    message = _messages[message_id]
    message.acked = True
    message.delivered_at = datetime.utcnow()
    
    return {"status": "acknowledged", "message_id": str(message_id)}