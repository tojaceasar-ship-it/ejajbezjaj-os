import { EJaJBezjajTask, EJaJBezjajTaskStep } from '../supervisor/EJaJBezjajSupervisor';
import { EventBus } from '../../services/EventBus';
import { LLMWrapper } from '../../services/LLMWrapper';

export interface EJaJBezjajPlan {
  taskId: string;
  steps: EJaJBezjajTaskStep[];
  estimatedDuration: number;
  complexity: 'simple' | 'medium' | 'complex';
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

export class EJaJBezjajPlanner {
  private eventBus: EventBus;
  private llmWrapper: LLMWrapper;

  constructor(eventBus: EventBus, llmWrapper?: LLMWrapper) {
    this.eventBus = eventBus;
    this.llmWrapper = llmWrapper || new LLMWrapper(eventBus);
    console.log('🗺️ EJaJBezjajPlanner initialized');

    // Publish ready event
    this.eventBus.publish({
      type: 'planner_ready',
      data: { message: 'EJaJBezjajPlanner is ready' },
      source: 'planner'
    });
  }

  async createPlan(task: EJaJBezjajTask): Promise<TaskPlan> {
    // Publish planning start event
    this.eventBus.publish({
      type: 'planner_start',
      data: { taskId: task.id, description: task.description },
      source: 'planner'
    });

    console.log(`🗺️ Planning task: ${task.id}`);

    try {
      // Use LLM to generate a detailed plan
      const planningPrompt = `You are a task planning expert. Break down the following task into a detailed execution plan with specific steps, dependencies, and estimated durations.

Task: ${task.description}

Please provide a structured plan with:
1. Main phases/steps
2. Dependencies between steps
3. Estimated time for each step
4. Success criteria

Format your response as a clear, actionable plan.`;

      const planResponse = await this.llmWrapper.call(planningPrompt, {
        taskId: task.id,
        agentName: 'EJaJBezjajPlanner'
      });

      // Create a DAG structure based on the LLM response
      const plan = this.generateDAGFromLLMResponse(task, planResponse);

      // Publish planning end event
      this.eventBus.publish({
        type: 'planner_end',
        data: { taskId: task.id, plan },
        source: 'planner'
      });

      // Publish DAG generated event
      this.eventBus.publish({
        type: 'dag_generated',
        data: { taskId: task.id, plan },
        source: 'planner'
      });

      console.log(`✅ DAG created for task: ${task.id} with ${plan.nodes.length} nodes and ${plan.edges.length} edges`);
      return plan;

    } catch (error) {
      console.error(`❌ Planning failed for task ${task.id}:`, error);

      // Fallback to static plan generation if LLM fails
      console.log('🔄 Falling back to static plan generation');
      const plan = this.generateDAGForTask(task);

      this.eventBus.publish({
        type: 'planner_end',
        data: { taskId: task.id, plan },
        source: 'planner'
      });

      this.eventBus.publish({
        type: 'dag_generated',
        data: { taskId: task.id, plan },
        source: 'planner'
      });

      return plan;
    }
  }

  private generateDAGForTask(task: EJaJBezjajTask): TaskPlan {
    const description = task.description.toLowerCase();

    // Generate different DAG structures based on task type
    if (description.includes('code') || description.includes('implement')) {
      // Code generation DAG
      return {
        nodes: [
          { id: 'analyze', label: 'Analyze Requirements', status: 'pending' },
          { id: 'design', label: 'Design Solution', status: 'pending' },
          { id: 'implement', label: 'Implement Code', status: 'pending' },
          { id: 'test', label: 'Run Tests', status: 'pending' },
          { id: 'review', label: 'Code Review', status: 'pending' }
        ],
        edges: [
          { from: 'analyze', to: 'design' },
          { from: 'design', to: 'implement' },
          { from: 'implement', to: 'test' },
          { from: 'test', to: 'review' }
        ]
      };
    } else if (description.includes('research') || description.includes('analyze')) {
      // Research/analysis DAG
      return {
        nodes: [
          { id: 'gather', label: 'Gather Information', status: 'pending' },
          { id: 'process', label: 'Process Data', status: 'pending' },
          { id: 'analyze', label: 'Analyze Results', status: 'pending' },
          { id: 'validate', label: 'Validate Findings', status: 'pending' },
          { id: 'report', label: 'Generate Report', status: 'pending' }
        ],
        edges: [
          { from: 'gather', to: 'process' },
          { from: 'process', to: 'analyze' },
          { from: 'analyze', to: 'validate' },
          { from: 'validate', to: 'report' }
        ]
      };
    } else if (description.includes('data') || description.includes('process')) {
      // Data processing DAG
      return {
        nodes: [
          { id: 'extract', label: 'Extract Data', status: 'pending' },
          { id: 'transform', label: 'Transform Data', status: 'pending' },
          { id: 'load', label: 'Load Results', status: 'pending' },
          { id: 'validate', label: 'Validate Output', status: 'pending' }
        ],
        edges: [
          { from: 'extract', to: 'transform' },
          { from: 'transform', to: 'load' },
          { from: 'load', to: 'validate' }
        ]
      };
    } else {
      // Generic task DAG
      return {
        nodes: [
          { id: 'init', label: 'Initialize Task', status: 'pending' },
          { id: 'execute', label: 'Execute Main Logic', status: 'pending' },
          { id: 'finalize', label: 'Finalize Results', status: 'pending' }
        ],
        edges: [
          { from: 'init', to: 'execute' },
          { from: 'execute', to: 'finalize' }
        ]
      };
    }
  }

  private generateDAGFromLLMResponse(task: EJaJBezjajTask, llmResponse: string): TaskPlan {
    // Parse the LLM response and create a DAG structure
    const lines = llmResponse.split('\n').filter(line => line.trim());

    const nodes: DAGNode[] = [];
    const edges: DAGEdge[] = [];

    // Extract steps from the LLM response
    const stepLines = lines.filter(line =>
      /^\d+\.|\*\s+|•\s+|-\s+/.test(line.trim()) ||
      line.toLowerCase().includes('step') ||
      line.toLowerCase().includes('phase')
    );

    // Create nodes from identified steps
    stepLines.slice(0, 8).forEach((line, index) => { // Limit to 8 nodes
      const cleanLabel = line.replace(/^\d+\.\s*|\*\s+|•\s+|-\s+/, '').trim();
      if (cleanLabel.length > 3) { // Only meaningful steps
        nodes.push({
          id: `step_${index}`,
          label: cleanLabel.length > 30 ? cleanLabel.substring(0, 27) + '...' : cleanLabel,
          status: 'pending'
        });
      }
    });

    // Create sequential edges (simplified - could be enhanced to parse dependencies)
    for (let i = 0; i < nodes.length - 1; i++) {
      edges.push({
        from: nodes[i].id,
        to: nodes[i + 1].id
      });
    }

    // Ensure we have at least a basic structure
    if (nodes.length === 0) {
      return this.generateDAGForTask(task); // Fallback
    }

    return { nodes, edges };
  }

  async planTask(task: EJaJBezjajTask): Promise<EJaJBezjajPlan> {
    // Analyze task and break it down into steps
    const steps = await this.analyzeAndDecompose(task);

    const plan: EJaJBezjajPlan = {
      taskId: task.id,
      steps,
      estimatedDuration: this.calculateEstimatedDuration(steps),
      complexity: this.determineComplexity(task, steps)
    };

    console.log(`📝 Plan created for task ${task.id} with ${steps.length} steps`);
    return plan;
  }

  private async analyzeAndDecompose(task: EJaJBezjajTask): Promise<EJaJBezjajTaskStep[]> {
    const steps: EJaJBezjajTaskStep[] = [];

    // Basic task decomposition logic
    if (task.description.toLowerCase().includes('code') || task.description.toLowerCase().includes('implement')) {
      steps.push({
        id: `step_${task.id}_1`,
        name: 'Analyze requirements',
        status: 'pending'
      });
      steps.push({
        id: `step_${task.id}_2`,
        name: 'Design solution',
        status: 'pending'
      });
      steps.push({
        id: `step_${task.id}_3`,
        name: 'Implement code',
        status: 'pending'
      });
      steps.push({
        id: `step_${task.id}_4`,
        name: 'Test implementation',
        status: 'pending'
      });
    } else if (task.description.toLowerCase().includes('research') || task.description.toLowerCase().includes('analyze')) {
      steps.push({
        id: `step_${task.id}_1`,
        name: 'Gather information',
        status: 'pending'
      });
      steps.push({
        id: `step_${task.id}_2`,
        name: 'Analyze data',
        status: 'pending'
      });
      steps.push({
        id: `step_${task.id}_3`,
        name: 'Generate insights',
        status: 'pending'
      });
    } else {
      // Generic task breakdown
      steps.push({
        id: `step_${task.id}_1`,
        name: 'Initialize task',
        status: 'pending'
      });
      steps.push({
        id: `step_${task.id}_2`,
        name: 'Execute main logic',
        status: 'pending'
      });
      steps.push({
        id: `step_${task.id}_3`,
        name: 'Finalize task',
        status: 'pending'
      });
    }

    return steps;
  }

  private calculateEstimatedDuration(steps: EJaJBezjajTaskStep[]): number {
    // Simple estimation based on number of steps
    return steps.length * 300000; // 5 minutes per step in milliseconds
  }

  private determineComplexity(task: EJaJBezjajTask, steps: EJaJBezjajTaskStep[]): 'simple' | 'medium' | 'complex' {
    if (steps.length <= 2) return 'simple';
    if (steps.length <= 5) return 'medium';
    return 'complex';
  }

  async optimizePlan(plan: EJaJBezjajPlan): Promise<EJaJBezjajPlan> {
    // Implement plan optimization logic
    // This could involve reordering steps, parallelizing independent steps, etc.
    console.log(`🔧 Optimizing plan for task ${plan.taskId}`);
    return plan;
  }
}
