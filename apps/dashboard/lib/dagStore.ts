import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { TaskPlan, DAGNode } from './api';

interface DAGState {
  plan: TaskPlan | null;
  selectedNode: DAGNode | null;
  loading: boolean;
  error: string | null;
}

interface DAGActions {
  setPlan: (plan: TaskPlan) => void;
  updateNodeStatus: (nodeId: string, status: DAGNode['status']) => void;
  selectNode: (node: DAGNode | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

export const useDAGStore = create<DAGState & DAGActions>()(
  subscribeWithSelector((set, get) => ({
    // State
    plan: null,
    selectedNode: null,
    loading: false,
    error: null,

    // Actions
    setPlan: (plan: TaskPlan) => {
      set({ plan, loading: false, error: null });
    },

    updateNodeStatus: (nodeId: string, status: DAGNode['status']) => {
      const { plan } = get();
      if (!plan) return;

      const updatedNodes = plan.nodes.map(node =>
        node.id === nodeId ? { ...node, status } : node
      );

      const updatedPlan = { ...plan, nodes: updatedNodes };
      set({ plan: updatedPlan });
    },

    selectNode: (node: DAGNode | null) => {
      set({ selectedNode: node });
    },

    setLoading: (loading: boolean) => {
      set({ loading });
    },

    setError: (error: string | null) => {
      set({ error, loading: false });
    },

    reset: () => {
      set({
        plan: null,
        selectedNode: null,
        loading: false,
        error: null
      });
    }
  }))
);

// SSE Event Integration
export const setupDAGEventListeners = () => {
  // This will be called when the SSE hook receives events
  // We'll import and use this in the DAG page component
};

// Export types
export type { TaskPlan, DAGNode };
