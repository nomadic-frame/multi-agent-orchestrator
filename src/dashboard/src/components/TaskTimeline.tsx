import React from 'react';
import { formatDistanceToNow } from 'date-fns';

interface TaskEvent {
  id: string;
  agentId: string;
  agentName: string;
  status: 'started' | 'completed' | 'failed' | 'retried';
  timestamp: Date;
  duration?: number;
  retryCount?: number;
}

interface TaskTimelineProps {
  events: TaskEvent[];
}

export const TaskTimeline: React.FC<TaskTimelineProps> = ({ events }) => {
  const getStatusIcon = (status: TaskEvent['status']) => {
    switch (status) {
      case 'started':
        return <span className="w-2 h-2 rounded-full bg-blue-500"></span>;
      case 'completed':
        return <span className="w-2 h-2 rounded-full bg-emerald-500"></span>;
      case 'failed':
        return <span className="w-2 h-2 rounded-full bg-red-500"></span>;
      case 'retried':
        return <span className="w-2 h-2 rounded-full bg-amber-500"></span>;
    }
  };

  const getStatusClass = (status: TaskEvent['status']) => {
    switch (status) {
      case 'started': return 'text-blue-400';
      case 'completed': return 'text-emerald-400';
      case 'failed': return 'text-red-400';
      case 'retried': return 'text-amber-400';
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-white">Task Timeline</h2>
      <div className="metric-card max-h-96 overflow-y-auto">
        <div className="space-y-3">
          {events.map((event, index) => (
            <div 
              key={`${event.id}-${index}`}
              className="flex items-center gap-4 py-2 border-b border-slate-700 last:border-0"
            >
              <div className="flex-shrink-0">
                {getStatusIcon(event.status)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-white truncate">
                    {event.agentName}
                  </span>
                  <span className={`text-xs px-1.5 py-0.5 rounded ${getStatusClass(event.status)} bg-slate-700/50`}>
                    {event.status}
                  </span>
                  {event.retryCount && event.retryCount > 0 && (
                    <span className="text-xs text-amber-400">
                      retry #{event.retryCount}
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  {event.duration ? `${event.duration}ms • ` : ''}
                  {formatDistanceToNow(event.timestamp, { addSuffix: true })}
                </div>
              </div>
            </div>
          ))}
          {events.length === 0 && (
            <div className="text-center py-8 text-slate-500">
              No recent task activity
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
