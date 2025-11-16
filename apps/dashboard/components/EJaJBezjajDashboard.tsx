'use client';

import { motion } from 'framer-motion';
import { Activity, Bot, Cpu, Database, Settings, Terminal, Zap } from 'lucide-react';

export function EJaJBezjajDashboard() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <header className="glass-card neon-border p-6 mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="neon-glow p-3 rounded-lg bg-cyan-500/10">
              <Cpu className="w-8 h-8 text-cyan-400" />
            </div>
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-cyan-400 to-blue-400 bg-clip-text text-transparent">
                EJaJBezjaj OS
              </h1>
              <p className="text-slate-400">Futuristic Multi-Agent System</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-green-400">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-sm">System Online</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 px-6">
        {/* Left Column - System Status */}
        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card p-6"
          >
            <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2">
              <Activity className="w-5 h-5 text-cyan-400" />
              <span>System Health</span>
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">CPU Usage</span>
                <span className="text-green-400">23%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Memory</span>
                <span className="text-yellow-400">67%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Agents Active</span>
                <span className="text-cyan-400">5/8</span>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass-card p-6"
          >
            <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2">
              <Bot className="w-5 h-5 text-purple-400" />
              <span>Active Agents</span>
            </h3>
            <div className="space-y-2">
              {['EJaJBezjajSupervisor', 'EJaJBezjajPlanner', 'WorkerPool-1', 'WorkerPool-2'].map((agent, index) => (
                <div key={agent} className="flex items-center justify-between p-2 rounded bg-slate-800/50">
                  <span className="text-sm">{agent}</span>
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Center Column - Main Dashboard */}
        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass-card p-6"
          >
            <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2">
              <Terminal className="w-5 h-5 text-green-400" />
              <span>System Logs</span>
            </h3>
            <div className="terminal-text text-xs space-y-1 max-h-64 overflow-y-auto">
              <div>[2025-11-15 23:30:01] EJaJBezjaj OS initialized</div>
              <div>[2025-11-15 23:30:02] Loading supervisor configuration</div>
              <div>[2025-11-15 23:30:03] Agent pool started with 4 workers</div>
              <div>[2025-11-15 23:30:04] WebSocket server listening on port 3001</div>
              <div>[2025-11-15 23:30:05] Dashboard connected to backend</div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="glass-card p-6"
          >
            <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2">
              <Zap className="w-5 h-5 text-yellow-400" />
              <span>Token Usage</span>
            </h3>
            <div className="text-center">
              <div className="text-3xl font-bold text-cyan-400 mb-2">12,847</div>
              <div className="text-sm text-slate-400">Tokens used today</div>
              <div className="mt-4 h-2 bg-slate-700 rounded-full overflow-hidden">
                <div className="h-full w-3/4 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full"></div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Right Column - Quick Actions */}
        <div className="space-y-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="glass-card p-6"
          >
            <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2">
              <Settings className="w-5 h-5 text-orange-400" />
              <span>Quick Actions</span>
            </h3>
            <div className="space-y-3">
              <button className="w-full p-3 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 rounded-lg transition-colors text-left">
                Create New Task
              </button>
              <button className="w-full p-3 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/30 rounded-lg transition-colors text-left">
                Spawn Agent
              </button>
              <button className="w-full p-3 bg-green-500/10 hover:bg-green-500/20 border border-green-500/30 rounded-lg transition-colors text-left">
                View Telemetry
              </button>
              <button className="w-full p-3 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/30 rounded-lg transition-colors text-left">
                Admin Panel
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="glass-card p-6"
          >
            <h3 className="text-lg font-semibold mb-4 flex items-center space-x-2">
              <Database className="w-5 h-5 text-blue-400" />
              <span>Database Status</span>
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Tasks</span>
                <span className="text-cyan-400">24</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Events</span>
                <span className="text-purple-400">156</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Agents</span>
                <span className="text-green-400">8</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
