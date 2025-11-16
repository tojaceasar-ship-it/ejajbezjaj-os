import { motion } from 'framer-motion';
import { TokenAggregation } from '@/lib/tokenStore';
import { FileText, DollarSign, Zap, Clock } from 'lucide-react';

interface TaskCostListProps {
  taskStats: Record<string, TokenAggregation>;
  loading: boolean;
}

export function TaskCostList({ taskStats, loading }: TaskCostListProps) {
  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center space-x-3">
          <FileText className="w-6 h-6 text-purple-400" />
          <h2 className="text-xl font-semibold text-slate-300">Task Cost Analysis</h2>
        </div>
        <div className="animate-pulse space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 bg-white/5 rounded-lg"></div>
          ))}
        </div>
      </div>
    );
  }

  const tasks = Object.entries(taskStats).sort(([, a], [, b]) => b.totalCost - a.totalCost);

  if (!tasks.length) {
    return (
      <div className="space-y-6">
        <div className="flex items-center space-x-3">
          <FileText className="w-6 h-6 text-purple-400" />
          <h2 className="text-xl font-semibold text-slate-300">Task Cost Analysis</h2>
        </div>
        <div className="flex items-center justify-center h-64 bg-white/5 rounded-lg">
          <div className="text-center">
            <FileText className="w-12 h-12 text-slate-500 mx-auto mb-4" />
            <p className="text-slate-400">No task data available</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3">
        <FileText className="w-6 h-6 text-purple-400" />
        <h2 className="text-xl font-semibold text-slate-300">Task Cost Analysis</h2>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg p-4">
          <div className="text-2xl font-bold text-purple-300">
            {tasks.length}
          </div>
          <div className="text-sm text-slate-400">Active Tasks</div>
        </div>

        <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-lg p-4">
          <div className="text-2xl font-bold text-cyan-300">
            {tasks.reduce((sum, [, stats]) => sum + stats.totalTokens, 0).toLocaleString()}
          </div>
          <div className="text-sm text-slate-400">Total Tokens Used</div>
        </div>

        <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-4">
          <div className="text-2xl font-bold text-red-300">
            ${tasks.reduce((sum, [, stats]) => sum + stats.totalCost, 0).toFixed(2)}
          </div>
          <div className="text-sm text-slate-400">Total Cost</div>
        </div>
      </div>

      {/* Task Table */}
      <div className="bg-gradient-to-br from-slate-900/50 to-slate-800/30 rounded-lg border border-white/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-white/5">
              <tr>
                <th className="px-6 py-4 text-left text-sm font-medium text-slate-300">Task ID</th>
                <th className="px-6 py-4 text-right text-sm font-medium text-slate-300">
                  <div className="flex items-center justify-end space-x-1">
                    <Zap className="w-4 h-4 text-cyan-400" />
                    <span>Tokens</span>
                  </div>
                </th>
                <th className="px-6 py-4 text-right text-sm font-medium text-slate-300">
                  <div className="flex items-center justify-end space-x-1">
                    <DollarSign className="w-4 h-4 text-purple-400" />
                    <span>Cost</span>
                  </div>
                </th>
                <th className="px-6 py-4 text-right text-sm font-medium text-slate-300">Calls</th>
                <th className="px-6 py-4 text-right text-sm font-medium text-slate-300">Avg Cost/Call</th>
                <th className="px-6 py-4 text-right text-sm font-medium text-slate-300">
                  <div className="flex items-center justify-end space-x-1">
                    <Clock className="w-4 h-4 text-green-400" />
                    <span>Last Activity</span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {tasks.map(([taskId, stats], index) => (
                <motion.tr
                  key={taskId}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                  className="hover:bg-white/5 transition-colors"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center">
                        <FileText className="w-4 h-4 text-purple-400" />
                      </div>
                      <div>
                        <div className="font-medium text-slate-300 font-mono text-sm">
                          {taskId.length > 20 ? `${taskId.substring(0, 17)}...` : taskId}
                        </div>
                        <div className="text-sm text-slate-500">Task</div>
                      </div>
                    </div>
                  </td>

                  <td className="px-6 py-4 text-right">
                    <div className="text-cyan-300 font-mono">
                      {stats.totalTokens.toLocaleString()}
                    </div>
                    <div className="text-xs text-slate-500">
                      {stats.tokensInput.toLocaleString()} in / {stats.tokensOutput.toLocaleString()} out
                    </div>
                  </td>

                  <td className="px-6 py-4 text-right">
                    <div className={`font-mono font-bold ${
                      stats.totalCost > 0.1 ? 'text-red-300' :
                      stats.totalCost > 0.01 ? 'text-yellow-300' : 'text-green-300'
                    }`}>
                      ${stats.totalCost.toFixed(4)}
                    </div>
                  </td>

                  <td className="px-6 py-4 text-right">
                    <div className="text-slate-300 font-mono">
                      {stats.callCount}
                    </div>
                  </td>

                  <td className="px-6 py-4 text-right">
                    <div className="text-slate-400 font-mono">
                      ${stats.averageCostPerCall.toFixed(4)}
                    </div>
                  </td>

                  <td className="px-6 py-4 text-right">
                    <div className="text-slate-400 text-sm">
                      {new Date(stats.lastActivity).toLocaleString()}
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Cost Analysis */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-gradient-to-br from-red-900/20 to-red-800/10 border border-red-500/20 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-red-300 mb-2">Most Expensive Task</h3>
          {tasks.length > 0 && (
            <div className="text-slate-300">
              <div className="font-medium font-mono text-sm">
                {tasks[0][0].length > 25 ? `${tasks[0][0].substring(0, 22)}...` : tasks[0][0]}
              </div>
              <div className="text-sm text-slate-400">
                ${(tasks[0][1].totalCost).toFixed(4)} total cost
              </div>
            </div>
          )}
        </div>

        <div className="bg-gradient-to-br from-green-900/20 to-green-800/10 border border-green-500/20 rounded-lg p-4">
          <h3 className="text-lg font-semibold text-green-300 mb-2">Most Token-Efficient Task</h3>
          {tasks.length > 0 && (
            <div className="text-slate-300">
              <div className="font-medium font-mono text-sm">
                {tasks[tasks.length - 1][0].length > 25 ? `${tasks[tasks.length - 1][0].substring(0, 22)}...` : tasks[tasks.length - 1][0]}
              </div>
              <div className="text-sm text-slate-400">
                ${(tasks[tasks.length - 1][1].averageCostPerCall).toFixed(4)} avg cost per call
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
