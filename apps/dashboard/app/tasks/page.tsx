'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { GlassCard } from '@/components/ui/GlassCard';
import { TaskList } from '@/components/tasks/TaskList';
import { TaskDetails } from '@/components/tasks/TaskDetails';
import { NewTaskModal } from '@/components/tasks/NewTaskModal';
import { getTasks, type Task } from '@/lib/api';
import { Plus, ArrowLeft } from 'lucide-react';

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [showNewTaskModal, setShowNewTaskModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchTasks = async () => {
    try {
      const response = await getTasks();
      setTasks(response.tasks);
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();

    // Refresh tasks every 5 seconds
    const interval = setInterval(fetchTasks, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleTaskCreated = () => {
    setShowNewTaskModal(false);
    fetchTasks(); // Refresh the task list
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex items-center justify-between"
      >
        <div className="flex items-center space-x-4">
          {selectedTaskId && (
            <button
              onClick={() => setSelectedTaskId(null)}
              className="p-2 rounded-lg hover:bg-white/10 transition-colors group"
            >
              <ArrowLeft className="w-5 h-5 text-slate-400 group-hover:text-cyan-400 transition-colors" />
            </button>
          )}
          <div>
            <h1 className="text-4xl font-bold neon-text">Task Runner</h1>
            <p className="text-slate-400">
              {selectedTaskId ? 'Task execution details' : 'Manage and monitor task execution'}
            </p>
          </div>
        </div>

        {!selectedTaskId && (
          <button
            onClick={() => setShowNewTaskModal(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/20 rounded-lg transition-colors group"
          >
            <Plus className="w-4 h-4 text-cyan-400 group-hover:text-cyan-300" />
            <span className="text-cyan-300 font-medium">New Task</span>
          </button>
        )}
      </motion.div>

      {/* Main Content */}
      <div className="grid grid-cols-1 gap-6">
        {selectedTaskId ? (
          <TaskDetails taskId={selectedTaskId} onBack={() => setSelectedTaskId(null)} />
        ) : (
          <GlassCard>
            <div className="p-6">
              <h2 className="text-xl font-semibold text-slate-300 mb-4">Recent Tasks</h2>
              {loading ? (
                <div className="text-center py-8">
                  <div className="text-slate-400">Loading tasks...</div>
                </div>
              ) : (
                <TaskList tasks={tasks} onTaskSelect={setSelectedTaskId} />
              )}
            </div>
          </GlassCard>
        )}
      </div>

      {/* New Task Modal */}
      {showNewTaskModal && (
        <NewTaskModal
          onClose={() => setShowNewTaskModal(false)}
          onTaskCreated={handleTaskCreated}
        />
      )}
    </div>
  );
}
