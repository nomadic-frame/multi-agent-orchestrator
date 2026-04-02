import React, { useEffect, useState } from 'react';
import { Agent } from '../types';

interface AgentGridProps {
  agents: Agent[];
}

export const AgentGrid: React.FC<AgentGridProps> = ({ agents }) => {
  const [selectedAgent, setSelectedAgent] = useState<Agent | null>(null);

  const getStatusColor = (status: Agent['status']) => {
    switch (status) {
      case 'idle': return 'bg-emerald-500';
      case 'busy': return 'bg-blue-500';
      case 'error': return 'bg-red-500';
      case 'offline': return 'bg-slate-500';
      default: return 'bg-slate-500';
    }
  };

  const getStatusClass = (status: Agent['status']) => {
    switch (status) {
      case 'idle': return 'status-idle';
      case 'busy': return 'status-busy';
      case 'error': return 'status-error';
      case 'offline': return 'status-offline';
      default: return 'status-offline';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-white">Agent Pool</h2>
        <span className="text-sm text-slate-400">
          {agents.filter(a => a.status === 'idle').length} / {agents.length} available
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {agents.map((agent) => (
          <div
            key={agent.id}
            onClick={() => setSelectedAgent(agent)}
            className="agent-card cursor-pointer group"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className={`w-3 h-3 rounded-full ${getStatusColor(agent.status)}`}>
                  {agent.status === 'busy' && (
                    <span className="animate-ping absolute inline-flex h-3 w-3 rounded-full bg-blue-400 opacity-75"></span>
                  )}
                </div>
                <span className="font-medium text-white">{agent.name}</span>
              </div>
              <span className={`status-badge ${getStatusClass(agent.status)}`}>
                {agent.status}
              </span>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-400">
                <span>Tasks</span>
                <span className="text-white">{agent.taskCount}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Latency</span>
                <span className="text-white">{agent.latency}ms</span>
              </div>
              <div className="flex flex-wrap gap-1 mt-2">
                {agent.skills.map((skill) => (
                  <span
                    key={skill}
                    className="px-2 py-0.5 bg-slate-700 text-slate-300 rounded text-xs"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
      {selectedAgent && (
        <AgentModal agent={selectedAgent} onClose={() => setSelectedAgent(null)} />
      )}
    </div>
  );
};

const AgentModal: React.FC<{ agent: Agent; onClose: () => void }> = ({ agent, onClose }) => (
  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
    <div className="bg-slate-800 rounded-lg p-6 max-w-md w-full mx-4" onClick={e => e.stopPropagation()}>
      <h3 className="text-xl font-semibold text-white mb-4">{agent.name}</h3>
      <div className="space-y-3 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-400">ID</span>
          <span className="text-white font-mono">{agent.id}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Status</span>
          <span className="text-white capitalize">{agent.status}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Cost Tier</span>
          <span className="text-white capitalize">{agent.costTier}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Max Concurrent</span>
          <span className="text-white">{agent.maxConcurrent}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Success Rate</span>
          <span className="text-emerald-400">{(agent.successRate * 100).toFixed(1)}%</span>
        </div>
      </div>
      <button
        onClick={onClose}
        className="mt-6 w-full py-2 bg-slate-700 hover:bg-slate-600 text-white rounded transition-colors"
      >
        Close
      </button>
    </div>
  </div>
);
