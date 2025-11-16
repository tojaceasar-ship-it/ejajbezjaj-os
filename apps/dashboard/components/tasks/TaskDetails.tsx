'use client';

import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { GlassCard } from '@/components/ui/GlassCard';
import { useEventStream } from '@/lib/useEventStream';
import { getTask, type Task } from '@/lib/api';
import { Activity, Clock, CheckCircle, AlertCircle, Play, Loader2, Terminal, GitBranch } from 'lucide-react';
import Link from 'next/link';
import { PreExecutionReport } from './PreExecutionReport';
import { HealingReport } from './HealingReport';

interface TaskDetailsProps {
  taskId: string;
  onBack: () => void;
}

const getStatusIcon = (status: Task['status']) => {
  switch (status) {
    case 'pending':
      return <Clock className="w-5 h-5 text-slate-400" />;
    case 'planning':
      return <Loader2 className="w-5 h-5 text-yellow-400 animate-spin" />;
    case 'running':
      return <Play className="w-5 h-5 text-blue-400" />;
    case 'completed':
    case 'done':
      return <CheckCircle className="w-5 h-5 text-green-400" />;
    case 'failed':
    case 'error':
      return <AlertCircle className="w-5 h-5 text-red-400" />;
    default:
      return <Clock className="w-5 h-5 text-slate-400" />;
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

const formatTimestamp = (timestamp: string | number) => {
  return new Date(typeof timestamp === 'string' ? parseInt(timestamp) : timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};

export function TaskDetails({ taskId, onBack }: TaskDetailsProps) {
  const { events } = useEventStream();
  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoading] = useState(true);
  const eventsEndRef = useRef<HTMLDivElement>(null);

  // Filter events for this specific task
  const taskEvents = events.filter(event =>
    event.data && typeof event.data === 'object' && event.data.taskId === taskId
  );

  // Combine stored events with live events
  const allEvents = task ? [...task.events, ...taskEvents] : taskEvents;

  const scrollToBottom = () => {
    eventsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [allEvents]);

  useEffect(() => {
    const fetchTask = async () => {
      try {
        const taskData = await getTask(taskId);
        setTask(taskData);
      } catch (error) {
        console.error('Failed to fetch task:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchTask();

    // Refresh task data every 2 seconds
    const interval = setInterval(fetchTask, 2000);
    return () => clearInterval(interval);
  }, [taskId]);

  if (loading) {
    return (
      <GlassCard>
        <div className="p-8 text-center">
          <Loader2 className="w-8 h-8 text-cyan-400 animate-spin mx-auto mb-4" />
          <div className="text-slate-400">Loading task details...</div>
        </div>
      </GlassCard>
    );
  }

  if (!task) {
    return (
      <GlassCard>
        <div className="p-8 text-center">
          <AlertCircle className="w-8 h-8 text-red-400 mx-auto mb-4" />
          <div className="text-slate-400">Task not found</div>
        </div>
      </GlassCard>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Task Info Panel */}
      <div className="lg:col-span-1 space-y-6">
        <GlassCard>
          <div className="p-6">
            <div className="flex items-center space-x-3 mb-4">
              {getStatusIcon(task.status)}
              <h3 className="text-xl font-semibold text-slate-300">Task Status</h3>
            </div>

            <div className="space-y-4">
              <div>
                <div className="text-sm text-slate-400 mb-1">Status</div>
                <div className={`text-lg font-medium ${getStatusColor(task.status)} capitalize`}>
                  {task.status}
                </div>
              </div>

              {/* View DAG Button */}
              {task.plan && (
                <div className="pt-2">
                  <Link href={`/tasks/${taskId}/dag`}>
                    <button className="flex items-center space-x-2 px-4 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/20 rounded-lg transition-colors group">
                      <GitBranch className="w-4 h-4 text-cyan-400 group-hover:text-cyan-300" />
                      <span className="text-cyan-300 font-medium">View DAG</span>
                    </button>
                  </Link>
                </div>
              )}

              <div>
                <div className="text-sm text-slate-400 mb-1">Description</div>
                <div className="text-slate-300">{task.description}</div>
              </div>

              <div>
                <div className="text-sm text-slate-400 mb-1">Created</div>
                <div className="text-slate-300 font-mono text-sm">
                  {new Date(task.createdAt).toLocaleString()}
                </div>
              </div>

              {task.updatedAt && (
                <div>
                  <div className="text-sm text-slate-400 mb-1">Updated</div>
                  <div className="text-slate-300 font-mono text-sm">
                    {new Date(task.updatedAt).toLocaleString()}
                  </div>
                </div>
              )}

              <div>
                <div className="text-sm text-slate-400 mb-1">Events</div>
                <div className="text-cyan-400 font-medium">{allEvents.length}</div>
              </div>

              {task.progress !== undefined && (
                <div>
                  <div className="text-sm text-slate-400 mb-1">Progress</div>
                  <div className="text-cyan-400 font-medium">{task.progress}%</div>
                  <div className="mt-2">
                    <div className="w-full bg-slate-700 rounded-full h-2">
                      <div
                        className="bg-cyan-400 h-2 rounded-full transition-all duration-300"
                        style={{ width: `${task.progress}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </GlassCard>

        {/* Pre-Execution Safety Report */}
        {(task.status === 'planning' || task.status === 'running' || task.status === 'error') && (
          <PreExecutionReport taskId={taskId} />
        )}

        {/* Auto-Healer Report */}
        {(task.status === 'running' || task.status === 'error') && (
          <HealingReport taskId={taskId} />
        )}
      </div>

      {/* Event Stream Panel */}
      <div className="lg:col-span-2">
        <GlassCard>
          <div className="p-6">
            <div className="flex items-center space-x-3 mb-4">
              <Terminal className="w-5 h-5 text-green-400" />
              <h3 className="text-xl font-semibold text-green-300">Execution Log</h3>
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
            </div>

            <div className="h-96 overflow-y-auto space-y-2 p-2 bg-slate-900/50 rounded border border-slate-700/50">
              {allEvents.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  Waiting for execution events...
                </div>
              ) : (
                allEvents.map((event, index) => (
                  <motion.div
                    key={`${event.timestamp}-${index}`}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3 }}
                    className="flex items-start space-x-3 p-2 rounded border border-slate-700/30 bg-slate-800/30"
                  >
                    <div className="text-xs text-slate-500 font-mono min-w-[80px]">
                      {formatTimestamp(event.timestamp)}
                    </div>

                    <div className="flex-1">
                      <div className="text-sm font-medium text-slate-300 mb-1">
                        {event.type}
                      </div>
                      {event.data && typeof event.data === 'object' && Object.keys(event.data).length > 0 && (
                        <div className="text-xs text-slate-400 bg-slate-900/50 p-2 rounded">
                          {Object.entries(event.data).map(([key, value]) => (
                            <div key={key} className="mb-1 last:mb-0">
                              <span className="text-cyan-400">{key}:</span>{' '}
                              <span className="text-slate-300">
                                {typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))
              )}
              <div ref={eventsEndRef} />
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
