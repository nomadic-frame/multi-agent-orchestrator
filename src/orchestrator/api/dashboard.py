"""Dashboard metrics API endpoints."""

from fastapi import APIRouter
from datetime import datetime
from typing import List, Dict, Any

from orchestrator.models.agent import AgentStatus, TaskStatus, QueueMetrics

router = APIRouter()


@router.get("/metrics")
async def get_metrics():
    """Get current system metrics."""
    return {
        "timestamp": datetime.utcnow().isoformat(),
        "agents": {
            "total": 0,
            "idle": 0,
            "busy": 0,
            "error": 0,
            "offline": 0
        },
        "tasks": {
            "total": 0,
            "pending": 0,
            "running": 0,
            "completed": 0,
            "failed": 0,
            "dlq": 0
        },
        "messages": {
            "total": 0,
            "unacked": 0
        }
    }


@router.get("/agents/status")
async def get_agent_status_distribution():
    """Get distribution of agent statuses."""
    return {
        "timestamp": datetime.utcnow().isoformat(),
        "distribution": {status.value: 0 for status in AgentStatus}
    }


@router.get("/tasks/queue-depth")
async def get_queue_depth():
    """Get current queue depth over time."""
    return {
        "timestamp": datetime.utcnow().isoformat(),
        "depth": 0,
        "threshold_status": "green"  # green, yellow, red
    }