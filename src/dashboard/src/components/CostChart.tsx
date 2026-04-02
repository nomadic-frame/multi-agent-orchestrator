import React from 'react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

interface CostData {
  time: string;
  inputTokens: number;
  outputTokens: number;
  cost: number;
}

interface CostChartProps {
  data: CostData[];
  totalCost: number;
  averagePerTask: number;
  costByTier: { tier: string; cost: number; percentage: number }[];
}

export const CostChart: React.FC<CostChartProps> = ({
  data,
  totalCost,
  averagePerTask,
  costByTier,
}) => {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-white">Cost Analysis</h2>
      
      <div className="grid grid-cols-2 gap-4">
        <div className="metric-card">
          <div className="text-sm text-slate-400 mb-1">Total Cost (24h)</div>
          <div className="text-2xl font-bold text-emerald-400">
            ${totalCost.toFixed(4)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            ${averagePerTask.toFixed(4)} avg per task
          </div>
        </div>
        <div className="metric-card">
          <div className="text-sm text-slate-400 mb-2">Cost by Tier</div>
          <div className="space-y-1">
            {costByTier.map((tier) => (
              <div key={tier.tier} className="flex items-center gap-2">
                <div 
                  className="h-2 rounded-full"
                  style={{ 
                    width: `${tier.percentage}%`,
                    backgroundColor: tier.tier === 'premium' ? '#8b5cf6' : 
                                     tier.tier === 'auto' ? '#3b82f6' : '#10b981'
                  }}
                />
                <span className="text-xs text-slate-400 capitalize">
                  {tier.tier}: {tier.percentage.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="metric-card h-64">
        <h3 className="text-sm font-medium text-slate-400 mb-4">Cost Over Time</h3>
        <ResponsiveContainer width="100%" height="85%">
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorCost" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
              </linearGradient>
            </defs>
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
              tickFormatter={(value) => `$${value.toFixed(3)}`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
              }}
              labelStyle={{ color: '#94a3b8' }}
              formatter={(value: number) => [`$${value.toFixed(4)}`, 'Cost']}
            />
            <Area
              type="monotone"
              dataKey="cost"
              stroke="#10b981"
              fillOpacity={1}
              fill="url(#colorCost)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="metric-card h-48">
        <h3 className="text-sm font-medium text-slate-400 mb-4">Token Usage</h3>
        <ResponsiveContainer width="100%" height="75%">
          <LineChart data={data}>
            <XAxis dataKey="time" stroke="#64748b" fontSize={12} tickLine={false} />
            <YAxis stroke="#64748b" fontSize={12} tickLine={false} />
            <Tooltip
              contentStyle={{
                backgroundColor: '#1e293b',
                border: '1px solid #334155',
                borderRadius: '8px',
              }}
            />
            <Line type="monotone" dataKey="inputTokens" stroke="#3b82f6" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="outputTokens" stroke="#8b5cf6" strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
