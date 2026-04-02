"""Task management API endpoints."""

from fastapi import APIRouter, HTTPException, status
from typing import List
import uuid
from datetime import datetime

from orchestrator.models.agent import Task, TaskCreate, TaskStatus

router = APIRouter()

# In-memory store for now - will use database in Phase 2
_tasks: dict[uuid.UUID, Task] = {}


@router.get("", response_model=List[Task])
async def list_tasks(
    status: TaskStatus | None = None,
    agent_id: uuid.UUID | None = None,
    limit: int = 100
):
    """List tasks with optional filters."""
    tasks = list(_tasks.values())
    
    if status:
        tasks = [t for t in tasks if t.status == status]
    if agent_id:
        tasks = [t for t in tasks if t.agent_id == agent_id]
    
    return tasks[:limit]


@router.get("/{task_id}", response_model=Task)
async def get_task(task_id: uuid.UUID):
    """Get a specific task by ID."""
    if task_id not in _tasks:
        raise HTTPException(status_code=404, detail="Task not found")
    return _tasks[task_id]


@router.post("", response_model=Task, status_code=status.HTTP_201_CREATED)
async def create_task(task_create: TaskCreate):
    """Submit a new task for processing."""
    task = Task(
        id=uuid.uuid4(),
        payload=task_create.payload,
        priority=task_create.priority,
        skill_tags=task_create.skill_tags,
        cost_preference=task_create.cost_preference,
        status=TaskStatus.PENDING,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    _tasks[task.id] = task
    return task


@router.post("/{task_id}/retry")
async def retry_task(task_id: uuid.UUID):
    """Manually retry a failed task."""
    if task_id not in _tasks:
        raise HTTPException(status_code=404, detail="Task not found")
    
    task = _tasks[task_id]
    if task.status not in [TaskStatus.FAILED, TaskStatus.DLQ]:
        raise HTTPException(status_code=400, detail="Task is not in a retryable state")
    
    task.status = TaskStatus.PENDING
    task.retry_count = 0
    task.error_message = None
    task.updated_at = datetime.utcnow()
    
    return task


@router.get("/dlq/list")
async def list_dlq_tasks():
    """List all tasks in the dead letter queue."""
    return [t for t in _tasks.values() if t.status == TaskStatus.DLQ]