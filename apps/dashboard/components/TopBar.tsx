'use client';

import { motion } from 'framer-motion';
import { Bell, Search, User, Wifi, WifiOff } from 'lucide-react';
import { useState, useEffect } from 'react';

export function TopBar() {
  const [isConnected, setIsConnected] = useState(true);
  const [currentTime, setCurrentTime] = useState('');

  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      }));
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <motion.header
      initial={{ y: -60 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="h-16 glass backdrop-blur-xl bg-slate-900/80 border-b border-white/10 shadow-lg shadow-cyan-500/5 flex items-center justify-between px-6"
    >
      {/* Left Section - Search */}
      <div className="flex items-center space-x-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search EJaJBezjaj OS..."
            className="pl-10 pr-4 py-2 w-80 bg-slate-800/50 border border-slate-700/50 rounded-lg text-slate-300 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/20 transition-colors"
          />
        </div>
      </div>

      {/* Right Section */}
      <div className="flex items-center space-x-4">
        {/* Connection Status */}
        <div className="flex items-center space-x-2">
          {isConnected ? (
            <>
              <Wifi className="w-4 h-4 text-green-400" />
              <span className="text-sm text-green-400">Connected</span>
            </>
          ) : (
            <>
              <WifiOff className="w-4 h-4 text-red-400" />
              <span className="text-sm text-red-400">Disconnected</span>
            </>
          )}
        </div>

        {/* Time */}
        <div className="text-sm text-slate-400 font-mono">
          {currentTime}
        </div>

        {/* Notifications */}
        <button className="relative p-2 rounded-lg hover:bg-white/10 transition-colors group">
          <Bell className="w-5 h-5 text-slate-400 group-hover:text-cyan-400 transition-colors" />
          <span className="absolute -top-1 -right-1 w-3 h-3 bg-cyan-500 rounded-full border-2 border-slate-900"></span>
        </button>

        {/* User Menu */}
        <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer group">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center">
            <User className="w-4 h-4 text-white" />
          </div>
          <div className="hidden md:block">
            <p className="text-sm font-medium text-slate-300 group-hover:text-cyan-300 transition-colors">System Admin</p>
            <p className="text-xs text-slate-500">EJaJBezjaj OS</p>
          </div>
        </div>
      </div>
    </motion.header>
  );
}
