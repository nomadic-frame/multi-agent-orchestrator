# BLUEPRINT: Multi-Agent Orchestrator Platform

## Architecture Overview

### Core Concept
A production-grade SaaS platform that transforms fragile manual agent automation into resilient self-managing multi-agent networks. Built by extracting proven orchestration patterns from OpenClaw's existing infrastructure.

### Tech Stack
| Layer | Technology |
|-------|------------|
| Orchestrator Core | Python 3.11+ (FastAPI) |
| Message Queue | Redis Streams (primary) + PostgreSQL (fallback persistence) |
| State Persistence | PostgreSQL 15+ with JSONB for agent state |
| Real-time Layer | WebSocket (Socket.io) + Server-Sent Events |
| Dashboard Frontend | React 18 + TypeScript + TailwindCSS |
| SDKs | Python (pydantic), Node.js (TypeScript) |
| Deployment | Docker + Docker Compose (MVP), Kubernetes (scale) |
| Observability | Prometheus metrics + Structured logging (JSON) |

### System Components

```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │  Web Dashboard│  │   REST API   │  │   Python/Node SDK    │   │
│  └──────────────┘  └──────────────┘  └──────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────────┐
│                      ORCHESTRATOR CORE                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │ Load Balancer│  │ Retry Manager│  │ Failure Detector     │   │
│  └──────────────┘  └──────────────┘  └──────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────────┐
│                     MESSAGE & STATE LAYER                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │ Redis Streams│  │  PostgreSQL  │  │  Agent Registry      │   │
│  └──────────────┘  └──────────────┘  └──────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                              │
┌─────────────────────────────────────────────────────────────────┐
│                        AGENT POOL                                │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────────────┐   │
│  │ Worker Agent │  │ Worker Agent │  │   Worker Agent N     │   │
│  └──────────────┘  └──────────────┘  └──────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

### Data Flow
1. Task arrives via API/SDK → Load Balancer assigns to agent
2. Agent state persisted to PostgreSQL (heartbeat, current task)
3. Inter-agent messages routed via Redis Streams with ACK tracking
4. Retry Manager monitors failures → exponential backoff + DLQ
5. Failure Detector analyzes patterns → auto-restart or escalate
6. Dashboard streams real-time state via WebSocket

---

## File Structure

```
/data/.openclaw/workspace-neo/ventures/builds/multi-agent-orchestrator/
├── docker/
│   ├── docker-compose.yml          # Local dev stack
│   ├── Dockerfile.api              # Orchestrator API image
│   └── Dockerfile.dashboard        # React dashboard image
├── src/
│   ├── orchestrator/
│   │   ├── __init__.py
│   │   ├── main.py                 # FastAPI app entry
│   │   ├── config.py               # Pydantic settings
│   │   ├── models/
│   │   │   ├── agent.py            # Agent state models
│   │   │   ├── task.py             # Task/job models
│   │   │   └── message.py          # Inter-agent message schema
│   │   ├── services/
│   │   │   ├── retry_manager.py    # Auto-restart & retry logic
│   │   │   ├── message_queue.py    # Redis Streams wrapper
│   │   │   ├── failure_detector.py # Pattern detection engine
│   │   │   ├── load_balancer.py    # Task routing logic
│   │   │   └── agent_lifecycle.py  # Spawn/kill/health check
│   │   ├── api/
│   │   │   ├── agents.py           # Agent CRUD endpoints
│   │   │   ├── tasks.py            # Task submission endpoints
│   │   │   ├── messages.py         # Message send/receive
│   │   │   └── dashboard.py        # Stats & metrics endpoints
│   │   └── websocket/
│   │       └── events.py           # Real-time state streaming
│   ├── dashboard/
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── AgentGrid.tsx   # Agent status grid
│   │   │   │   ├── QueueMetrics.tsx
│   │   │   │   ├── CostChart.tsx
│   │   │   │   └── TaskTimeline.tsx
│   │   │   ├── pages/
│   │   │   │   └── Dashboard.tsx
│   │   │   ├── hooks/
│   │   │   │   └── useWebSocket.ts
│   │   │   └── api/
│   │   │       └── client.ts
│   │   └── package.json
│   └── sdk/
│       ├── python/
│       │   └── maop/
│       │       ├── __init__.py
│       │       ├── client.py
│       │       └── models.py
│       └── nodejs/
│           └── src/
│               ├── index.ts
│               └── client.ts
├── migrations/
│   └── 001_initial_schema.sql      # PostgreSQL schema
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
└── docs/
    └── api.md
```

---

## MVP Features with Acceptance Criteria

### Feature 1: Auto-Restart & Retry Manager
**Purpose:** Ensure task completion despite transient agent failures

**Acceptance Criteria:**
- [ ] Implements exponential backoff: 1s, 2s, 4s, 8s, 16s, 32s (max 6 retries)
- [ ] Dead-letter queue (DLQ) receives tasks after max retries exceeded
- [ ] Auto-restarts crashed agents within 5 seconds of failure detection
- [ ] Tracks retry count per task in PostgreSQL
- [ ] API endpoint to view DLQ and manually retry failed tasks
- [ ] Configurable max retry count per task type

**Test Criteria:**
- Simulate agent crash mid-task → verify retry sequence
- Force 7 consecutive failures → verify task lands in DLQ
- Kill agent process externally → verify restart within 5s
- Verify retry state persisted across orchestrator restarts

---

### Feature 2: Cross-Agent Async Messaging
**Purpose:** Enable reliable communication between agents

**Acceptance Criteria:**
- [ ] Redis Streams for message persistence and replay
- [ ] Message schema: `{id, sender, recipient, payload, timestamp, ack_deadline}`
- [ ] Consumer ACK required within 30s or message re-delivered
- [ ] Message ordering guarantees within a single stream
- [ ] Buffer up to 10,000 messages per agent queue
- [ ] Dead-letter for messages unacked after 3 delivery attempts

**Test Criteria:**
- Send 1000 messages between 2 agents → verify all received in order
- Simulate slow consumer (no ACK) → verify redelivery
- Kill Redis mid-stream → verify messages not lost (with persistence)
- Fill buffer to 10,001 messages → verify backpressure / oldest dropped

---

### Feature 3: Failure Pattern Detection
**Purpose:** Auto-correct infinite loops and failure cascades

**Acceptance Criteria:**
- [ ] Detect infinite loop: same agent >50 tasks in 5 minutes with 100% failure rate
- [ ] Detect failure cascade: >5 agents fail within 30 seconds
- [ ] Auto-correct actions: restart agent, reroute tasks, pause queue
- [ ] Human escalation after 3 auto-correction attempts in 10 minutes
- [ ] Pattern history stored for 7 days
- [ ] Alert webhook for human escalation

**Test Criteria:**
- Create agent that always fails → verify loop detection triggers
- Kill 6 agents simultaneously → verify cascade detection
- Verify auto-restart triggered on infinite loop detection
- Verify webhook called after 3 corrections → human alerted

---

### Feature 4: Real-Time State Dashboard
**Purpose:** Operational visibility into agent network

**Acceptance Criteria:**
- [ ] Web UI shows all agents with status (idle, busy, error, offline)
- [ ] Live task counts per agent with latency percentiles (p50, p95, p99)
- [ ] Queue depth visualization with color-coded thresholds
- [ ] Cost-per-workflow breakdown (input/output tokens × model rate)
- [ ] WebSocket updates every 2 seconds
- [ ] Historical view: last 24 hours of activity

**Test Criteria:**
- Load test: 100 agents, 1000 tasks → dashboard updates within 2s
- Kill agent → status changes to "error" within 3s on UI
- Verify cost calculation matches actual API usage
- Disconnect WebSocket → automatic reconnect within 5s

---

### Feature 5: Dynamic Load Balancer
**Purpose:** Optimize task routing for cost and performance

**Acceptance Criteria:**
- [ ] Routes based on: agent capacity, skill tags, cost tier preference
- [ ] Skill tags: e.g., "code", "research", "creative"
- [ ] Cost tiers: "cheap" (local models), "premium" (GPT-4), "auto"
- [ ] Capacity tracking: max concurrent tasks per agent (default: 5)
- [ ] Round-robin within same-priority tier
- [ ] Fallback queue if no agents available (max 1000 tasks)

**Test Criteria:**
- Submit 10 tasks with "code" tag → only code-skilled agents receive them
- Set preference "cheap" → verify routing to cheap tier first
- Fill all agents to capacity → verify tasks queued, not dropped
- Add new agent mid-queue → verify tasks redistribute

---

## Build Sequence

### Phase 1: Foundation (Week 1)
**Goal:** Core infrastructure and database

| Step | Task | Output |
|------|------|--------|
| 1.1 | Create PostgreSQL schema (agents, tasks, messages, retries) | `migrations/001_initial_schema.sql` |
| 1.2 | Set up Redis Streams configuration | `docker/redis.conf` |
| 1.3 | Build FastAPI skeleton with health endpoint | `src/orchestrator/main.py` |
| 1.4 | Implement Pydantic models for Agent, Task, Message | `src/orchestrator/models/` |
| 1.5 | Docker Compose for local dev (Postgres + Redis + API) | `docker/docker-compose.yml` |

**Verification:** `docker-compose up` → API responds 200 on `/health`

---

### Phase 2: Core Services (Week 2)
**Goal:** Retry manager, message queue, agent lifecycle

| Step | Task | Output |
|------|------|--------|
| 2.1 | Build AgentLifecycle service (spawn, kill, health checks) | `src/orchestrator/services/agent_lifecycle.py` |
| 2.2 | Build MessageQueue service (Redis Streams wrapper) | `src/orchestrator/services/message_queue.py` |
| 2.3 | Build RetryManager with exponential backoff | `src/orchestrator/services/retry_manager.py` |
| 2.4 | Implement DLQ logic for max retries exceeded | Tests in `tests/integration/test_dlq.py` |
| 2.5 | API endpoints: POST /agents, POST /tasks, GET /tasks/{id} | `src/orchestrator/api/` |

**Verification:** Integration tests pass for retry logic and message delivery

---

### Phase 3: Intelligence Layer (Week 3)
**Goal:** Failure detection and load balancing

| Step | Task | Output |
|------|------|--------|
| 3.1 | Build FailureDetector with pattern rules | `src/orchestrator/services/failure_detector.py` |
| 3.2 | Implement infinite loop detection | Test: `tests/unit/test_loop_detection.py` |
| 3.3 | Implement cascade failure detection | Test: `tests/unit/test_cascade_detection.py` |
| 3.4 | Build LoadBalancer with skill/cost routing | `src/orchestrator/services/load_balancer.py` |
| 3.5 | Webhook integration for human escalation | Config + test webhook receiver |

**Verification:** Simulate failure patterns → verify auto-correction triggers

---

### Phase 4: Dashboard (Week 4)
**Goal:** Real-time web UI

| Step | Task | Output |
|------|------|--------|
| 4.1 | React project setup with TypeScript + Tailwind | `src/dashboard/` |
| 4.2 | Build AgentGrid component | `src/dashboard/src/components/AgentGrid.tsx` |
| 4.3 | Build QueueMetrics component | `src/dashboard/src/components/QueueMetrics.tsx` |
| 4.4 | Build CostChart component | `src/dashboard/src/components/CostChart.tsx` |
| 4.5 | WebSocket integration for real-time updates | `src/orchestrator/websocket/events.py` |
| 4.6 | Dashboard API endpoints for metrics | `src/orchestrator/api/dashboard.py` |

**Verification:** Dashboard shows live data when agents process tasks

---

### Phase 5: SDKs & Integration (Week 5)
**Goal:** Developer experience and pilot readiness

| Step | Task | Output |
|------|------|--------|
| 5.1 | Python SDK: client + models | `src/sdk/python/maop/` |
| 5.2 | Node.js SDK: client + types | `src/sdk/nodejs/src/` |
| 5.3 | SDK examples and quickstart docs | `docs/quickstart.md` |
| 5.4 | End-to-end tests with SDKs | `tests/e2e/test_workflow.py` |
| 5.5 | Production Docker images | `docker/Dockerfile.*` |

**Verification:** SDK examples run successfully against local stack

---

### Phase 6: Hardening & Launch (Week 6)
**Goal:** Production readiness

| Step | Task | Output |
|------|------|--------|
| 6.1 | Load testing: 100 concurrent agents | Report with metrics |
| 6.2 | Documentation: API reference + deployment guide | `docs/api.md`, `docs/deployment.md` |
| 6.3 | Deploy to staging environment | Staging URL |
| 6.4 | Pilot customer onboarding guide | `docs/pilot-onboarding.md` |
| 6.5 | Pricing page integration | Web component |

**Verification:** Pilot customer can onboard in <30 minutes

---

## Test Strategy

### Unit Tests
- Each service function tested in isolation
- Mock Redis and PostgreSQL
- Coverage target: 80%

### Integration Tests
- Full service interactions with real Redis/Postgres
- Docker Compose test environment
- Run in CI on every PR

### End-to-End Tests
- Full workflow: submit task → agent processes → complete
- SDK integration tests
- Dashboard UI tests (Playwright)

---

## Success Metrics

| Metric | Target |
|--------|--------|
| Task success rate | >99% (after retries) |
| Mean time to recovery | <5 seconds |
| Dashboard latency | <2 second updates |
| SDK install time | <2 minutes |
| Pilot onboarding | <30 minutes |

---

## Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| Redis single point of failure | PostgreSQL fallback persistence; Redis Sentinel for HA |
| Orchestrator becomes bottleneck | Stateless design allows horizontal scaling |
| Complex failure patterns missed | Start with simple rules; ML-based detection v2 |
| Cost calculations inaccurate | Pull actual usage from provider APIs; daily reconciliation |

---

*Blueprint Version: 1.0*
*Created: 2026-03-25*
*Next: CODER begins Phase 1, Step 1.1*
