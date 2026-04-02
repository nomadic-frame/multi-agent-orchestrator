import React, { useEffect, useState } from 'react';
import { AgentGrid } from '../components/AgentGrid';
import { QueueMetrics } from '../components/QueueMetrics';
import { CostChart } from '../components/CostChart';
import { TaskTimeline } from '../components/TaskTimeline';
import { useWebSocket } from '../hooks/useWebSocket';
import { apiClient } from '../api/client';
import { Agent, Task, QueueStats, CostMetrics } from '../types';

export default function Dashboard() {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [queueStats, setQueueStats] = useState<QueueStats | null>(null);
  const [costMetrics, setCostMetrics] = useState<CostMetrics | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);

  const { data: wsState, isConnected } = useWebSocket<{ 
    agents: Agent[]; 
    queue: QueueStats;
    costs: CostMetrics;
    recentTasks: Task[];
  }>('ws://localhost:8000', 'state-update');

  useEffect(() => {
    // Initial load
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    // WebSocket updates
    if (wsState) {
      setAgents(wsState.agents);
      setQueueStats(wsState.queue);
      setCostMetrics(wsState.costs);
      setTasks(wsState.recentTasks);
    }
  }, [wsState]);

  const loadData = async () => {
    try {
      const [agentsData, queueData, costData, tasksData] = await Promise.all([
        apiClient.getAgents(),
        apiClient.getQueueStats(),
        apiClient.getCostMetrics(),
        apiClient.getTasks(),
      ]);
      setAgents(agentsData);
      setQueueStats(queueData);
      setCostMetrics(costData);
      setTasks(tasksData.slice(0, 50));
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    }
  };

  const taskEvents = tasks.map(t => ({
    id: t.id,
    agentId: t.agentId || 'unassigned',
    agentName: t.agentId ? agents.find(a => a.id === t.agentId)?.name || 'Unknown' : 'Queue',
    status: t.status === 'completed' ? 'completed' : 
            t.status === 'failed' ? 'failed' : 
            t.status === 'dlq' ? 'failed' :
            t.retryCount > 0 ? 'retried' : 'started',
    timestamp: new Date(t.updatedAt),
    retryCount: t.retryCount,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-slate-400">Real-time orchestrator status</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
          <span className="text-sm text-slate-400">
            {isConnected ? 'Live' : 'Disconnected'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-6">
          <AgentGrid agents={agents} />
          <TaskTimeline events={taskEvents} />
        </div>
        <div className="space-y-6">
          {queueStats && (
            <QueueMetrics
              queueDepth={queueStats.depth}
              dlqDepth={queueStats.dlqDepth}
              throughput={queueStats.throughput}
              history={queueStats.history}
            />
          )}
          {costMetrics && (
            <CostChart
              data={costMetrics.history}
              totalCost={costMetrics.totalCost}
              averagePerTask={costMetrics.averagePerTask}
              costByTier={costMetrics.costByTier}
            />
          )}
        </div>
      </div>
    </div>
  );
}
