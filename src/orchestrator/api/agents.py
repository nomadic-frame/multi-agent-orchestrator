"""Agent management API endpoints."""

from fastapi import APIRouter, HTTPException, status
from typing import List
import uuid

from orchestrator.models.agent import Agent, AgentCreate, AgentUpdate, AgentStatus

router = APIRouter()

# In-memory store for now - will use database in Phase 2
_agents: dict[uuid.UUID, Agent] = {}


@router.get("", response_model=List[Agent])
async def list_agents(status: AgentStatus | None = None):
    """List all agents with optional status filter."""
    agents = list(_agents.values())
    if status:
        agents = [a for a in agents if a.status == status]
    return agents


@router.get("/{agent_id}", response_model=Agent)
async def get_agent(agent_id: uuid.UUID):
    """Get a specific agent by ID."""
    if agent_id not in _agents:
        raise HTTPException(status_code=404, detail="Agent not found")
    return _agents[agent_id]


@router.post("", response_model=Agent, status_code=status.HTTP_201_CREATED)
async def create_agent(agent_create: AgentCreate):
    """Create a new agent."""
    from datetime import datetime
    
    agent = Agent(
        id=uuid.uuid4(),
        name=agent_create.name,
        skills=agent_create.skills,
        cost_tier=agent_create.cost_tier,
        max_concurrent_tasks=agent_create.max_concurrent_tasks,
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )
    _agents[agent.id] = agent
    return agent


@router.patch("/{agent_id}", response_model=Agent)
async def update_agent(agent_id: uuid.UUID, agent_update: AgentUpdate):
    """Update an existing agent."""
    if agent_id not in _agents:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    agent = _agents[agent_id]
    update_data = agent_update.model_dump(exclude_unset=True)
    
    for field, value in update_data.items():
        setattr(agent, field, value)
    
    from datetime import datetime
    agent.updated_at = datetime.utcnow()
    
    return agent


@router.delete("/{agent_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_agent(agent_id: uuid.UUID):
    """Delete an agent."""
    if agent_id not in _agents:
        raise HTTPException(status_code=404, detail="Agent not found")
    del _agents[agent_id]
    return None


@router.post("/{agent_id}/heartbeat")
async def agent_heartbeat(agent_id: uuid.UUID):
    """Record a heartbeat from an agent."""
    if agent_id not in _agents:
        raise HTTPException(status_code=404, detail="Agent not found")
    
    from datetime import datetime
    _agents[agent_id].last_heartbeat = datetime.utcnow()
    if _agents[agent_id].status == AgentStatus.OFFLINE:
        _agents[agent_id].status = AgentStatus.IDLE
    
    return {"status": "ok", "timestamp": datetime.utcnow().isoformat()}