import { WorkerPool } from '../workers/WorkerPool';
import { EJaJBezjajPlanner, TaskPlan } from '../planner/EJaJBezjajPlanner';
import { EventBus } from '../../services/EventBus';
import { LLMWrapper } from '../../services/LLMWrapper';
import { AgentSandbox } from '../../sandbox/AgentSandbox';
import { ExecutionSafetyLayer, PreExecutionReport } from '../safety/ExecutionSafetyLayer';
import { AutoHealer, HealingReport } from '../healer/AutoHealer';

// Re-export TaskPlan for use in other modules
export { TaskPlan };

export interface EJaJBezjajTask {
  id: string;
  name?: string;
  description: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'planning' | 'done' | 'error';
  priority?: 'low' | 'medium' | 'high' | 'critical';
  createdAt: Date;
  updatedAt?: Date;
  assignedAgent?: string;
  progress?: number;
  steps?: EJaJBezjajTaskStep[];
  plan?: TaskPlan;
}

export interface EJaJBezjajTaskStep {
  id: string;
  name: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  output?: string;
  error?: string;
  duration?: number;
}


export class EJaJBezjajSupervisor {
  private tasks: Map<string, EJaJBezjajTask> = new Map();
  private workerPool: WorkerPool;
  private planner: EJaJBezjajPlanner;
  private eventBus: EventBus;
  private taskStore: any; // Will be injected
  private llmWrapper: LLMWrapper;
  private safetyLayer: ExecutionSafetyLayer;
  private autoHealer: AutoHealer;
  private preExecutionReports: Map<string, PreExecutionReport> = new Map();
  private healingReports: Map<string, HealingReport> = new Map();

  constructor(eventBus: EventBus, taskStore?: any, llmWrapper?: LLMWrapper) {
    this.eventBus = eventBus;
    this.llmWrapper = llmWrapper || new LLMWrapper(eventBus);
    this.workerPool = new WorkerPool(eventBus, taskStore, this.llmWrapper);
    this.planner = new EJaJBezjajPlanner(eventBus, this.llmWrapper);
    this.safetyLayer = new ExecutionSafetyLayer();
    this.autoHealer = new AutoHealer(eventBus);
    this.taskStore = taskStore;
    console.log('🤖 EJaJBezjajSupervisor initialized with Safety Layer');

    // Publish ready event
    this.eventBus.publish({
      type: 'supervisor_ready',
      data: { message: 'EJaJBezjajSupervisor is ready' },
      source: 'supervisor'
    });
  }

  onAgentSpawn(agent: any): void {
    // Acknowledge agent spawn and publish event
    this.eventBus.publish({
      type: 'supervisor_agent_ack',
      data: { agentId: agent.id, agentName: agent.name },
      source: 'supervisor'
    });

    console.log(`🤝 Supervisor acknowledged spawn of agent: ${agent.name}`);
  }

  /**
   * Get pre-execution report for a task
   */
  getPreExecutionReport(taskId: string): PreExecutionReport | null {
    return this.preExecutionReports.get(taskId) || null;
  }

  /**
   * Get all pre-execution reports
   */
  getAllPreExecutionReports(): Map<string, PreExecutionReport> {
    return new Map(this.preExecutionReports);
  }

  /**
   * Get healing report for a task
   */
  getHealingReport(taskId: string): HealingReport | null {
    return this.healingReports.get(taskId) || null;
  }

  /**
   * Get all healing reports
   */
  getAllHealingReports(): Map<string, HealingReport> {
    return new Map(this.healingReports);
  }

  async runTask(task: EJaJBezjajTask): Promise<void> {
    try {
      // Publish task received event
      this.eventBus.publish({
        type: 'task_received',
        data: { taskId: task.id, description: task.description },
        source: 'supervisor'
      });

      // Add event to task store if available
      if (this.taskStore) {
        this.taskStore.addEvent(task.id, {
          type: 'task_received',
          timestamp: Date.now(),
          data: { description: task.description }
        });
      }

      // Update task status to planning
      task.status = 'planning';
      if (this.taskStore) {
        this.taskStore.updateTask(task.id, { status: 'planning' });
      }

      // Publish planning start event
      this.eventBus.publish({
        type: 'supervisor_planning',
        data: { taskId: task.id },
        source: 'supervisor'
      });

      // Create plan using planner
      const plan = await this.planner.createPlan(task);

      // Store plan in task
      task.plan = plan;

      // Update task in store
      if (this.taskStore) {
        this.taskStore.updateTask(task.id, { plan });
      }

      // Publish planning complete event
      this.eventBus.publish({
        type: 'supervisor_plan_ready',
        data: { taskId: task.id, plan },
        source: 'supervisor'
      });

      // SAFETY LAYER: Generate pre-execution report
      console.log(`🛡️ Running Safety Analysis for task: ${task.id}`);
      const safetyReport = this.safetyLayer.generateReport(task.id, plan, this.workerPool);

      // Store the report
      this.preExecutionReports.set(task.id, safetyReport);

      // Publish pre-execution report event
      this.eventBus.publish({
        type: 'pre_execution_report',
        data: safetyReport,
        source: 'supervisor'
      });

      // Check if execution is allowed - if not, attempt healing
      if (!safetyReport.allowExecution) {
        console.log(`🚫 Task ${task.id} failed safety analysis, attempting auto-healing...`);

        // AUTO-HEALER: Attempt to fix the issues
        try {
          const healingReport = this.autoHealer.heal(task.id, plan, safetyReport, this.workerPool, task);

          // Store the healing report
          this.healingReports.set(task.id, healingReport);

          // Update plan with healed version
          plan = healingReport.healedPlan;

          if (this.taskStore) {
            this.taskStore.updateTask(task.id, { plan });
          }

          // Publish healing report event
          this.eventBus.publish({
            type: 'healing_report',
            data: healingReport,
            source: 'supervisor'
          });

          // Check if healing was successful
          if (!healingReport.allowExecution) {
            console.log(`🚫 Task ${task.id} BLOCKED - healing unsuccessful`);

            // Update task status to blocked
            task.status = 'error';
            if (this.taskStore) {
              this.taskStore.updateTask(task.id, { status: 'error' });
              this.taskStore.addEvent(task.id, {
                type: 'task_blocked_risk_after_healing',
                timestamp: Date.now(),
                data: {
                  reason: 'Safety analysis and healing both failed',
                  safetyReport,
                  healingReport
                }
              });
            }

            // Publish final blocking event
            this.eventBus.publish({
              type: 'task_blocked_risk_after_healing',
              data: {
                taskId: task.id,
                safetyReport,
                healingReport,
                reason: 'Both safety analysis and auto-healing failed'
              },
              source: 'supervisor'
            });

            return;
          }

          console.log(`✅ Task ${task.id} healed successfully with ${healingReport.appliedPatches.length} patches`);

        } catch (healingError) {
          console.error(`❌ Healing failed for task ${task.id}:`, healingError);

          // Healing failed, block the task
          task.status = 'error';
          if (this.taskStore) {
            this.taskStore.updateTask(task.id, { status: 'error' });
            this.taskStore.addEvent(task.id, {
              type: 'task_blocked_healing_error',
              timestamp: Date.now(),
              data: {
                reason: 'Auto-healing process failed',
                safetyReport,
                healingError: healingError.message
              }
            });
          }

          this.eventBus.publish({
            type: 'task_blocked_healing_error',
            data: {
              taskId: task.id,
              safetyReport,
              healingError: healingError.message
            },
            source: 'supervisor'
          });

          return;
        }

      } else {
        console.log(`✅ Task ${task.id} passed safety analysis, proceeding with execution`);
      }

      // Update task status to running
      task.status = 'running';
      if (this.taskStore) {
        this.taskStore.updateTask(task.id, { status: 'running' });
      }

      // Execute plan using worker pool
      await this.workerPool.executePlan(task, plan);

      // Mark task as complete
      task.status = 'done';
      if (this.taskStore) {
        this.taskStore.updateTask(task.id, { status: 'done' });
        this.taskStore.addEvent(task.id, {
          type: 'task_completed',
          timestamp: Date.now(),
          data: { finalStatus: 'done' }
        });
      }

      // Publish completion event
      this.eventBus.publish({
        type: 'task_completed',
        data: { taskId: task.id, status: 'done' },
        source: 'supervisor'
      });

    } catch (error) {
      console.error(`Error running task ${task.id}:`, error);

      // Mark task as error
      task.status = 'error';
      if (this.taskStore) {
        this.taskStore.updateTask(task.id, { status: 'error' });
        this.taskStore.addEvent(task.id, {
          type: 'task_error',
          timestamp: Date.now(),
          data: { error: error instanceof Error ? error.message : 'Unknown error' }
        });
      }

      // Publish error event
      this.eventBus.publish({
        type: 'task_error',
        data: { taskId: task.id, error: error instanceof Error ? error.message : 'Unknown error' },
        source: 'supervisor'
      });
    }
  }

  async createTask(name: string, description: string, priority: EJaJBezjajTask['priority'] = 'medium'): Promise<EJaJBezjajTask> {
    const task: EJaJBezjajTask = {
      id: `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name,
      description,
      status: 'pending',
      priority,
      createdAt: new Date(),
      updatedAt: new Date(),
      progress: 0,
      steps: []
    };

    this.tasks.set(task.id, task);

    // Plan the task using the planner
    const plan = await this.planner.planTask(task);
    task.steps = plan.steps;

    // Assign to worker pool
    this.workerPool.assignTask(task);

    console.log(`📋 Task created: ${task.name} (${task.id})`);
    return task;
  }

  getTask(taskId: string): EJaJBezjajTask | undefined {
    return this.tasks.get(taskId);
  }

  getAllTasks(): EJaJBezjajTask[] {
    return Array.from(this.tasks.values());
  }

  getActiveTasks(): EJaJBezjajTask[] {
    return this.getAllTasks().filter(task => task.status === 'running');
  }

  async updateTaskStatus(taskId: string, status: EJaJBezjajTask['status'], progress?: number): Promise<void> {
    const task = this.tasks.get(taskId);
    if (!task) return;

    task.status = status;
    task.updatedAt = new Date();

    if (progress !== undefined) {
      task.progress = progress;
    }

    console.log(`📊 Task ${taskId} status updated to ${status}`);
  }

  async completeTask(taskId: string): Promise<void> {
    await this.updateTaskStatus(taskId, 'completed', 100);
    this.workerPool.releaseTask(taskId);
  }

  async failTask(taskId: string, error?: string): Promise<void> {
    const task = this.tasks.get(taskId);
    if (task) {
      task.status = 'failed';
      task.updatedAt = new Date();
      console.log(`❌ Task ${taskId} failed: ${error || 'Unknown error'}`);
    }
    this.workerPool.releaseTask(taskId);
  }
}
