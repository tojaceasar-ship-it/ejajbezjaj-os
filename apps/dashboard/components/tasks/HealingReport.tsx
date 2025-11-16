import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { GlassCard } from '@/components/ui/GlassCard';
import {
  Wrench,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Zap,
  Layers,
  TrendingUp,
  Activity,
  GitBranch,
  Shield,
  Target
} from 'lucide-react';

export interface HealingReport {
  taskId: string;
  appliedPatches: string[];
  healedPlan: {
    nodes: Array<{ id: string; label: string; status: string }>;
    edges: Array<{ from: string; to: string }>;
  };
  riskAfter: {
    remainingRisks: string[];
    improvements: string[];
  };
  allowExecution: boolean;
  healingStats: {
    nodesRemoved: number;
    edgesRemoved: number;
    skillsResolved: number;
    depthReduced: number;
    fanOutReduced: number;
  };
  generatedAt: string;
}

interface HealingReportProps {
  taskId: string;
  onClose?: () => void;
}

export function HealingReport({ taskId, onClose }: HealingReportProps) {
  const [report, setReport] = useState<HealingReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchReport();
  }, [taskId]);

  const fetchReport = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:3080/api/tasks/${taskId}/healing`);

      if (response.status === 404) {
        setError('Auto-healing report not available');
        return;
      }

      if (!response.ok) {
        throw new Error(`Failed to fetch healing report: ${response.status}`);
      }

      const data = await response.json();
      setReport(data);
    } catch (err) {
      console.error('Error fetching healing report:', err);
      setError(err instanceof Error ? err.message : 'Failed to load healing report');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <GlassCard>
        <div className="p-6">
          <div className="flex items-center space-x-3 mb-4">
            <Wrench className="w-6 h-6 text-orange-400 animate-pulse" />
            <h3 className="text-lg font-semibold text-slate-300">Auto-Healer</h3>
          </div>
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-white/10 rounded w-3/4"></div>
            <div className="h-4 bg-white/10 rounded w-1/2"></div>
            <div className="h-20 bg-white/5 rounded"></div>
          </div>
        </div>
      </GlassCard>
    );
  }

  if (error || !report) {
    return (
      <GlassCard>
        <div className="p-6">
          <div className="flex items-center space-x-3 mb-4">
            <Wrench className="w-6 h-6 text-orange-400" />
            <h3 className="text-lg font-semibold text-slate-300">Auto-Healer</h3>
          </div>
          <div className="text-center py-8">
            <Shield className="w-12 h-12 text-slate-500 mx-auto mb-4" />
            <p className="text-slate-400">
              {error || 'Auto-healing report not available'}
            </p>
            <p className="text-sm text-slate-500 mt-2">
              Healing occurs after safety analysis if issues are detected
            </p>
          </div>
        </div>
      </GlassCard>
    );
  }

  const getPatchIcon = (patch: string) => {
    switch (patch) {
      case 'pruned_unreachable_nodes':
        return <Target className="w-4 h-4 text-red-400" />;
      case 'spawned_missing_agents':
        return <Zap className="w-4 h-4 text-yellow-400" />;
      case 'flattened_dag':
        return <Layers className="w-4 h-4 text-blue-400" />;
      case 'fanout_reduced':
        return <TrendingUp className="w-4 h-4 text-purple-400" />;
      case 'token_optimized':
        return <Activity className="w-4 h-4 text-green-400" />;
      case 'safety_nodes_added':
        return <Shield className="w-4 h-4 text-cyan-400" />;
      default:
        return <Wrench className="w-4 h-4 text-orange-400" />;
    }
  };

  const getPatchDescription = (patch: string): string => {
    switch (patch) {
      case 'pruned_unreachable_nodes':
        return 'Removed unreachable nodes from DAG';
      case 'spawned_missing_agents':
        return 'Spawned agents for missing skills';
      case 'flattened_dag':
        return 'Reduced DAG depth by flattening structure';
      case 'fanout_reduced':
        return 'Limited node fan-out to improve performance';
      case 'token_optimized':
        return 'Optimized for token efficiency';
      case 'safety_nodes_added':
        return 'Added validation and safety nodes';
      default:
        return 'Applied healing patch';
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <GlassCard className={`border-2 ${
        report.allowExecution
          ? 'border-green-500/30 bg-green-500/5'
          : 'border-red-500/30 bg-red-500/5'
      }`}>
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-3">
              <Wrench className={`w-6 h-6 ${
                report.allowExecution ? 'text-green-400' : 'text-orange-400'
              }`} />
              <div>
                <h3 className="text-lg font-semibold text-slate-300">
                  Auto-Healer PRO
                </h3>
                <p className="text-sm text-slate-400">
                  Applied {report.appliedPatches.length} healing patches • Generated {new Date(report.generatedAt).toLocaleString()}
                </p>
              </div>
            </div>

            <div className={`px-4 py-2 rounded-lg font-medium ${
              report.allowExecution
                ? 'bg-green-500/20 text-green-300 border border-green-500/30'
                : 'bg-red-500/20 text-red-300 border border-red-500/30'
            }`}>
              {report.allowExecution ? '✅ Healed & Safe' : '❌ Healing Failed'}
            </div>
          </div>

          {/* Healing Statistics */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
            {Object.entries(report.healingStats).map(([stat, value]) => {
              if (value === 0) return null;
              return (
                <div key={stat} className="bg-slate-800/50 rounded-lg p-3 text-center">
                  <div className="text-lg font-bold text-orange-300">
                    {value}
                  </div>
                  <div className="text-xs text-slate-400 capitalize">
                    {stat.replace(/([A-Z])/g, ' $1').toLowerCase()}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Applied Patches */}
          <div className="mb-6">
            <h4 className="text-md font-semibold text-slate-300 mb-3 flex items-center">
              <GitBranch className="w-4 h-4 mr-2" />
              Applied Healing Patches ({report.appliedPatches.length})
            </h4>

            {report.appliedPatches.length > 0 ? (
              <div className="space-y-2">
                {report.appliedPatches.map((patch, index) => (
                  <motion.div
                    key={patch}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className="flex items-center space-x-3 p-3 bg-slate-800/30 rounded-lg border border-orange-500/20"
                  >
                    {getPatchIcon(patch)}
                    <div className="flex-1">
                      <div className="text-sm font-medium text-slate-300 capitalize">
                        {patch.replace(/_/g, ' ')}
                      </div>
                      <div className="text-xs text-slate-400">
                        {getPatchDescription(patch)}
                      </div>
                    </div>
                    <CheckCircle className="w-5 h-5 text-green-400" />
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4 text-slate-500">
                No patches were applied - DAG was already safe
              </div>
            )}
          </div>

          {/* Risk Assessment After Healing */}
          <div className="mb-6">
            <h4 className="text-md font-semibold text-slate-300 mb-3">Risk Assessment After Healing</h4>

            {/* Improvements */}
            {report.riskAfter.improvements.length > 0 && (
              <div className="mb-4">
                <h5 className="text-sm font-medium text-green-300 mb-2">Improvements Made:</h5>
                <div className="space-y-1">
                  {report.riskAfter.improvements.map((improvement, index) => (
                    <div key={index} className="flex items-center space-x-2 text-sm text-green-300">
                      <CheckCircle className="w-4 h-4" />
                      <span>{improvement.replace(/_/g, ' ')}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Remaining Risks */}
            {report.riskAfter.remainingRisks.length > 0 && (
              <div>
                <h5 className="text-sm font-medium text-red-300 mb-2">Remaining Risks:</h5>
                <div className="space-y-1">
                  {report.riskAfter.remainingRisks.map((risk, index) => (
                    <div key={index} className="flex items-center space-x-2 text-sm text-red-300">
                      <AlertTriangle className="w-4 h-4" />
                      <span>{risk.replace(/_/g, ' ')}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {report.riskAfter.improvements.length === 0 && report.riskAfter.remainingRisks.length === 0 && (
              <div className="text-center py-4 text-slate-500">
                No risks detected after healing process
              </div>
            )}
          </div>

          {/* Healed DAG Summary */}
          <div className="bg-gradient-to-r from-orange-900/20 to-orange-800/10 border border-orange-500/20 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-slate-400">Healed DAG Structure</div>
                <div className="text-lg font-bold text-orange-300">
                  {report.healedPlan.nodes.length} nodes, {report.healedPlan.edges.length} edges
                </div>
              </div>
              <Wrench className="w-8 h-8 text-orange-400" />
            </div>

            {report.appliedPatches.length > 0 && (
              <div className="mt-3 pt-3 border-t border-orange-500/20">
                <div className="text-xs text-slate-400">
                  Healing transformed the original DAG structure for safer execution
                </div>
              </div>
            )}
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}
