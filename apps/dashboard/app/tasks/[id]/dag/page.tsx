'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { GlassCard } from '@/components/ui/GlassCard';
import { DAGCanvas } from '@/components/dag/DAGCanvas';
import { NodeInspector } from '@/components/dag/NodeInspector';
import { useDAGStore } from '@/lib/dagStore';
import { useEventStream } from '@/lib/useEventStream';
import { getTask, getTaskPlan } from '@/lib/api';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Task, TaskPlan, DAGNode } from '@/lib/api';

export default function DAGPage() {
  const params = useParams();
  const router = useRouter();
  const taskId = params.id as string;

  const { plan, selectedNode, setPlan, updateNodeStatus, selectNode, setLoading, setError } = useDAGStore();
  const { events } = useEventStream();

  const [task, setTask] = useState<Task | null>(null);
  const [loading, setLoadingState] = useState(true);

  // Load task and plan data
  useEffect(() => {
    const loadTaskData = async () => {
      try {
        setLoading(true);
        const [taskData, planData] = await Promise.all([
          getTask(taskId),
          getTaskPlan(taskId).catch(() => null) // Plan might not be ready yet
        ]);

        setTask(taskData);

        if (planData) {
          setPlan(planData);
        }
      } catch (error) {
        console.error('Failed to load task data:', error);
        setError(error instanceof Error ? error.message : 'Failed to load task');
      } finally {
        setLoading(false);
        setLoadingState(false);
      }
    };

    if (taskId) {
      loadTaskData();
    }
  }, [taskId, setPlan, setLoading, setError]);

  // Handle real-time SSE events for DAG updates
  useEffect(() => {
    events.forEach(event => {
      if (event.data && typeof event.data === 'object' && event.data.taskId === taskId) {
        if (event.type === 'dag_generated' && event.data.plan) {
          setPlan(event.data.plan);
        } else if (event.type === 'dag_node_start' && event.data.nodeId) {
          updateNodeStatus(event.data.nodeId, 'running');
        } else if (event.type === 'dag_node_end' && event.data.nodeId) {
          updateNodeStatus(event.data.nodeId, 'completed');
        }
      }
    });
  }, [events, taskId, setPlan, updateNodeStatus]);

  const handleNodeClick = (node: DAGNode) => {
    selectNode(node);
  };

  const handleBack = () => {
    router.push(`/tasks/${taskId}`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-cyan-400 animate-spin mx-auto mb-4" />
          <div className="text-slate-400">Loading DAG visualization...</div>
        </div>
      </div>
    );
  }

  if (!task) {
    return (
      <div className="text-center py-12">
        <div className="text-slate-400 text-lg mb-2">Task not found</div>
        <button
          onClick={() => router.push('/tasks')}
          className="text-cyan-400 hover:text-cyan-300 transition-colors"
        >
          ← Back to Tasks
        </button>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="text-center py-12">
        <div className="text-slate-400 text-lg mb-2">DAG plan not available</div>
        <div className="text-slate-500 text-sm mb-4">The task may still be in planning phase</div>
        <button
          onClick={handleBack}
          className="text-cyan-400 hover:text-cyan-300 transition-colors"
        >
          ← Back to Task Details
        </button>
      </div>
    );
  }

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
          <button
            onClick={handleBack}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors group"
          >
            <ArrowLeft className="w-5 h-5 text-slate-400 group-hover:text-cyan-400 transition-colors" />
          </button>
          <div>
            <h1 className="text-4xl font-bold neon-text">DAG Visualizer</h1>
            <p className="text-slate-400">Task execution workflow for: {task.description}</p>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <div className="text-sm text-slate-400">
            Task ID: <span className="font-mono text-cyan-400">{taskId.slice(0, 12)}...</span>
          </div>
          <div className={`px-3 py-1 rounded-full text-sm font-medium ${
            task.status === 'completed' ? 'bg-green-500/20 text-green-400' :
            task.status === 'running' ? 'bg-yellow-500/20 text-yellow-400' :
            task.status === 'failed' ? 'bg-red-500/20 text-red-400' :
            'bg-slate-500/20 text-slate-400'
          }`}>
            {task.status}
          </div>
        </div>
      </motion.div>

      {/* Main DAG Visualization */}
      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6">
        {/* DAG Canvas - Takes up 3 columns on xl screens */}
        <div className="xl:col-span-3">
          <GlassCard>
            <div className="p-6">
              <div className="h-[600px] w-full">
                <DAGCanvas plan={plan} onNodeClick={handleNodeClick} />
              </div>
            </div>
          </GlassCard>
        </div>

        {/* Node Inspector - Takes up 1 column on xl screens */}
        <div className="xl:col-span-1">
          <NodeInspector node={selectedNode} />
        </div>
      </div>

      {/* Execution Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <GlassCard className="p-4">
          <div className="flex items-center space-x-3">
            <div className="text-2xl">📊</div>
            <div>
              <div className="text-2xl font-bold text-cyan-300">
                {plan.nodes.length}
              </div>
              <div className="text-xs text-slate-400">Total Nodes</div>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center space-x-3">
            <div className="text-2xl">✅</div>
            <div>
              <div className="text-2xl font-bold text-green-300">
                {plan.nodes.filter(n => n.status === 'completed').length}
              </div>
              <div className="text-xs text-slate-400">Completed</div>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center space-x-3">
            <div className="text-2xl">🏃</div>
            <div>
              <div className="text-2xl font-bold text-yellow-300">
                {plan.nodes.filter(n => n.status === 'running').length}
              </div>
              <div className="text-xs text-slate-400">Running</div>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-4">
          <div className="flex items-center space-x-3">
            <div className="text-2xl">⏳</div>
            <div>
              <div className="text-2xl font-bold text-slate-300">
                {plan.nodes.filter(n => n.status === 'pending').length}
              </div>
              <div className="text-xs text-slate-400">Pending</div>
            </div>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
