import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';

export interface TokenUsage {
  taskId?: string;
  agentName?: string;
  nodeId?: string;
  tokensInput: number;
  tokensOutput: number;
  costUSD: number;
  model: string;
  timestamp: number;
}

export interface TokenAggregation {
  tokensInput: number;
  tokensOutput: number;
  totalTokens: number;
  totalCost: number;
  callCount: number;
  averageCostPerCall: number;
  lastActivity: number;
}

export interface TimelineBucket {
  timestamp: number;
  tokensInput: number;
  tokensOutput: number;
  totalTokens: number;
  totalCost: number;
  callCount: number;
}

export interface TokenStats {
  system: {
    totalTokens: number;
    totalCost: number;
    totalCalls: number;
    activeTasks: number;
    activeAgents: number;
  };
  lastHour: {
    tokens: number;
    cost: number;
    calls: number;
  };
  today: {
    tokens: number;
    cost: number;
    calls: number;
  };
}

interface TokenState {
  tokens: TokenUsage[];
  taskStats: Record<string, TokenAggregation>;
  agentStats: Record<string, TokenAggregation>;
  timeline: TimelineBucket[];
  stats: TokenStats | null;
  loading: boolean;
  error: string | null;
}

interface TokenActions {
  setTokens: (tokens: TokenUsage[]) => void;
  addToken: (token: TokenUsage) => void;
  updateFromEvent: (event: any) => void;
  setTaskStats: (stats: Record<string, TokenAggregation>) => void;
  setAgentStats: (stats: Record<string, TokenAggregation>) => void;
  setTimeline: (timeline: TimelineBucket[]) => void;
  setStats: (stats: TokenStats) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

export const useTokenStore = create<TokenState & TokenActions>()(
  subscribeWithSelector((set, get) => ({
    // State
    tokens: [],
    taskStats: {},
    agentStats: {},
    timeline: [],
    stats: null,
    loading: false,
    error: null,

    // Actions
    setTokens: (tokens: TokenUsage[]) => {
      set({ tokens, loading: false, error: null });
    },

    addToken: (token: TokenUsage) => {
      set((state) => ({
        tokens: [token, ...state.tokens].slice(0, 100), // Keep last 100 tokens
        loading: false,
        error: null
      }));
    },

    updateFromEvent: (event: any) => {
      if (event.type === 'token_usage' && event.data) {
        const tokenUsage: TokenUsage = event.data;

        set((state) => {
          const newTokens = [tokenUsage, ...state.tokens].slice(0, 100);

          // Update task stats if taskId is present
          const newTaskStats = { ...state.taskStats };
          if (tokenUsage.taskId) {
            const existing = newTaskStats[tokenUsage.taskId];
            if (existing) {
              newTaskStats[tokenUsage.taskId] = {
                ...existing,
                tokensInput: existing.tokensInput + tokenUsage.tokensInput,
                tokensOutput: existing.tokensOutput + tokenUsage.tokensOutput,
                totalTokens: existing.totalTokens + tokenUsage.tokensInput + tokenUsage.tokensOutput,
                totalCost: existing.totalCost + tokenUsage.costUSD,
                callCount: existing.callCount + 1,
                averageCostPerCall: (existing.totalCost + tokenUsage.costUSD) / (existing.callCount + 1),
                lastActivity: tokenUsage.timestamp
              };
            } else {
              newTaskStats[tokenUsage.taskId] = {
                tokensInput: tokenUsage.tokensInput,
                tokensOutput: tokenUsage.tokensOutput,
                totalTokens: tokenUsage.tokensInput + tokenUsage.tokensOutput,
                totalCost: tokenUsage.costUSD,
                callCount: 1,
                averageCostPerCall: tokenUsage.costUSD,
                lastActivity: tokenUsage.timestamp
              };
            }
          }

          // Update agent stats if agentName is present
          const newAgentStats = { ...state.agentStats };
          if (tokenUsage.agentName) {
            const existing = newAgentStats[tokenUsage.agentName];
            if (existing) {
              newAgentStats[tokenUsage.agentName] = {
                ...existing,
                tokensInput: existing.tokensInput + tokenUsage.tokensInput,
                tokensOutput: existing.tokensOutput + tokenUsage.tokensOutput,
                totalTokens: existing.totalTokens + tokenUsage.tokensInput + tokenUsage.tokensOutput,
                totalCost: existing.totalCost + tokenUsage.costUSD,
                callCount: existing.callCount + 1,
                averageCostPerCall: (existing.totalCost + tokenUsage.costUSD) / (existing.callCount + 1),
                lastActivity: tokenUsage.timestamp
              };
            } else {
              newAgentStats[tokenUsage.agentName] = {
                tokensInput: tokenUsage.tokensInput,
                tokensOutput: tokenUsage.tokensOutput,
                totalTokens: tokenUsage.tokensInput + tokenUsage.tokensOutput,
                totalCost: tokenUsage.costUSD,
                callCount: 1,
                averageCostPerCall: tokenUsage.costUSD,
                lastActivity: tokenUsage.timestamp
              };
            }
          }

          return {
            tokens: newTokens,
            taskStats: newTaskStats,
            agentStats: newAgentStats,
            loading: false,
            error: null
          };
        });
      }
    },

    setTaskStats: (taskStats: Record<string, TokenAggregation>) => {
      set({ taskStats, loading: false, error: null });
    },

    setAgentStats: (agentStats: Record<string, TokenAggregation>) => {
      set({ agentStats, loading: false, error: null });
    },

    setTimeline: (timeline: TimelineBucket[]) => {
      set({ timeline, loading: false, error: null });
    },

    setStats: (stats: TokenStats) => {
      set({ stats, loading: false, error: null });
    },

    setLoading: (loading: boolean) => {
      set({ loading });
    },

    setError: (error: string | null) => {
      set({ error, loading: false });
    },

    reset: () => {
      set({
        tokens: [],
        taskStats: {},
        agentStats: {},
        timeline: [],
        stats: null,
        loading: false,
        error: null
      });
    }
  }))
);

// API functions for token data
export const tokenApi = {
  async fetchRecent(limit: number = 100): Promise<TokenUsage[]> {
    const response = await fetch(`http://localhost:3080/api/tokens/recent?limit=${limit}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch recent tokens: ${response.status}`);
    }
    const data = await response.json();
    return data.data || [];
  },

  async fetchTaskStats(taskId: string): Promise<TokenAggregation | null> {
    const response = await fetch(`http://localhost:3080/api/tokens/task/${taskId}`);
    if (!response.ok) {
      if (response.status === 404) return null;
      throw new Error(`Failed to fetch task stats: ${response.status}`);
    }
    const data = await response.json();
    return data.data || null;
  },

  async fetchAgentStats(agentName: string): Promise<TokenAggregation | null> {
    const response = await fetch(`http://localhost:3080/api/tokens/agent/${encodeURIComponent(agentName)}`);
    if (!response.ok) {
      if (response.status === 404) return null;
      throw new Error(`Failed to fetch agent stats: ${response.status}`);
    }
    const data = await response.json();
    return data.data || null;
  },

  async fetchTimeline(hours: number = 24): Promise<TimelineBucket[]> {
    const response = await fetch(`http://localhost:3080/api/tokens/timeline?hours=${hours}`);
    if (!response.ok) {
      throw new Error(`Failed to fetch timeline: ${response.status}`);
    }
    const data = await response.json();
    return data.data || [];
  },

  async fetchAllTaskStats(): Promise<Record<string, TokenAggregation>> {
    const response = await fetch('http://localhost:3080/api/tokens/tasks');
    if (!response.ok) {
      throw new Error(`Failed to fetch task stats: ${response.status}`);
    }
    const data = await response.json();
    return data.data || {};
  },

  async fetchAllAgentStats(): Promise<Record<string, TokenAggregation>> {
    const response = await fetch('http://localhost:3080/api/tokens/agents');
    if (!response.ok) {
      throw new Error(`Failed to fetch agent stats: ${response.status}`);
    }
    const data = await response.json();
    return data.data || {};
  },

  async fetchStats(): Promise<TokenStats> {
    const response = await fetch('http://localhost:3080/api/tokens/stats');
    if (!response.ok) {
      throw new Error(`Failed to fetch stats: ${response.status}`);
    }
    const data = await response.json();
    return data.data;
  }
};

// SSE Event Integration
export const setupTokenEventListeners = () => {
  // This will be called when the SSE hook receives events
  // We'll import and use this in components that need real-time token updates
};

// Export types
export type { TokenState, TokenActions };
