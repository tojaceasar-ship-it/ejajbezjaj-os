'use client';

import { motion } from 'framer-motion';
import { GlassCard } from '@/components/ui/GlassCard';
import { DAGNode } from '@/lib/api';
import { Clock, Zap, CheckCircle, AlertCircle } from 'lucide-react';

interface NodeInspectorProps {
  node: DAGNode | null;
}

const formatDuration = (ms: number) => {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;

  if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  }
  return `${remainingSeconds}s`;
};

const formatTimestamp = (timestamp?: number) => {
  if (!timestamp) return 'N/A';
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

export function NodeInspector({ node }: NodeInspectorProps) {
  if (!node) {
    return (
      <GlassCard>
        <div className="p-6 text-center">
          <div className="text-slate-400 text-sm">Select a node to view details</div>
        </div>
      </GlassCard>
    );
  }

  const getStatusIcon = () => {
    switch (node.status) {
      case 'pending':
        return <Clock className="w-5 h-5 text-slate-400" />;
      case 'running':
        return <Zap className="w-5 h-5 text-yellow-400" />;
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-400" />;
      case 'failed':
        return <AlertCircle className="w-5 h-5 text-red-400" />;
      default:
        return <Clock className="w-5 h-5 text-slate-400" />;
    }
  };

  const getStatusColor = () => {
    switch (node.status) {
      case 'pending':
        return 'text-slate-400';
      case 'running':
        return 'text-yellow-400';
      case 'completed':
        return 'text-green-400';
      case 'failed':
        return 'text-red-400';
      default:
        return 'text-slate-400';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
    >
      <GlassCard>
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center space-x-3 mb-4">
            {getStatusIcon()}
            <div>
              <h3 className="text-lg font-semibold text-slate-300">Node Inspector</h3>
              <p className="text-sm text-slate-400">Node: {node.id}</p>
            </div>
          </div>

          {/* Node Details */}
          <div className="space-y-4">
            <div>
              <div className="text-sm text-slate-400 mb-1">Label</div>
              <div className="text-slate-300 font-medium">{node.label}</div>
            </div>

            <div>
              <div className="text-sm text-slate-400 mb-1">Status</div>
              <div className={`text-lg font-semibold capitalize ${getStatusColor()}`}>
                {node.status}
              </div>
            </div>

            {node.executionTime && (
              <div>
                <div className="text-sm text-slate-400 mb-1">Execution Time</div>
                <div className="text-cyan-400 font-mono">
                  {formatDuration(node.executionTime)}
                </div>
              </div>
            )}

            {node.startedAt && (
              <div>
                <div className="text-sm text-slate-400 mb-1">Started At</div>
                <div className="text-slate-300 font-mono text-sm">
                  {formatTimestamp(node.startedAt)}
                </div>
              </div>
            )}

            {node.completedAt && (
              <div>
                <div className="text-sm text-slate-400 mb-1">Completed At</div>
                <div className="text-slate-300 font-mono text-sm">
                  {formatTimestamp(node.completedAt)}
                </div>
              </div>
            )}

            {node.error && (
              <div>
                <div className="text-sm text-slate-400 mb-1">Error</div>
                <div className="text-red-400 text-sm bg-red-500/10 p-2 rounded border border-red-500/20">
                  {node.error}
                </div>
              </div>
            )}

            {/* Raw JSON */}
            <div className="pt-4 border-t border-slate-700/50">
              <div className="text-sm text-slate-400 mb-2">Raw Data</div>
              <div className="text-xs text-slate-500 bg-slate-900/50 p-3 rounded border border-slate-700/50 font-mono overflow-x-auto">
                <pre>{JSON.stringify(node, null, 2)}</pre>
              </div>
            </div>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}
