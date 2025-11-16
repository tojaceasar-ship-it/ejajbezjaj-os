'use client';

import { motion } from 'framer-motion';
import { Task } from '@/lib/api';
import { Play, CheckCircle, Clock, AlertCircle, Loader2 } from 'lucide-react';

interface TaskListProps {
  tasks: Task[];
  onTaskSelect: (taskId: string) => void;
}

const getStatusIcon = (status: Task['status']) => {
  switch (status) {
    case 'pending':
      return <Clock className="w-4 h-4 text-slate-400" />;
    case 'planning':
      return <Loader2 className="w-4 h-4 text-yellow-400 animate-spin" />;
    case 'running':
      return <Play className="w-4 h-4 text-blue-400" />;
    case 'completed':
    case 'done':
      return <CheckCircle className="w-4 h-4 text-green-400" />;
    case 'failed':
    case 'error':
      return <AlertCircle className="w-4 h-4 text-red-400" />;
    default:
      return <Clock className="w-4 h-4 text-slate-400" />;
  }
};

const getStatusColor = (status: Task['status']) => {
  switch (status) {
    case 'pending':
      return 'text-slate-400';
    case 'planning':
      return 'text-yellow-400';
    case 'running':
      return 'text-blue-400';
    case 'completed':
    case 'done':
      return 'text-green-400';
    case 'failed':
    case 'error':
      return 'text-red-400';
    default:
      return 'text-slate-400';
  }
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export function TaskList({ tasks, onTaskSelect }: TaskListProps) {
  if (tasks.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="text-slate-500 text-lg mb-2">No tasks found</div>
        <div className="text-slate-400">Create your first task to get started</div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {tasks.map((task, index) => (
        <motion.div
          key={task.id}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: index * 0.1 }}
          className="p-4 rounded-lg bg-slate-800/30 border border-slate-700/50 hover:bg-slate-800/50 hover:border-slate-600/50 transition-all cursor-pointer group"
          onClick={() => onTaskSelect(task.id)}
        >
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-3 mb-2">
                {getStatusIcon(task.status)}
                <div className={`text-sm font-medium ${getStatusColor(task.status)} capitalize`}>
                  {task.status}
                </div>
                <div className="text-xs text-slate-500">
                  {formatDate(task.createdAt)}
                </div>
              </div>

              <div className="text-slate-300 font-medium mb-1">
                {task.description}
              </div>

              <div className="text-xs text-slate-500 font-mono">
                ID: {task.id}
              </div>
            </div>

            <div className="flex items-center space-x-2 ml-4">
              <div className="text-xs text-slate-400">
                {task.events.length} events
              </div>
              <div className="w-2 h-2 rounded-full bg-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            </div>
          </div>

          {/* Progress bar for running tasks */}
          {task.status === 'running' && task.progress !== undefined && (
            <div className="mt-3">
              <div className="flex justify-between text-xs text-slate-400 mb-1">
                <span>Progress</span>
                <span>{task.progress}%</span>
              </div>
              <div className="w-full bg-slate-700 rounded-full h-1.5">
                <div
                  className="bg-cyan-400 h-1.5 rounded-full transition-all duration-300"
                  style={{ width: `${task.progress}%` }}
                ></div>
              </div>
            </div>
          )}
        </motion.div>
      ))}
    </div>
  );
}
