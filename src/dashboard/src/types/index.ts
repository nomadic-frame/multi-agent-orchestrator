export interface Agent {
  id: string;
  name: string;
  status: 'idle' | 'busy' | 'error' | 'offline';
  taskCount: number;
  latency: number;
  skills: string[];
  costTier: 'cheap' | 'premium' | 'auto';
  maxConcurrent: number;
  successRate: number;
}

export interface Task {
  id: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'dlq';
  agentId?: string;
  payload: Record<string, unknown>;
  result?: Record<string, unknown>;
  retryCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface QueueStats {
  depth: number;
  dlqDepth: number;
  throughput: number;
  history: { time: string; queued: number; processing: number }[];
}

export interface CostMetrics {
  totalCost: number;
  averagePerTask: number;
  costByTier: { tier: string; cost: number; percentage: number }[];
  history: { time: string; inputTokens: number; outputTokens: number; cost: number }[];
}
