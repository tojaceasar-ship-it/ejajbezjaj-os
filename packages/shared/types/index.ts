// Type definitions for EJaJBezjaj OS

export type AgentType = 'supervisor' | 'worker' | 'specialist';

export type AgentStatus = 'idle' | 'busy' | 'offline';

export type TaskStatus = 'pending' | 'running' | 'completed' | 'failed';

export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

export interface EJaJBezjajAgent {
  id: string;
  name: string;
  type: AgentType;
  status: AgentStatus;
  capabilities: string[];
  currentTask?: string;
  performance: {
    tasksCompleted: number;
    averageDuration: number;
    successRate: number;
  };
}

export interface EJaJBezjajTask {
  id: string;
  name: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  createdAt: Date;
  updatedAt: Date;
  assignedAgent?: string;
  progress: number;
  steps: EJaJBezjajTaskStep[];
}

export interface EJaJBezjajTaskStep {
  id: string;
  name: string;
  status: TaskStatus;
  output?: string;
  error?: string;
  duration?: number;
}

export interface EJaJBezjajEvent {
  id: string;
  type: string;
  entityType: string;
  entityId?: string;
  data: Record<string, any>;
  timestamp: Date;
}

export interface SystemHealth {
  status: 'healthy' | 'warning' | 'critical';
  agents: {
    total: number;
    active: number;
    idle: number;
  };
  tasks: {
    total: number;
    running: number;
    completed: number;
    failed: number;
  };
  performance: {
    cpu: number;
    memory: number;
    responseTime: number;
  };
}

export interface TelemetryData {
  type: 'health' | 'task' | 'agent' | 'system';
  timestamp: Date;
  data: Record<string, any>;
}
