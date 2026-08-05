import { z } from 'zod';

export const AgentTypeSchema = z.enum([
  'PLANNER',
  'WORKER',
  'CRITIC',
  'RESEARCHER',
  'CODER',
  'TESTER'
]);

export type AgentType = z.infer<typeof AgentTypeSchema>;

export const AgentStatusSchema = z.enum([
  'IDLE',
  'BUSY',
  'ERROR',
  'TERMINATED'
]);

export type AgentStatus = z.infer<typeof AgentStatusSchema>;

export const TaskStatusSchema = z.enum([
  'PENDING',
  'QUEUED',
  'RUNNING',
  'COMPLETED',
  'FAILED',
  'CANCELLED'
]);

export type TaskStatus = z.infer<typeof TaskStatusSchema>;

export interface AgentDNA {
  creativity: number;
  precision: number;
  risk_tolerance: number;
  generation: number;
  parentIds: string[];
}

export interface AgentConfig {
  id: string;
  type: AgentType;
  systemPrompt: string;
  model: string;
  temperature: number;
  maxTokens: number;
  dna: AgentDNA;
}

export interface TaskNode {
  id: string;
  description: string;
  status: TaskStatus;
  dependencies: string[];
  assignedAgentId?: string;
  result?: string;
  error?: string;
  startedAt?: Date;
  completedAt?: Date;
}

export interface DAGPlan {
  id: string;
  goal: string;
  nodes: Map<string, TaskNode>;
  createdAt: Date;
  completedAt?: Date;
  status: TaskStatus;
}

export interface WorkerPoolConfig {
  minWorkers: number;
  maxWorkers: number;
  scaleUpThreshold: number;
  scaleDownThreshold: number;
  cpuLimit: number;
  memoryLimit: number;
}

export interface SystemState {
  activeAgents: number;
  queuedTasks: number;
  runningTasks: number;
  tokenUsageToday: number;
  successRate: number;
  avgResponseTime: number;
}

export interface TelemetryEvent {
  timestamp: Date;
  type: 'AGENT_SPAWN' | 'TASK_START' | 'TASK_COMPLETE' | 'TASK_ERROR' | 'SYSTEM_METRIC';
  data: Record<string, unknown>;
}
