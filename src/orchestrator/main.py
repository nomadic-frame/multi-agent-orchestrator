"""Multi-Agent Orchestrator Platform - Main FastAPI Application"""

from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from orchestrator.config import settings
from orchestrator.api import agents, tasks, messages, dashboard


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler for startup/shutdown."""
    # Startup
    import structlog
    logger = structlog.get_logger()
    logger.info("orchestrator.startup", version="0.1.0", environment=settings.environment)
    yield
    # Shutdown
    logger.info("orchestrator.shutdown")


app = FastAPI(
    title="Multi-Agent Orchestrator Platform",
    description="Production-grade multi-agent orchestration with auto-retry, failure detection, and real-time monitoring",
    version="0.1.0",
    lifespan=lifespan
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure appropriately for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(agents.router, prefix="/api/v1/agents", tags=["agents"])
app.include_router(tasks.router, prefix="/api/v1/tasks", tags=["tasks"])
app.include_router(messages.router, prefix="/api/v1/messages", tags=["messages"])
app.include_router(dashboard.router, prefix="/api/v1/dashboard", tags=["dashboard"])


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {
        "status": "healthy",
        "version": "0.1.0",
        "environment": settings.environment
    }


@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    """WebSocket endpoint for real-time updates."""
    await websocket.accept()
    try:
        while True:
            data = await websocket.receive_json()
            # Echo back for now - will implement real-time updates
            await websocket.send_json({"type": "ack", "data": data})
    except Exception:
        await websocket.close()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=settings.port)