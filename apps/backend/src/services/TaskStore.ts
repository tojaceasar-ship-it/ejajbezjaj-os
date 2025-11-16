import { TaskPlan } from '../ai/planner/EJaJBezjajPlanner';

export interface TaskEvent {
  type: string;
  timestamp: number;
  data?: any;
}

export interface Task {
  id: string;
  name?: string;
  description: string;
  status: "pending" | "running" | "completed" | "failed" | "planning" | "done" | "error";
  priority?: "low" | "medium" | "high" | "critical";
  createdAt: Date;
  updatedAt?: Date;
  assignedAgent?: string;
  progress?: number;
  steps?: any[];
  plan?: TaskPlan;
  events: TaskEvent[];
}

export class TaskStore {
  private tasks: Map<string, Task> = new Map();

  constructor() {
    console.log('📋 TaskStore initialized');
  }

  createTask(description: string): Task {
    const task: Task = {
      id: `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      description,
      status: "pending",
      createdAt: new Date(),
      updatedAt: new Date(),
      progress: 0,
      events: []
    };

    this.tasks.set(task.id, task);
    console.log(`📝 Created task: ${task.id}`);
    return task;
  }

  getTask(id: string): Task | undefined {
    return this.tasks.get(id);
  }

  listTasks(): Task[] {
    return Array.from(this.tasks.values()).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  updateTask(id: string, updates: Partial<Task>): Task | null {
    const task = this.tasks.get(id);
    if (!task) return null;

    Object.assign(task, updates);
    return task;
  }

  addEvent(taskId: string, event: TaskEvent): void {
    const task = this.tasks.get(taskId);
    if (task) {
      task.events.push(event);
    }
  }

  getTaskCount(): number {
    return this.tasks.size;
  }

  getTasksByStatus(status: Task['status']): Task[] {
    return this.listTasks().filter(task => task.status === status);
  }
}
