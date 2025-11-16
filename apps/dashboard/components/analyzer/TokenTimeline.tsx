import { motion } from 'framer-motion';
import { TimelineBucket } from '@/lib/tokenStore';
import { TrendingUp, Activity } from 'lucide-react';

interface TokenTimelineProps {
  timeline: TimelineBucket[];
  loading: boolean;
}

export function TokenTimeline({ timeline, loading }: TokenTimelineProps) {
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center space-x-3">
          <TrendingUp className="w-6 h-6 text-cyan-400" />
          <h2 className="text-xl font-semibold text-slate-300">Token Usage Timeline</h2>
        </div>
        <div className="animate-pulse">
          <div className="h-64 bg-white/5 rounded-lg"></div>
        </div>
      </div>
    );
  }

  if (!timeline.length) {
    return (
      <div className="space-y-6">
        <div className="flex items-center space-x-3">
          <TrendingUp className="w-6 h-6 text-cyan-400" />
          <h2 className="text-xl font-semibold text-slate-300">Token Usage Timeline</h2>
        </div>
        <div className="flex items-center justify-center h-64 bg-white/5 rounded-lg">
          <div className="text-center">
            <Activity className="w-12 h-12 text-slate-500 mx-auto mb-4" />
            <p className="text-slate-400">No token usage data available</p>
          </div>
        </div>
      </div>
    );
  }

  // Calculate chart dimensions and scaling
  const maxTokens = Math.max(...timeline.map(bucket => bucket.totalTokens));
  const maxCost = Math.max(...timeline.map(bucket => bucket.totalCost));
  const chartHeight = 200;
  const chartWidth = 800;

  // Create points for the token line
  const tokenPoints = timeline.map((bucket, index) => {
    const x = (index / (timeline.length - 1)) * chartWidth;
    const y = chartHeight - (bucket.totalTokens / maxTokens) * chartHeight;
    return `${x},${y}`;
  }).join(' ');

  // Create points for the cost line (secondary axis)
  const costPoints = timeline.map((bucket, index) => {
    const x = (index / (timeline.length - 1)) * chartWidth;
    const y = chartHeight - (bucket.totalCost / maxCost) * chartHeight;
    return `${x},${y}`;
  }).join(' ');

  // Format time labels
  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <TrendingUp className="w-6 h-6 text-cyan-400" />
          <h2 className="text-xl font-semibold text-slate-300">Token Usage Timeline</h2>
        </div>

        <div className="flex items-center space-x-4 text-sm">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-cyan-400 rounded-full"></div>
            <span className="text-slate-400">Tokens</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-purple-400 rounded-full"></div>
            <span className="text-slate-400">Cost ($)</span>
          </div>
        </div>
      </div>

      {/* Chart */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="relative bg-gradient-to-br from-slate-900/50 to-slate-800/30 rounded-lg p-6 border border-white/10"
      >
        <svg
          width={chartWidth}
          height={chartHeight}
          className="overflow-visible"
          style={{ filter: 'drop-shadow(0 0 8px rgba(6, 182, 212, 0.3))' }}
        >
          {/* Grid lines */}
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(148, 163, 184, 0.1)" strokeWidth="1"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />

          {/* Token line */}
          <polyline
            fill="none"
            stroke="rgb(6, 182, 212)"
            strokeWidth="3"
            points={tokenPoints}
            className="drop-shadow-lg"
          />

          {/* Cost line */}
          <polyline
            fill="none"
            stroke="rgb(147, 51, 234)"
            strokeWidth="2"
            strokeDasharray="5,5"
            points={costPoints}
            opacity="0.8"
          />

          {/* Data points */}
          {timeline.map((bucket, index) => {
            const x = (index / (timeline.length - 1)) * chartWidth;
            const tokenY = chartHeight - (bucket.totalTokens / maxTokens) * chartHeight;
            const costY = chartHeight - (bucket.totalCost / maxCost) * chartHeight;

            return (
              <g key={index}>
                {/* Token point */}
                <circle
                  cx={x}
                  cy={tokenY}
                  r="4"
                  fill="rgb(6, 182, 212)"
                  className="drop-shadow-md"
                />
                {/* Cost point */}
                <circle
                  cx={x}
                  cy={costY}
                  r="3"
                  fill="rgb(147, 51, 234)"
                  opacity="0.8"
                />
              </g>
            );
          })}
        </svg>

        {/* Time labels */}
        <div className="flex justify-between mt-4 text-xs text-slate-400">
          {timeline.filter((_, index) => index % Math.ceil(timeline.length / 6) === 0).map((bucket, index) => (
            <span key={index}>{formatTime(bucket.timestamp)}</span>
          ))}
        </div>
      </motion.div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-lg p-4">
          <div className="text-2xl font-bold text-cyan-300">
            {timeline.reduce((sum, bucket) => sum + bucket.totalTokens, 0).toLocaleString()}
          </div>
          <div className="text-sm text-slate-400">Total Tokens</div>
        </div>

        <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg p-4">
          <div className="text-2xl font-bold text-purple-300">
            ${timeline.reduce((sum, bucket) => sum + bucket.totalCost, 0).toFixed(2)}
          </div>
          <div className="text-sm text-slate-400">Total Cost</div>
        </div>

        <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-lg p-4">
          <div className="text-2xl font-bold text-yellow-300">
            {timeline.reduce((sum, bucket) => sum + bucket.callCount, 0)}
          </div>
          <div className="text-sm text-slate-400">API Calls</div>
        </div>

        <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-4">
          <div className="text-2xl font-bold text-green-300">
            ${(timeline.reduce((sum, bucket) => sum + bucket.totalCost, 0) / timeline.reduce((sum, bucket) => sum + bucket.callCount, 0) || 1).toFixed(4)}
          </div>
          <div className="text-sm text-slate-400">Avg Cost/Call</div>
        </div>
      </div>
    </div>
  );
}
