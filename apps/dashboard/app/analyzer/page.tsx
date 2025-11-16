'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { GlassCard } from '@/components/ui/GlassCard';
import { TokenTimeline } from '@/components/analyzer/TokenTimeline';
import { AgentEfficiency } from '@/components/analyzer/AgentEfficiency';
import { TaskCostList } from '@/components/analyzer/TaskCostList';
import { CostSummary } from '@/components/analyzer/CostSummary';
import { useTokenStore, tokenApi } from '@/lib/tokenStore';
import { useEventStream } from '@/lib/useEventStream';
import { BarChart3, TrendingUp, Users, DollarSign } from 'lucide-react';

export default function AnalyzerPage() {
  const [activePanel, setActivePanel] = useState<'timeline' | 'costs' | 'agents'>('timeline');
  const [loading, setLoading] = useState(true);

  const {
    tokens,
    taskStats,
    agentStats,
    timeline,
    stats,
    setTokens,
    setTaskStats,
    setAgentStats,
    setTimeline,
    setStats,
    updateFromEvent,
    setLoading: setStoreLoading,
    setError
  } = useTokenStore();

  const { events } = useEventStream();

  // Load initial data
  useEffect(() => {
    const loadData = async () => {
      try {
        setStoreLoading(true);

        // Load data in parallel
        const [
          recentTokens,
          allTaskStats,
          allAgentStats,
          timelineData,
          statsData
        ] = await Promise.all([
          tokenApi.fetchRecent(100),
          tokenApi.fetchAllTaskStats(),
          tokenApi.fetchAllAgentStats(),
          tokenApi.fetchTimeline(24),
          tokenApi.fetchStats()
        ]);

        setTokens(recentTokens);
        setTaskStats(allTaskStats);
        setAgentStats(allAgentStats);
        setTimeline(timelineData);
        setStats(statsData);

      } catch (error) {
        console.error('Failed to load analyzer data:', error);
        setError('Failed to load analyzer data');
      } finally {
        setStoreLoading(false);
        setLoading(false);
      }
    };

    loadData();

    // Refresh data every 30 seconds
    const interval = setInterval(loadData, 30000);
    return () => clearInterval(interval);
  }, []);

  // Listen for real-time token events
  useEffect(() => {
    events.forEach(event => {
      if (event.type === 'token_usage') {
        updateFromEvent(event);
      }
    });
  }, [events, updateFromEvent]);

  const panels = [
    {
      id: 'timeline' as const,
      name: 'Token Timeline',
      icon: TrendingUp,
      description: 'Real-time token usage over time'
    },
    {
      id: 'costs' as const,
      name: 'Cost Overview',
      icon: DollarSign,
      description: 'Task and system cost analysis'
    },
    {
      id: 'agents' as const,
      name: 'Agent Efficiency',
      icon: Users,
      description: 'Agent performance and cost metrics'
    }
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-4xl font-bold neon-text">Token & Cost Analyzer PRO</h1>
          <p className="text-slate-400">
            Real-time LLM token usage, cost tracking, and performance analytics
          </p>
        </div>

        <div className="flex items-center space-x-2 px-4 py-2 bg-purple-500/10 border border-purple-500/20 rounded-lg">
          <BarChart3 className="w-4 h-4 text-purple-400" />
          <span className="text-purple-300 font-medium">Live Data</span>
        </div>
      </motion.div>

      {/* Cost Summary Cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
      >
        <CostSummary stats={stats} loading={loading} />
      </motion.div>

      {/* Panel Navigation */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.2 }}
        className="flex space-x-4"
      >
        {panels.map((panel) => {
          const Icon = panel.icon;
          return (
            <button
              key={panel.id}
              onClick={() => setActivePanel(panel.id)}
              className={`flex items-center space-x-3 px-6 py-4 rounded-xl transition-all duration-300 ${
                activePanel === panel.id
                  ? 'bg-cyan-500/10 border border-cyan-500/30 shadow-lg shadow-cyan-500/10'
                  : 'bg-white/5 border border-white/10 hover:bg-white/10'
              }`}
            >
              <Icon className={`w-5 h-5 ${
                activePanel === panel.id ? 'text-cyan-400' : 'text-slate-400'
              }`} />
              <div className="text-left">
                <div className={`font-medium ${
                  activePanel === panel.id ? 'text-cyan-300' : 'text-slate-300'
                }`}>
                  {panel.name}
                </div>
                <div className="text-xs text-slate-400">
                  {panel.description}
                </div>
              </div>
            </button>
          );
        })}
      </motion.div>

      {/* Active Panel Content */}
      <motion.div
        key={activePanel}
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.3 }}
        className="grid grid-cols-1 gap-6"
      >
        <GlassCard>
          <div className="p-6">
            {activePanel === 'timeline' && (
              <TokenTimeline
                timeline={timeline}
                loading={loading}
              />
            )}

            {activePanel === 'costs' && (
              <TaskCostList
                taskStats={taskStats}
                loading={loading}
              />
            )}

            {activePanel === 'agents' && (
              <AgentEfficiency
                agentStats={agentStats}
                loading={loading}
              />
            )}
          </div>
        </GlassCard>
      </motion.div>
    </div>
  );
}
