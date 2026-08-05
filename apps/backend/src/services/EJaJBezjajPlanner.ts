import { v4 as uuidv4 } from 'uuid';
import type { TaskNode, TaskStatus, DAGPlan } from '@ejajbezjaj/core';

export class EJaJBezjajPlanner {
  private plans: Map<string, DAGPlan> = new Map();

  constructor() {}

  public async createDAG(goal: string): Promise<DAGPlan> {
    const plan: DAGPlan = {
      id: uuidv4(),
      goal,
      nodes: new Map(),
      createdAt: new Date(),
      status: 'PENDING'
    };

    const nodes = await this.decomposeGoal(goal);
    nodes.forEach(node => plan.nodes.set(node.id, node));
    
    plan.status = 'QUEUED';
    this.plans.set(plan.id, plan);
    
    return plan;
  }

  private async decomposeGoal(goal: string): Promise<TaskNode[]> {
    const nodes: TaskNode[] = [];
    
    const analyzeNode: TaskNode = {
      id: uuidv4(),
      description: `Analyze goal: "${goal}"`,
      status: 'PENDING',
      dependencies: []
    };
    nodes.push(analyzeNode);

    const planNode: TaskNode = {
      id: uuidv4(),
      description: 'Create detailed implementation plan',
      status: 'PENDING',
      dependencies: [analyzeNode.id]
    };
    nodes.push(planNode);

    const implementNode: TaskNode = {
      id: uuidv4(),
      description: 'Implement solution',
      status: 'PENDING',
      dependencies: [planNode.id]
    };
    nodes.push(implementNode);

    const testNode: TaskNode = {
      id: uuidv4(),
      description: 'Test and validate implementation',
      status: 'PENDING',
      dependencies: [implementNode.id]
    };
    nodes.push(testNode);

    return nodes;
  }

  public async optimizeDAG(planId: string): Promise<DAGPlan | null> {
    const plan = this.plans.get(planId);
    if (!plan) return null;

    const optimizedNodes = await this.optimizeExecutionOrder(Array.from(plan.nodes.values()));
    optimizedNodes.forEach(node => plan.nodes.set(node.id, node));
    
    return plan;
  }

  private async optimizeExecutionOrder(nodes: TaskNode[]): Promise<TaskNode[]> {
    const sorted: TaskNode[] = [];
    const visited = new Set<string>();
    const visiting = new Set<string>();

    const visit = (nodeId: string): void => {
      if (visited.has(nodeId)) return;
      if (visiting.has(nodeId)) {
        throw new Error('Circular dependency detected in DAG');
      }

      visiting.add(nodeId);
      const node = nodes.find(n => n.id === nodeId);
      if (node) {
        node.dependencies.forEach(depId => visit(depId));
      }
      visiting.delete(nodeId);
      visited.add(nodeId);
      
      const completedNode = nodes.find(n => n.id === nodeId);
      if (completedNode) {
        sorted.push(completedNode);
      }
    };

    nodes.forEach(node => visit(node.id));
    return sorted;
  }

  public getNextReadyTasks(planId: string): TaskNode[] {
    const plan = this.plans.get(planId);
    if (!plan) return [];

    const readyTasks: TaskNode[] = [];
    
    for (const node of plan.nodes.values()) {
      if (node.status !== 'PENDING') continue;

      const allDependenciesCompleted = node.dependencies.every(depId => {
        const depNode = plan.nodes.get(depId);
        return depNode?.status === 'COMPLETED';
      });

      if (allDependenciesCompleted) {
        readyTasks.push(node);
      }
    }

    return readyTasks;
  }

  public updateTaskStatus(planId: string, taskId: string, status: TaskStatus, result?: string, error?: string): boolean {
    const plan = this.plans.get(planId);
    if (!plan) return false;

    const node = plan.nodes.get(taskId);
    if (!node) return false;

    node.status = status;
    if (result) node.result = result;
    if (error) node.error = error;
    if (status === 'RUNNING' && !node.startedAt) node.startedAt = new Date();
    if ((status === 'COMPLETED' || status === 'FAILED' || status === 'CANCELLED') && !node.completedAt) {
      node.completedAt = new Date();
    }

    if (status === 'COMPLETED') {
      this.checkPlanCompletion(planId);
    }

    return true;
  }

  private checkPlanCompletion(planId: string): void {
    const plan = this.plans.get(planId);
    if (!plan) return;

    const allCompleted = Array.from(plan.nodes.values()).every(
      node => node.status === 'COMPLETED' || node.status === 'CANCELLED'
    );

    const hasFailures = Array.from(plan.nodes.values()).some(
      node => node.status === 'FAILED'
    );

    if (allCompleted) {
      plan.status = hasFailures ? 'FAILED' : 'COMPLETED';
      plan.completedAt = new Date();
    }
  }

  public getPlan(planId: string): DAGPlan | undefined {
    return this.plans.get(planId);
  }

  public listPlans(): DAGPlan[] {
    return Array.from(this.plans.values());
  }

  public getPlanStats(planId: string): { total: number; pending: number; running: number; completed: number; failed: number } | null {
    const plan = this.plans.get(planId);
    if (!plan) return null;

    const nodes = Array.from(plan.nodes.values());
    return {
      total: nodes.length,
      pending: nodes.filter(n => n.status === 'PENDING').length,
      running: nodes.filter(n => n.status === 'RUNNING').length,
      completed: nodes.filter(n => n.status === 'COMPLETED').length,
      failed: nodes.filter(n => n.status === 'FAILED').length
    };
  }
}
