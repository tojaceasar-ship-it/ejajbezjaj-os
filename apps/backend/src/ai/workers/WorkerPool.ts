import { EJaJBezjajTask, TaskPlan } from '../supervisor/EJaJBezjajSupervisor';
import { EventBus } from '../../services/EventBus';
import { DAGNode } from '../planner/EJaJBezjajPlanner';
import { LLMWrapper } from '../../services/LLMWrapper';
import { AgentSandbox } from '../../sandbox/AgentSandbox';

export interface EJaJBezjajAgent {
  id: string;
  name: string;
  type: 'supervisor' | 'worker' | 'specialist';
  status: 'idle' | 'busy' | 'offline';
  capabilities: string[];
  currentTask?: string;
  performance: {
    tasksCompleted: number;
    averageDuration: number;
    successRate: number;
  };
  sandbox?: AgentSandbox;
  level?: number; // Permission level for sandbox
}

export class WorkerPool {
  private agents: Map<string, EJaJBezjajAgent> = new Map();
  private taskAssignments: Map<string, string> = new Map(); // taskId -> agentId
  private eventBus: EventBus;
  private agentRegistry: any; // Will be properly typed later
  private taskStore: any;
  private llmWrapper: LLMWrapper;

  constructor(eventBus: EventBus, taskStore?: any, llmWrapper?: LLMWrapper) {
    this.eventBus = eventBus;
    this.taskStore = taskStore;
    this.llmWrapper = llmWrapper || new LLMWrapper(eventBus);
    this.initializeDefaultAgents();
    console.log('🏭 WorkerPool initialized with default agents');

    // Publish ready event
    this.eventBus.publish({
      type: 'worker_pool_ready',
      data: { message: 'WorkerPool is ready', agentCount: this.agents.size },
      source: 'worker_pool'
    });
  }

  private initializeDefaultAgents(): void {
    const defaultAgents: EJaJBezjajAgent[] = [
      {
        id: 'agent_supervisor_1',
        name: 'EJaJBezjajSupervisor-1',
        type: 'supervisor',
        status: 'idle',
        capabilities: ['task_coordination', 'resource_allocation', 'monitoring'],
        performance: { tasksCompleted: 0, averageDuration: 0, successRate: 1.0 },
        level: 3 // Meta-supervisor level
      },
      {
        id: 'agent_worker_1',
        name: 'Worker-1',
        type: 'worker',
        status: 'idle',
        capabilities: ['code_generation', 'data_processing', 'api_calls'],
        performance: { tasksCompleted: 0, averageDuration: 0, successRate: 1.0 },
        level: 2 // Standard worker level
      },
      {
        id: 'agent_worker_2',
        name: 'Worker-2',
        type: 'worker',
        status: 'idle',
        capabilities: ['code_generation', 'file_operations', 'testing'],
        performance: { tasksCompleted: 0, averageDuration: 0, successRate: 1.0 },
        level: 2 // Standard worker level
      },
      {
        id: 'agent_specialist_1',
        name: 'Specialist-1',
        type: 'specialist',
        status: 'idle',
        capabilities: ['advanced_analysis', 'optimization', 'debugging'],
        performance: { tasksCompleted: 0, averageDuration: 0, successRate: 1.0 },
        level: 2 // Specialist level
      }
    ];

    defaultAgents.forEach(agent => {
      // Create sandbox for each agent
      const sandbox = new AgentSandbox(agent.name, agent.level || 1, this.eventBus);
      agent.sandbox = sandbox;
      this.agents.set(agent.id, agent);
    });
  }

  assignTask(task: EJaJBezjajTask): boolean {
    const availableAgent = this.findAvailableAgent(task);

    if (!availableAgent) {
      console.log(`⚠️ No available agent found for task ${task.id}`);
      return false;
    }

    availableAgent.status = 'busy';
    availableAgent.currentTask = task.id;
    this.taskAssignments.set(task.id, availableAgent.id);

    console.log(`👷 Assigned task ${task.id} to agent ${availableAgent.name}`);
    return true;
  }

  private findAvailableAgent(task: EJaJBezjajTask): EJaJBezjajAgent | undefined {
    // Find idle agents that match task requirements
    const idleAgents = Array.from(this.agents.values()).filter(
      agent => agent.status === 'idle'
    );

    if (idleAgents.length === 0) return undefined;

    // Simple assignment logic - prefer specialists for high priority tasks
    if (task.priority === 'critical' || task.priority === 'high') {
      const specialists = idleAgents.filter(agent => agent.type === 'specialist');
      if (specialists.length > 0) return specialists[0];
    }

    // Otherwise return first available agent
    return idleAgents[0];
  }

  releaseTask(taskId: string): void {
    const agentId = this.taskAssignments.get(taskId);
    if (agentId) {
      const agent = this.agents.get(agentId);
      if (agent) {
        agent.status = 'idle';
        agent.currentTask = undefined;
        agent.performance.tasksCompleted++;
        console.log(`✅ Released task ${taskId} from agent ${agent.name}`);
      }
      this.taskAssignments.delete(taskId);
    }
  }

  getAllAgents(): EJaJBezjajAgent[] {
    return Array.from(this.agents.values());
  }

  getActiveAgents(): EJaJBezjajAgent[] {
    return this.getAllAgents().filter(agent => agent.status === 'busy');
  }

  getAgent(agentId: string): EJaJBezjajAgent | undefined {
    return this.agents.get(agentId);
  }

  /**
   * Check if any agent has a specific skill/capability
   */
  hasSkill(skill: string): boolean {
    for (const agent of this.agents.values()) {
      if (agent.capabilities.includes(skill)) {
        return true;
      }
    }
    return false;
  }

  /**
   * Get all agents (for registry interface)
   */
  getAgents(): Array<{ capabilities: string[] }> {
    return Array.from(this.agents.values()).map(agent => ({
      capabilities: agent.capabilities
    }));
  }

  async spawnAgent(type: EJaJBezjajAgent['type'], capabilities: string[]): Promise<EJaJBezjajAgent> {
    const agentId = `agent_${type}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    // Determine permission level based on type
    const level = type === 'supervisor' ? 3 : type === 'specialist' ? 2 : 1;

    const agent: EJaJBezjajAgent = {
      id: agentId,
      name: `${type.charAt(0).toUpperCase() + type.slice(1)}-${this.agents.size + 1}`,
      type,
      status: 'idle',
      capabilities,
      performance: { tasksCompleted: 0, averageDuration: 0, successRate: 1.0 },
      level
    };

    // Create sandbox for the new agent
    const sandbox = new AgentSandbox(agent.name, level, this.eventBus);
    agent.sandbox = sandbox;

    this.agents.set(agent.id, agent);
    console.log(`🆕 Spawned new ${type} agent: ${agent.name} (level ${level})`);
    return agent;
  }

  updateAgentPerformance(agentId: string, duration: number, success: boolean): void {
    const agent = this.agents.get(agentId);
    if (agent) {
      const perf = agent.performance;
      const totalTasks = perf.tasksCompleted + 1;

      // Update average duration
      perf.averageDuration = ((perf.averageDuration * perf.tasksCompleted) + duration) / totalTasks;

      // Update success rate
      perf.successRate = ((perf.successRate * perf.tasksCompleted) + (success ? 1 : 0)) / totalTasks;

      perf.tasksCompleted = totalTasks;
    }
  }

  async executePlan(task: EJaJBezjajTask, plan: TaskPlan): Promise<void> {
    // Publish worker start event
    this.eventBus.publish({
      type: 'worker_start',
      data: { taskId: task.id, nodeCount: plan.nodes.length },
      source: 'worker_pool'
    });

    console.log(`🏭 Executing DAG for task: ${task.id} with ${plan.nodes.length} nodes`);

    try {
      // Execute nodes in topological order (simplified - just execute in order for now)
      for (const node of plan.nodes) {
        console.log(`⚙️ Executing node ${node.id}: ${node.label}`);

        // Update node status to running
        console.log(`🏃 Starting node ${node.id} for task ${task.id}`);
        this.updateNodeStatus(task.id, node.id, 'running');

        // Publish node start event
        this.eventBus.publish({
          type: 'dag_node_start',
          data: { taskId: task.id, nodeId: node.id, label: node.label },
          source: 'worker_pool'
        });

        // Find assigned agent for this task
        const agentId = this.taskAssignments.get(task.id);
        const agent = agentId ? this.agents.get(agentId) : null;

        if (!agent || !agent.sandbox) {
          console.error(`❌ No sandbox available for task ${task.id}`);
          this.updateNodeStatus(task.id, node.id, 'failed', 0);
          throw new Error('No sandbox available');
        }

        // Execute node using sandboxed LLM call
        const executionPrompt = `You are an expert at executing the task step: "${node.label}" for the overall task: "${task.description}".

Please perform this specific step and provide a detailed result. Be thorough and provide actionable output.

Task Context: ${task.description}
Current Step: ${node.label}

Execute this step now:`;

        const startExecution = Date.now();
        let executionTime = 0;

        try {
          const result = await agent.sandbox.llm(executionPrompt, {
            taskId: task.id,
            nodeId: node.id
          });

          executionTime = Date.now() - startExecution;

          // Log result through sandbox
          agent.sandbox.log(`Node ${node.id} execution completed: ${result.substring(0, 100)}...`);

          // Update node status to completed
          console.log(`✅ Completing node ${node.id} for task ${task.id}`);
          this.updateNodeStatus(task.id, node.id, 'completed', executionTime);

        } catch (error) {
          console.error(`❌ Node ${node.id} execution failed:`, error);

          // Update node status to failed
          executionTime = Date.now() - startExecution;
          this.updateNodeStatus(task.id, node.id, 'failed', executionTime);

          // Publish node error event
          this.eventBus.publish({
            type: 'dag_node_error',
            data: {
              taskId: task.id,
              nodeId: node.id,
              label: node.label,
              error: error instanceof Error ? error.message : 'Unknown error'
            },
            source: 'worker_pool'
          });

          throw error;
        }

        // Publish node completion event
        this.eventBus.publish({
          type: 'dag_node_end',
          data: {
            taskId: task.id,
            nodeId: node.id,
            label: node.label,
            executionTime: executionTime,
            status: 'completed'
          },
          source: 'worker_pool'
        });

        console.log(`✅ Node ${node.id} completed in ${executionTime}ms`);
      }

      // Publish worker completion event
      this.eventBus.publish({
        type: 'worker_end',
        data: { taskId: task.id, status: 'completed' },
        source: 'worker_pool'
      });

      console.log(`🎉 Task ${task.id} execution completed`);

    } catch (error) {
      console.error(`❌ Error executing task ${task.id}:`, error);

      // Publish error event
      this.eventBus.publish({
        type: 'worker_error',
        data: {
          taskId: task.id,
          error: error instanceof Error ? error.message : 'Unknown error'
        },
        source: 'worker_pool'
      });

      throw error;
    }
  }

  private updateNodeStatus(taskId: string, nodeId: string, status: DAGNode['status'], executionTime?: number): void {
    console.log(`🔄 Updating node ${nodeId} status to ${status} for task ${taskId}`);
    if (!this.taskStore) {
      console.log('❌ No task store available');
      return;
    }

    const task = this.taskStore.getTask(taskId);
    if (!task || !task.plan) {
      console.log('❌ Task or plan not found', { task: !!task, plan: task?.plan });
      return;
    }

    // Create a deep copy of the plan to avoid mutation issues
    const updatedPlan = {
      ...task.plan,
      nodes: task.plan.nodes.map((node: DAGNode) => {
        if (node.id === nodeId) {
          const updatedNode = { ...node, status };

          if (status === 'running') {
            updatedNode.startedAt = Date.now();
          } else if (status === 'completed' && executionTime) {
            updatedNode.completedAt = Date.now();
            updatedNode.executionTime = executionTime;
          }

          return updatedNode;
        }
        return node;
      })
    };

    // Update the task in store
    const result = this.taskStore.updateTask(taskId, { plan: updatedPlan });
    console.log(`✅ Task updated: ${!!result}`);
  }
}
