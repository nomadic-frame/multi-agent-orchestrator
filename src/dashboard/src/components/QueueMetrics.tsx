import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface QueueMetricsProps {
  queueDepth: number;
  dlqDepth: number;
  throughput: number;
  history: { time: string; queued: number; processing: number }[];
}

export const QueueMetrics: React.FC<QueueMetricsProps> = ({
  queueDepth,
  dlqDepth,
  throughput,
  history,
}) => {
  const getQueueColor = (depth: number) => {
    if (depth < 100) return '#10b981';
    if (depth < 500) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-white">Queue Metrics</h2>
      
      <div className="grid grid-cols-3 gap-4">
        <MetricCard
          label="Queue Depth"
          value={queueDepth.toLocaleString()}
          color={getQueueColor(queueDepth)}
          trend="+12%"
        />
        <MetricCard
          label="DLQ Items"
          value={dlqDepth.toLocaleString()}
          color={dlqDepth > 0 ? '#ef4444' : '#10b981'}
          trend={dlqDepth > 0 ? 'needs attention' : 'healthy'}
        />
        <MetricCard
          label="Throughput"
          value={`${throughput}/min`}
          color="#3b82f6"
          trend="stable"
        />
      </div>

      <div className="metric-card h-64">
        <h3 className="text-sm font-medium text-slate-400 mb-4">Queue History (24h)</h3>
        <ResponsiveContainer width="100%" height="85%">
          <BarChart data={history}>
            <XAxis 
              dataKey="time" 
              stroke="#64748b"
              fontSize={12}
              tickLine={false}
            />
            <YAxis 
              stroke="#64748b"
              fontSize={12}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
              }}
              labelStyle={{ color: '#94a3b8' }}
            />
            <Bar dataKey="queued" stackId="a" fill="#3b82f6" radius={[0, 0, 4, 4]} />
            <Bar dataKey="processing" stackId="a" fill="#10b981" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

const MetricCard: React.FC<{
  label: string;
  value: string;
  color: string;
  trend: string;
}> = ({ label, value, color, trend }) => (
  <div className="metric-card">
    <div className="flex items-center justify-between mb-2">
      <span className="text-sm text-slate-400">{label}</span>
      <span 
        className="text-xs px-2 py-0.5 rounded"
        style={{ backgroundColor: `${color}20`, color }}
      >
        {trend}
      </span>
    </div>
    <div className="text-2xl font-bold text-white" style={{ color }}>
      {value}
    </div>
  </div>
);
