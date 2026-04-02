# Multi-Agent Orchestrator Platform

A production-grade SaaS platform for resilient multi-agent orchestration.

## Quick Start

```bash
cd docker
docker-compose up -d
```

## API Endpoints

- `GET /health` - Health check
- `GET /api/v1/agents` - List agents
- `POST /api/v1/agents` - Create agent
- `GET /api/v1/tasks` - List tasks
- `POST /api/v1/tasks` - Create task
- `GET /api/v1/messages` - List messages
- `POST /api/v1/messages` - Send message
- `GET /api/v1/dashboard/metrics` - System metrics

## Architecture

See BLUEPRINT.md for full architecture details.

## Development

### Backend
```bash
cd src/orchestrator
pip install -r requirements.txt
uvicorn main:app --reload
```

### Frontend
```bash
cd src/dashboard
npm install
npm run dev
```