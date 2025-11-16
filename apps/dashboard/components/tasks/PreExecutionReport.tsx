import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { GlassCard } from '@/components/ui/GlassCard';
import {
  Shield,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  DollarSign,
  Zap,
  Layers,
  TrendingUp,
  Target,
  Activity
} from 'lucide-react';

export interface PreExecutionReport {
  taskId: string;
  dagAnalysis: {
    structureRisk: {
      tooManyNodes: boolean;
      tooDeep: boolean;
      excessiveFanOut: boolean;
      unreachableNodes: boolean;
    };
    depth: number;
    fanOut: number;
    unreachable: string[];
    missingSkills: string[];
  };
  tokenEst: {
    tokens: number;
    costUSD: number;
  };
  timeEst: {
    ms: number;
  };
  riskProfile: {
    structure: {
      tooDeep: boolean;
      tooManyNodes: boolean;
      excessiveFanOut: boolean;
      unreachableNodes: boolean;
    };
    missingSkills: boolean;
    tokenOverrun: boolean;
    timeOverrun: boolean;
  };
  allowExecution: boolean;
  generatedAt: string;
  recommendations: string[];
}

interface PreExecutionReportProps {
  taskId: string;
  onClose?: () => void;
}

export function PreExecutionReport({ taskId, onClose }: PreExecutionReportProps) {
  const [report, setReport] = useState<PreExecutionReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchReport();
  }, [taskId]);

  const fetchReport = async () => {
    try {
      setLoading(true);
      const response = await fetch(`http://localhost:3080/api/tasks/${taskId}/pre-execution`);

      if (response.status === 404) {
        setError('Pre-execution report not available yet');
        return;
      }

      if (!response.ok) {
        throw new Error(`Failed to fetch report: ${response.status}`);
      }

      const data = await response.json();
      setReport(data);
    } catch (err) {
      console.error('Error fetching pre-execution report:', err);
      setError(err instanceof Error ? err.message : 'Failed to load report');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <GlassCard>
        <div className="p-6">
          <div className="flex items-center space-x-3 mb-4">
            <Shield className="w-6 h-6 text-cyan-400 animate-pulse" />
            <h3 className="text-lg font-semibold text-slate-300">Safety Analysis</h3>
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
            <AlertTriangle className="w-6 h-6 text-yellow-400" />
            <h3 className="text-lg font-semibold text-slate-300">Safety Analysis</h3>
          </div>
          <div className="text-center py-8">
            <Activity className="w-12 h-12 text-slate-500 mx-auto mb-4" />
            <p className="text-slate-400">
              {error || 'Pre-execution analysis not available'}
            </p>
            <p className="text-sm text-slate-500 mt-2">
              Analysis will be available after planning is complete
            </p>
          </div>
        </div>
      </GlassCard>
    );
  }

  const getRiskColor = (hasRisk: boolean) => hasRisk ? 'text-red-400' : 'text-green-400';
  const getRiskIcon = (hasRisk: boolean) => hasRisk ? XCircle : CheckCircle;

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
              <Shield className={`w-6 h-6 ${
                report.allowExecution ? 'text-green-400' : 'text-red-400'
              }`} />
              <div>
                <h3 className="text-lg font-semibold text-slate-300">
                  Pre-Execution Safety Analysis
                </h3>
                <p className="text-sm text-slate-400">
                  Generated {new Date(report.generatedAt).toLocaleString()}
                </p>
              </div>
            </div>

            <div className={`px-4 py-2 rounded-lg font-medium ${
              report.allowExecution
                ? 'bg-green-500/20 text-green-300 border border-green-500/30'
                : 'bg-red-500/20 text-red-300 border border-red-500/30'
            }`}>
              {report.allowExecution ? '✅ Safe to Execute' : '🚫 Execution Blocked'}
            </div>
          </div>

          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-slate-800/50 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                <span className="text-sm text-slate-400">DAG Depth</span>
              </div>
              <div className="text-2xl font-bold text-cyan-300">
                {report.dagAnalysis.depth}
              </div>
            </div>

            <div className="bg-slate-800/50 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                <TrendingUp className="w-4 h-4 text-purple-400" />
                <span className="text-sm text-slate-400">Max Fan-Out</span>
              </div>
              <div className="text-2xl font-bold text-purple-300">
                {report.dagAnalysis.fanOut}
              </div>
            </div>

            <div className="bg-slate-800/50 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                <Zap className="w-4 h-4 text-yellow-400" />
                <span className="text-sm text-slate-400">Est. Tokens</span>
              </div>
              <div className="text-2xl font-bold text-yellow-300">
                {report.tokenEst.tokens.toLocaleString()}
              </div>
            </div>

            <div className="bg-slate-800/50 rounded-lg p-4">
              <div className="flex items-center space-x-2 mb-2">
                <Clock className="w-4 h-4 text-green-400" />
                <span className="text-sm text-slate-400">Est. Time</span>
              </div>
              <div className="text-2xl font-bold text-green-300">
                {(report.timeEst.ms / 1000).toFixed(1)}s
              </div>
            </div>
          </div>

          {/* Structure Analysis */}
          <div className="mb-6">
            <h4 className="text-md font-semibold text-slate-300 mb-3 flex items-center">
              <Target className="w-4 h-4 mr-2" />
              Structure Analysis
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(report.dagAnalysis.structureRisk).map(([risk, hasRisk]) => {
                const Icon = getRiskIcon(!hasRisk);
                return (
                  <div key={risk} className="flex items-center justify-between p-3 bg-slate-800/30 rounded-lg">
                    <span className="text-sm text-slate-300 capitalize">
                      {risk.replace(/([A-Z])/g, ' $1').toLowerCase()}
                    </span>
                    <Icon className={`w-5 h-5 ${getRiskColor(hasRisk)}`} />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Risk Profile */}
          <div className="mb-6">
            <h4 className="text-md font-semibold text-slate-300 mb-3">Risk Assessment</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {Object.entries(report.riskProfile).map(([category, risks]) => {
                if (typeof risks === 'boolean') {
                  const Icon = getRiskIcon(!risks);
                  return (
                    <div key={category} className="flex items-center justify-between p-3 bg-slate-800/30 rounded-lg">
                      <span className="text-sm text-slate-300 capitalize">
                        {category.replace(/([A-Z])/g, ' $1').toLowerCase()}
                      </span>
                      <Icon className={`w-5 h-5 ${getRiskColor(risks)}`} />
                    </div>
                  );
                }
                return null;
              })}
            </div>
          </div>

          {/* Issues Found */}
          {(report.dagAnalysis.unreachable.length > 0 || report.dagAnalysis.missingSkills.length > 0) && (
            <div className="mb-6">
              <h4 className="text-md font-semibold text-slate-300 mb-3 text-red-300">Issues Detected</h4>
              <div className="space-y-2">
                {report.dagAnalysis.unreachable.length > 0 && (
                  <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                    <div className="text-sm text-red-300 font-medium">Unreachable Nodes:</div>
                    <div className="text-sm text-slate-300 mt-1">
                      {report.dagAnalysis.unreachable.join(', ')}
                    </div>
                  </div>
                )}

                {report.dagAnalysis.missingSkills.length > 0 && (
                  <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                    <div className="text-sm text-red-300 font-medium">Missing Skills:</div>
                    <div className="text-sm text-slate-300 mt-1">
                      {report.dagAnalysis.missingSkills.join(', ')}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Recommendations */}
          {report.recommendations.length > 0 && (
            <div className="mb-6">
              <h4 className="text-md font-semibold text-slate-300 mb-3">Recommendations</h4>
              <div className="space-y-2">
                {report.recommendations.map((rec, index) => (
                  <div key={index} className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                    <div className="text-sm text-blue-300">{rec}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Cost Summary */}
          <div className="bg-gradient-to-r from-purple-900/20 to-purple-800/10 border border-purple-500/20 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-slate-400">Estimated Cost</div>
                <div className="text-2xl font-bold text-purple-300">
                  ${report.tokenEst.costUSD.toFixed(4)}
                </div>
              </div>
              <DollarSign className="w-8 h-8 text-purple-400" />
            </div>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  );
}
