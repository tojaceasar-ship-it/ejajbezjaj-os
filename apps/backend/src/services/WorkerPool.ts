import type { AgentConfig, WorkerPoolConfig, TelemetryEvent } from '@ejajbezjaj/core';
import { AgentRegistry } from './AgentRegistry.js';

interface WorkerInfo {
  id: string;
  agentId: string;
  status: 'IDLE' | 'BUSY' | 'ERROR';
  cpuUsage: number;
  memoryUsage: number;
  createdAt: Date;
  lastActiveAt: Date;
}

export class WorkerPool {
  private config: WorkerPoolConfig;
  private workers: Map<string, WorkerInfo> = new Map();
  private agentRegistry: AgentRegistry;
  private telemetryCallback?: (event: TelemetryEvent) => void;

  constructor(
    agentRegistry: AgentRegistry,
    config: Partial<WorkerPoolConfig> = {}
  ) {
    this.agentRegistry = agentRegistry;
    this.config = {
      minWorkers: config.minWorkers ?? 2,
      maxWorkers: config.maxWorkers ?? 10,
      scaleUpThreshold: config.scaleUpThreshold ?? 0.8,
      scaleDownThreshold: config.scaleDownThreshold ?? 0.3,
      cpuLimit: config.cpuLimit ?? 80,
      memoryLimit: config.memoryLimit ?? 80
    };
  }

  public setTelemetryCallback(callback: (event: TelemetryEvent) => void): void {
    this.telemetryCallback = callback;
  }

  public async initialize(): Promise<void> {
    for (let i = 0; i < this.config.minWorkers; i++) {
      await this.spawnWorker();
    }
  }

  public async spawnWorker(agentType: 'WORKER' | 'CODER' | 'TESTER' = 'WORKER'): Promise<string> {
    if (this.workers.size >= this.config.maxWorkers) {
      throw new Error('Maximum worker pool size reached');
    }

    const agentConfig = this.agentRegistry.spawnAgent(agentType);
    const workerId = `worker-${agentConfig.id.slice(0, 8)}`;
    
    const worker: WorkerInfo = {
      id: workerId,
      agentId: agentConfig.id,
      status: 'IDLE',
      cpuUsage: 0,
      memoryUsage: 0,
      createdAt: new Date(),
      lastActiveAt: new Date()
    };

    this.workers.set(workerId, worker);

    this.emitTelemetry({
      timestamp: new Date(),
      type: 'AGENT_SPAWN',
      data: { workerId, agentId: agentConfig.id, agentType }
    });

    return workerId;
  }

  public async terminateWorker(workerId: string): Promise<boolean> {
    const worker = this.workers.get(workerId);
    if (!worker) return false;

    this.agentRegistry.terminateAgent(worker.agentId);
    this.workers.delete(workerId);

    return true;
  }

  public assignTask(workerId: string): boolean {
    const worker = this.workers.get(workerId);
    if (!worker || worker.status !== 'IDLE') return false;

    worker.status = 'BUSY';
    worker.lastActiveAt = new Date();
    return true;
  }

  public releaseWorker(workerId: string): boolean {
    const worker = this.workers.get(workerId);
    if (!worker) return false;

    worker.status = 'IDLE';
    worker.lastActiveAt = new Date();
    worker.cpuUsage = Math.random() * 30;
    worker.memoryUsage = Math.random() * 40;
    return true;
  }

  public updateWorkerMetrics(workerId: string, cpuUsage: number, memoryUsage: number): void {
    const worker = this.workers.get(workerId);
    if (!worker) return;

    worker.cpuUsage = cpuUsage;
    worker.memoryUsage = memoryUsage;
    worker.lastActiveAt = new Date();

    if (cpuUsage > this.config.cpuLimit || memoryUsage > this.config.memoryLimit) {
      worker.status = 'ERROR';
    }
  }

  public getAvailableWorkers(): WorkerInfo[] {
    return Array.from(this.workers.values()).filter(w => w.status === 'IDLE');
  }

  public getBusyWorkers(): WorkerInfo[] {
    return Array.from(this.workers.values()).filter(w => w.status === 'BUSY');
  }

  public getTotalWorkers(): number {
    return this.workers.size;
  }

  public shouldScaleUp(queueLength: number): boolean {
    const idleRatio = this.getAvailableWorkers().length / Math.max(1, this.workers.size);
    return idleRatio < (1 - this.config.scaleUpThreshold) && this.workers.size < this.config.maxWorkers;
  }

  public shouldScaleDown(): boolean {
    const idleRatio = this.getAvailableWorkers().length / Math.max(1, this.workers.size);
    return idleRatio > (1 - this.config.scaleDownThreshold) && this.workers.size > this.config.minWorkers;
  }

  public async autoScale(queueLength: number): Promise<{ scaledUp: number; scaledDown: number }> {
    let scaledUp = 0;
    let scaledDown = 0;

    if (this.shouldScaleUp(queueLength)) {
      const toSpawn = Math.min(
        this.config.maxWorkers - this.workers.size,
        Math.ceil(queueLength / 2)
      );
      
      for (let i = 0; i < toSpawn; i++) {
        try {
          await this.spawnWorker();
          scaledUp++;
        } catch (error) {
          console.error('Failed to spawn worker:', error);
        }
      }
    }

    if (this.shouldScaleDown()) {
      const idleWorkers = this.getAvailableWorkers();
      const toTerminate = Math.min(
        idleWorkers.length - this.config.minWorkers,
        Math.floor(idleWorkers.length * this.config.scaleDownThreshold)
      );

      for (let i = 0; i < toTerminate; i++) {
        const worker = idleWorkers[i];
        if (worker) {
          await this.terminateWorker(worker.id);
          scaledDown++;
        }
      }
    }

    return { scaledUp, scaledDown };
  }

  public getStats(): {
    total: number;
    idle: number;
    busy: number;
    errors: number;
    avgCpuUsage: number;
    avgMemoryUsage: number;
  } {
    const workers = Array.from(this.workers.values());
    const idle = workers.filter(w => w.status === 'IDLE').length;
    const busy = workers.filter(w => w.status === 'BUSY').length;
    const errors = workers.filter(w => w.status === 'ERROR').length;
    
    const avgCpuUsage = workers.reduce((sum, w) => sum + w.cpuUsage, 0) / Math.max(1, workers.length);
    const avgMemoryUsage = workers.reduce((sum, w) => sum + w.memoryUsage, 0) / Math.max(1, workers.length);

    return {
      total: workers.length,
      idle,
      busy,
      errors,
      avgCpuUsage: Math.round(avgCpuUsage * 100) / 100,
      avgMemoryUsage: Math.round(avgMemoryUsage * 100) / 100
    };
  }

  public listWorkers(): WorkerInfo[] {
    return Array.from(this.workers.values());
  }

  public getWorker(workerId: string): WorkerInfo | undefined {
    return this.workers.get(workerId);
  }

  private emitTelemetry(event: TelemetryEvent): void {
    if (this.telemetryCallback) {
      this.telemetryCallback(event);
    }
  }

  public async shutdown(): Promise<void> {
    const workerIds = Array.from(this.workers.keys());
    for (const workerId of workerIds) {
      await this.terminateWorker(workerId);
    }
  }
}
