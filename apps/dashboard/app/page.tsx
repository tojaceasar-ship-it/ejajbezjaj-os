'use client';

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { GlassCard } from '@/components/ui/GlassCard';
import { useEventStream } from '@/lib/useEventStream';
import { getSystemStatus, getAgents, type SystemStatus, type AgentsResponse } from '@/lib/api';
import { Activity, Bot, Cpu, Database, Zap, Terminal, Wifi, WifiOff } from 'lucide-react';

function formatUptime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return `${hours}h ${minutes}m`;
}

function formatTimestamp(timestamp: string): string {
  return new Date(timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

export default function Home() {
  const { events, connected } = useEventStream();
  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [agentsData, setAgentsData] = useState<AgentsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const eventStreamRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [status, agents] = await Promise.all([
          getSystemStatus(),
          getAgents()
        ]);
        setSystemStatus(status);
        setAgentsData(agents);
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    // Refresh data every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  // Auto-scroll event stream when new events arrive
  useEffect(() => {
    if (eventStreamRef.current) {
      eventStreamRef.current.scrollTop = eventStreamRef.current.scrollHeight;
    }
  }, [events]);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-8"
      >
        <h1 className="text-4xl font-bold neon-text mb-2">EJaJBezjaj OS Dashboard</h1>
        <p className="text-slate-400">Real-time monitoring and control of the multi-agent system</p>

        {/* Connection Status */}
        <div className="flex items-center space-x-4 mt-4">
          <div className="flex items-center space-x-2">
            {connected ? (
              <>
                <Wifi className="w-4 h-4 text-green-400" />
                <span className="text-sm text-green-400">Backend Connected</span>
              </>
            ) : (
              <>
                <WifiOff className="w-4 h-4 text-red-400" />
                <span className="text-sm text-red-400">Backend Disconnected</span>
              </>
            )}
          </div>
          {systemStatus && (
            <div className="text-sm text-slate-500">
              Uptime: {formatUptime(systemStatus.uptime / 1000)}
            </div>
          )}
        </div>
      </motion.div>

      {/* Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* System Status Panel */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <GlassCard>
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
                <Activity className="w-6 h-6 text-cyan-400" />
              </div>
              <h3 className="text-xl font-semibold text-cyan-300">System Status</h3>
            </div>

            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Status</span>
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                  <span className="text-green-400 font-medium">Online</span>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-400">Supervisor</span>
                <span className={`font-medium ${
                  systemStatus?.supervisor === 'online' ? 'text-green-400' : 'text-red-400'
                }`}>
                  {systemStatus?.supervisor || 'Loading...'}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-400">Planner</span>
                <span className={`font-medium ${
                  systemStatus?.planner === 'online' ? 'text-green-400' : 'text-red-400'
                }`}>
                  {systemStatus?.planner || 'Loading...'}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-400">Worker Pool</span>
                <span className={`font-medium ${
                  systemStatus?.workerPool === 'active' ? 'text-green-400' :
                  systemStatus?.workerPool === 'idle' ? 'text-yellow-400' : 'text-red-400'
                }`}>
                  {systemStatus?.workerPool || 'Loading...'}
                </span>
              </div>
            </div>
          </GlassCard>
        </motion.div>

        {/* Agents Online Panel */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <GlassCard>
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 rounded-lg bg-purple-500/10 border border-purple-500/20">
                <Bot className="w-6 h-6 text-purple-400" />
              </div>
              <h3 className="text-xl font-semibold text-purple-300">Agents Online</h3>
            </div>

            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Active Agents</span>
                <span className="text-purple-300 font-medium">
                  {agentsData?.active.length || 0}/{agentsData?.total || 0}
                </span>
              </div>

              <div className="space-y-2 max-h-32 overflow-y-auto">
                {agentsData ? (
                  [...agentsData.static, ...agentsData.dynamic].map((agent) => (
                    <div key={agent.id} className="flex items-center justify-between p-2 rounded-lg bg-slate-800/30 border border-slate-700/50">
                      <span className="text-sm text-slate-300 truncate">{agent.name}</span>
                      <div className={`w-2 h-2 rounded-full ${
                        agent.status === 'busy' ? 'bg-yellow-400' :
                        agent.status === 'idle' ? 'bg-slate-500' : 'bg-green-400 animate-pulse'
                      }`}></div>
                    </div>
                  ))
                ) : (
                  <div className="text-sm text-slate-500 text-center py-4">Loading agents...</div>
                )}
              </div>
            </div>
          </GlassCard>
        </motion.div>

        {/* Event Stream Panel */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
        >
          <GlassCard>
            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2 rounded-lg bg-green-500/10 border border-green-500/20">
                <Terminal className="w-6 h-6 text-green-400" />
              </div>
              <h3 className="text-xl font-semibold text-green-300">Event Stream</h3>
              <div className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400 animate-pulse' : 'bg-red-400'}`}></div>
            </div>

            <div className="space-y-2 max-h-48 overflow-y-auto" ref={eventStreamRef}>
              {events.length === 0 ? (
                <div className="text-sm text-slate-500 text-center py-4">
                  {connected ? 'Waiting for events...' : 'Connecting to event stream...'}
                </div>
              ) : (
                events.map((event, index) => (
                  <div key={index} className="flex items-start space-x-2 text-xs">
                    <span className="text-slate-500 font-mono">
                      {formatTimestamp(event.timestamp)}
                    </span>
                    <div className={`flex-1 p-2 rounded border ${
                      event.type === 'supervisor_ready' || event.type === 'planner_ready' || event.type === 'worker_pool_ready' ?
                        'bg-green-500/10 border-green-500/20 text-green-300' :
                      event.type === 'heartbeat' ?
                        'bg-blue-500/10 border-blue-500/20 text-blue-300' :
                      'bg-slate-500/10 border-slate-500/20 text-slate-300'
                    }`}>
                      <div className="font-medium">{event.type}</div>
                      {event.data && (
                        <div className="text-slate-400 mt-1">
                          {typeof event.data === 'string' ? event.data :
                           JSON.stringify(event.data, null, 2).length < 100 ?
                             JSON.stringify(event.data, null, 2) : 'Complex data'}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </GlassCard>
        </motion.div>
      </div>

      {/* Quick Stats Row */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
        className="grid grid-cols-1 md:grid-cols-4 gap-4"
      >
        <GlassCard className="p-4">
          <div className="flex items-center space-x-3">
            <Cpu className="w-5 h-5 text-cyan-400" />
            <div>
              <div className="text-2xl font-bold text-cyan-300">
                {agentsData?.total || 0}
              </div>
              <div className="text-xs text-slate-400">Total Agents</div>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center space-x-3">
            <Database className="w-5 h-5 text-purple-400" />
            <div>
              <div className="text-2xl font-bold text-purple-300">
                {agentsData?.active.length || 0}
              </div>
              <div className="text-xs text-slate-400">Active Agents</div>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center space-x-3">
            <Zap className="w-5 h-5 text-yellow-400" />
            <div>
              <div className="text-2xl font-bold text-yellow-300">
                {events.length}
              </div>
              <div className="text-xs text-slate-400">Events Received</div>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center space-x-3">
            <Activity className="w-5 h-5 text-green-400" />
            <div>
              <div className="text-2xl font-bold text-green-300">
                {connected ? 'Online' : 'Offline'}
              </div>
              <div className="text-xs text-slate-400">Connection Status</div>
            </div>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  );
}
