'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import Link from 'next/link';
import {
  LayoutDashboard,
  Bot,
  CheckSquare,
  Activity,
  Settings,
  Cpu
} from 'lucide-react';
import { cn } from '@/lib/utils';

const menuItems = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    href: '/',
    active: true
  },
  {
    id: 'tasks',
    label: 'Task Runner',
    icon: CheckSquare,
    href: '/tasks',
    active: false
  },
  {
    id: 'agents',
    label: 'Agents',
    icon: Bot,
    href: '/agents',
    active: false
  },
  {
    id: 'telemetry',
    label: 'Telemetry',
    icon: Activity,
    href: '/telemetry',
    active: false
  },
  {
    id: 'admin',
    label: 'Admin Panel',
    icon: Settings,
    href: '/admin',
    active: false
  }
];

export function Sidebar() {
  const [activeItem, setActiveItem] = useState('dashboard');

  return (
    <motion.div
      initial={{ x: -260 }}
      animate={{ x: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="fixed left-0 top-0 z-40 h-screen w-64 glass backdrop-blur-xl bg-slate-900/80 border-r border-white/10 shadow-xl shadow-cyan-500/10"
    >
      {/* Logo Section */}
      <div className="flex items-center justify-center p-6 border-b border-white/10">
        <div className="flex items-center space-x-3">
          <div className="p-2 rounded-xl bg-cyan-500/10 border border-cyan-500/20 shadow-lg shadow-cyan-500/20">
            <Cpu className="w-8 h-8 text-cyan-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold neon-text">EJaJBezjaj</h1>
            <p className="text-xs text-slate-400">OS</p>
          </div>
        </div>
      </div>

      {/* Navigation Menu */}
      <nav className="flex-1 px-4 py-6">
        <ul className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <li key={item.id}>
                <Link href={item.href}>
                  <div
                    className={cn(
                      'flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 group cursor-pointer',
                      'text-slate-400 hover:text-cyan-300 hover:bg-white/5 border border-transparent hover:border-white/10'
                    )}
                  >
                    <Icon className="w-5 h-5 transition-colors text-slate-500 group-hover:text-cyan-400" />
                    <span className="font-medium transition-colors text-slate-400 group-hover:text-cyan-300">
                      {item.label}
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Footer */}
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center space-x-3 p-3 rounded-xl bg-slate-800/50 border border-slate-700/50">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center">
            <span className="text-xs font-bold text-white">OS</span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-300 truncate">System Online</p>
            <p className="text-xs text-slate-500">v1.0.0</p>
          </div>
          <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
        </div>
      </div>
    </motion.div>
  );
}
