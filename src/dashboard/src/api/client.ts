import { Agent, Task, QueueStats, CostMetrics } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000';

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE) {
    this.baseUrl = baseUrl;
  }

  private async fetch<T>(path: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${this.baseUrl}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`API Error ${response.status}: ${error}`);
    }

    return response.json();
  }

  // Agents
  async getAgents(): Promise<Agent[]> {
    return this.fetch<Agent[]>('/api/agents');
  }

  async getAgent(id: string): Promise<Agent> {
    return this.fetch<Agent>(`/api/agents/${id}`);
  }

  async createAgent(agent: Partial<Agent>): Promise<Agent> {
    return this.fetch<Agent>('/api/agents', {
      method: 'POST',
      body: JSON.stringify(agent),
    });
  }

  async deleteAgent(id: string): Promise<void> {
    await this.fetch(`/api/agents/${id}`, { method: 'DELETE' });
  }

  // Tasks
  async submitTask(payload: Record<string, unknown>, skillTags?: string[]): Promise<Task> {
    return this.fetch<Task>('/api/tasks', {
      method: 'POST',
      body: JSON.stringify({ payload, skillTags }),
    });
  }

  async getTask(id: string): Promise<Task> {
    return this.fetch<Task>(`/api/tasks/${id}`);
  }

  async getTasks(status?: string): Promise<Task[]> {
    const query = status ? `?status=${status}` : '';
    return this.fetch<Task[]>(`/api/tasks${query}`);
  }

  async retryTask(id: string): Promise<Task> {
    return this.fetch<Task>(`/api/tasks/${id}/retry`, { method: 'POST' });
  }

  async getDLQ(): Promise<Task[]> {
    return this.fetch<Task[]>('/api/tasks/dlq');
  }

  // Queue
  async getQueueStats(): Promise<QueueStats> {
    return this.fetch<QueueStats>('/api/dashboard/queue-stats');
  }

  // Costs
  async getCostMetrics(): Promise<CostMetrics> {
    return this.fetch<CostMetrics>('/api/dashboard/cost-metrics');
  }

  // Messages
  async sendMessage(
    senderId: string, 
    recipientId: string, 
    payload: Record<string, unknown>
  ): Promise<void> {
    await this.fetch('/api/messages', {
      method: 'POST',
      body: JSON.stringify({ senderId, recipientId, payload }),
    });
  }

  async getMessages(agentId: string): Promise<unknown[]> {
    return this.fetch<unknown[]>(`/api/messages?agentId=${agentId}`);
  }
}

export const apiClient = new ApiClient();
export default ApiClient;
