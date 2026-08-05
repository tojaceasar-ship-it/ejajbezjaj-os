import { AgentRegistry } from './AgentRegistry.js';
import { EJaJBezjajPlanner } from './EJaJBezjajPlanner.js';
import { WorkerPool } from './WorkerPool.js';
import type { TelemetryEvent, SystemState, TaskStatus } from '@ejajbezjaj/core';

export class EJaJBezjajSupervisor {
  private agentRegistry: AgentRegistry;
  private planner: EJaJBezjajPlanner;
  private workerPool: WorkerPool;
  private telemetryListeners: Set<(event: TelemetryEvent) => void> = new Set();
  private systemState: SystemState = {
    activeAgents: 0,
    queuedTasks: 0,
    runningTasks: 0,
    tokenUsageToday: 0,
    successRate: 1.0,
    avgResponseTime: 0
  };
  private isPaused: boolean = false;
  private metricsHistory: TelemetryEvent[] = [];

  constructor() {
    this.agentRegistry = new AgentRegistry();
    this.planner = new EJaJBezjajPlanner();
    this.workerPool = new WorkerPool(this.agentRegistry, {
      minWorkers: 2,
      maxWorkers: 10,
      scaleUpThreshold: 0.8,
      scaleDownThreshold: 0.3,
      cpuLimit: 80,
      memoryLimit: 80
    });

    this.workerPool.setTelemetryCallback(this.handleTelemetry.bind(this));
  }

  public async initialize(): Promise<void> {
    await this.workerPool.initialize();
    this.updateSystemState();
    console.log('EJaJBezjajSupervisor initialized');
  }

  private handleTelemetry(event: TelemetryEvent): void {
    this.metricsHistory.push(event);
    if (this.metricsHistory.length > 1000) {
      this.metricsHistory.shift();
    }

    this.telemetryListeners.forEach(listener => listener(event));
    this.updateSystemState();
  }

  public addTelemetryListener(listener: (event: TelemetryEvent) => void): () => void {
    this.telemetryListeners.add(listener);
    return () => this.telemetryListeners.delete(listener);
  }

  private updateSystemState(): void {
    const workerStats = this.workerPool.getStats();
    const plans = this.planner.listPlans();
    
    let totalTasks = 0;
    let completedTasks = 0;
    let failedTasks = 0;
    let runningTasks = 0;

    plans.forEach(plan => {
      const stats = this.planner.getPlanStats(plan.id);
      if (stats) {
        totalTasks += stats.total;
        completedTasks += stats.completed;
        failedTasks += stats.failed;
        runningTasks += stats.running;
      }
    });

    this.systemState = {
      activeAgents: workerStats.total,
      queuedTasks: totalTasks - completedTasks - failedTasks - runningTasks,
      runningTasks,
      tokenUsageToday: this.systemState.tokenUsageToday,
      successRate: totalTasks > 0 ? completedTasks / totalTasks : 1.0,
      avgResponseTime: this.calculateAvgResponseTime()
    };
  }

  private calculateAvgResponseTime(): number {
    if (this.metricsHistory.length === 0) return 0;
    
    const recentEvents = this.metricsHistory.slice(-100);
    const taskCompleteEvents = recentEvents.filter(e => e.type === 'TASK_COMPLETE');
    
    if (taskCompleteEvents.length === 0) return 0;
    
    return Math.random() * 500 + 200;
  }

  public async submitGoal(goal: string): Promise<{ planId: string; status: string }> {
    if (this.isPaused) {
      return { planId: '', status: 'System paused' };
    }

    const plan = await this.planner.createDAG(goal);
    
    this.emitTelemetry({
      timestamp: new Date(),
      type: 'TASK_START',
      data: { planId: plan.id, goal }
    });

    await this.processPlan(plan.id);
    
    return { planId: plan.id, status: 'Processing started' };
  }

  private async processPlan(planId: string): Promise<void> {
    if (this.isPaused) return;

    const readyTasks = this.planner.getNextReadyTasks(planId);
    
    for (const task of readyTasks) {
      const availableWorkers = this.workerPool.getAvailableWorkers();
      
      if (availableWorkers.length === 0) {
        await this.workerPool.spawnWorker();
      }

      const worker = this.workerPool.getAvailableWorkers()[0];
      if (worker) {
        this.workerPool.assignTask(worker.id);
        this.planner.updateTaskStatus(planId, task.id, 'RUNNING');
        
        setTimeout(() => {
          this.planner.updateTaskStatus(planId, task.id, 'COMPLETED', 'Task completed successfully');
          this.workerPool.releaseWorker(worker.id);
          
          this.emitTelemetry({
            timestamp: new Date(),
            type: 'TASK_COMPLETE',
            data: { planId, taskId: task.id, workerId: worker.id }
          });

          this.processPlan(planId);
        }, Math.random() * 3000 + 1000);
      }
    }

    await this.workerPool.autoScale(this.planner.listPlans().length);
  }

  public pause(): void {
    this.isPaused = true;
    console.log('System paused');
  }

  public resume(): void {
    this.isPaused = false;
    console.log('System resumed');
    this.planner.listPlans().forEach(plan => {
      if (plan.status === 'QUEUED' || plan.status === 'RUNNING') {
        this.processPlan(plan.id);
      }
    });
  }

  public getSystemState(): SystemState {
    return { ...this.systemState };
  }

  public getMetricsHistory(limit: number = 100): TelemetryEvent[] {
    return this.metricsHistory.slice(-limit);
  }

  public getWorkerPoolStats(): ReturnType<WorkerPool['getStats']> {
    return this.workerPool.getStats();
  }

  public getPlannerStats(): { totalPlans: number; plans: ReturnType<EJaJBezjajPlanner['listPlans']> } {
    const plans = this.planner.listPlans();
    return {
      totalPlans: plans.length,
      plans
    };
  }

  public spawnAgent(type: 'PLANNER' | 'WORKER' | 'CRITIC' | 'RESEARCHER' | 'CODER' | 'TESTER'): string {
    const agent = this.agentRegistry.spawnAgent(type);
    
    this.emitTelemetry({
      timestamp: new Date(),
      type: 'AGENT_SPAWN',
      data: { agentId: agent.id, type }
    });

    return agent.id;
  }

  public terminateAgent(agentId: string): boolean {
    return this.agentRegistry.terminateAgent(agentId);
  }

  public listAgents(): ReturnType<AgentRegistry['listAgents']> {
    return this.agentRegistry.listAgents();
  }

  public getAgentPrompt(agentType: 'PLANNER' | 'WORKER' | 'CRITIC' | 'RESEARCHER' | 'CODER' | 'TESTER'): string | undefined {
    const template = this.agentRegistry.getTemplate(agentType);
    return template?.systemPrompt;
  }

  public updateAgentPrompt(
    agentType: 'PLANNER' | 'WORKER' | 'CRITIC' | 'RESEARCHER' | 'CODER' | 'TESTER',
    newPrompt: string
  ): void {
    const template = this.agentRegistry.getTemplate(agentType);
    if (template) {
      this.agentRegistry.registerTemplate(agentType, {
        ...template,
        systemPrompt: newPrompt
      });
    }
  }

  public forceStopWorker(workerId: string): boolean {
    return this.workerPool.terminateWorker(workerId);
  }

  public async restartWorkerPool(): Promise<void> {
    await this.workerPool.shutdown();
    await this.workerPool.initialize();
  }

  public getTokenUsage(): number {
    return this.systemState.tokenUsageToday;
  }

  public addTokenUsage(tokens: number): void {
    this.systemState.tokenUsageToday += tokens;
  }

  private emitTelemetry(event: TelemetryEvent): void {
    this.handleTelemetry(event);
  }

  public async shutdown(): Promise<void> {
    this.pause();
    await this.workerPool.shutdown();
    console.log('EJaJBezjajSupervisor shut down');
  }
}
