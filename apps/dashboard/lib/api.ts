const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:8080';

export interface SystemStatus {
  name: string;
  version: string;
  supervisor: string;
  planner: string;
  workerPool: string;
  uptime: number;
  timestamp: string;
}

export interface AgentInfo {
  id: string;
  name: string;
  type: 'supervisor' | 'worker' | 'specialist';
  status: 'idle' | 'busy' | 'offline';
  capabilities: string[];
  performance: {
    tasksCompleted: number;
    averageDuration: number;
    successRate: number;
  };
}

export interface AgentsResponse {
  static: AgentInfo[];
  dynamic: AgentInfo[];
  active: AgentInfo[];
  total: number;
  timestamp: string;
}

export async function getSystemStatus(): Promise<SystemStatus> {
  const response = await fetch(`${API_BASE}/api/system/status`);
  if (!response.ok) {
    throw new Error(`Failed to fetch system status: ${response.status}`);
  }
  return response.json();
}

export async function getAgents(): Promise<AgentsResponse> {
  const response = await fetch(`${API_BASE}/api/system/agents`);
  if (!response.ok) {
    throw new Error(`Failed to fetch agents: ${response.status}`);
  }
  return response.json();
}

export async function getHealth(): Promise<any> {
  const response = await fetch(`${API_BASE}/health`);
  if (!response.ok) {
    throw new Error(`Failed to fetch health: ${response.status}`);
  }
  return response.json();
}

// Task-related API functions
export interface Task {
  id: string;
  name?: string;
  description: string;
  status: "pending" | "running" | "completed" | "failed" | "planning" | "done" | "error";
  priority?: "low" | "medium" | "high" | "critical";
  createdAt: string;
  updatedAt?: string;
  assignedAgent?: string;
  progress?: number;
  steps?: any[];
  plan?: TaskPlan;
  events: Array<{
    type: string;
    timestamp: number;
    data?: any;
  }>;
}

export interface TasksResponse {
  tasks: Task[];
  total: number;
  timestamp: string;
}

export interface CreateTaskResponse {
  taskId: string;
  message: string;
}

export interface DAGNode {
  id: string;
  label: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  executionTime?: number;
  startedAt?: number;
  completedAt?: number;
  error?: string;
}

export interface DAGEdge {
  from: string;
  to: string;
}

export interface TaskPlan {
  nodes: DAGNode[];
  edges: DAGEdge[];
}

export async function createTask(description: string): Promise<CreateTaskResponse> {
  const response = await fetch(`${API_BASE}/api/tasks`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ description }),
  });

  if (!response.ok) {
    throw new Error(`Failed to create task: ${response.status}`);
  }

  return response.json();
}

export async function getTasks(): Promise<TasksResponse> {
  const response = await fetch(`${API_BASE}/api/tasks`);
  if (!response.ok) {
    throw new Error(`Failed to fetch tasks: ${response.status}`);
  }
  return response.json();
}

export async function getTask(id: string): Promise<Task> {
  const response = await fetch(`${API_BASE}/api/tasks/${id}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch task: ${response.status}`);
  }
  return response.json();
}

export async function getTaskPlan(id: string): Promise<TaskPlan> {
  const response = await fetch(`${API_BASE}/api/tasks/${id}/plan`);
  if (!response.ok) {
    throw new Error(`Failed to fetch task plan: ${response.status}`);
  }
  return response.json();
}
