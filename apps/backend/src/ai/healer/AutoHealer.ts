import { TaskPlan, DAGNode, DAGEdge } from '../planner/EJaJBezjajPlanner';
import { PreExecutionReport } from '../safety/ExecutionSafetyLayer';
import { EventBus } from '../../services/EventBus';

export interface AgentRegistry {
  hasSkill(skill: string): boolean;
  getAgents(): Array<{ capabilities: string[] }>;
  spawnAgent?(type: string, capabilities: string[]): any;
}

export interface HealingReport {
  taskId: string;
  appliedPatches: string[];
  healedPlan: TaskPlan;
  riskAfter: {
    remainingRisks: string[];
    improvements: string[];
  };
  allowExecution: boolean;
  healingStats: {
    nodesRemoved: number;
    edgesRemoved: number;
    skillsResolved: number;
    depthReduced: number;
    fanOutReduced: number;
  };
  generatedAt: Date;
}

export interface EJaJBezjajTask {
  id: string;
  description: string;
}

export class AutoHealer {
  private eventBus: EventBus;

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
  }

  /**
   * Main healing method that attempts to fix DAG issues found by ESSL
   */
  heal(taskId: string, plan: TaskPlan, esslReport: PreExecutionReport, registry: AgentRegistry, task?: EJaJBezjajTask): HealingReport {
    this.eventBus.publish({
      type: "autoheal_start",
      data: {
        taskId,
        issuesFound: this.countIssues(esslReport)
      },
      source: 'auto_healer'
    });

    let healedPlan = JSON.parse(JSON.stringify(plan)) as TaskPlan;
    const patches: string[] = [];
    const healingStats = {
      nodesRemoved: 0,
      edgesRemoved: 0,
      skillsResolved: 0,
      depthReduced: 0,
      fanOutReduced: 0
    };

    // 1. Remove unreachable nodes (highest priority fix)
    if (esslReport.dagAnalysis.unreachable.length > 0) {
      const beforeCount = healedPlan.nodes.length;
      healedPlan.nodes = healedPlan.nodes.filter(
        node => !esslReport.dagAnalysis.unreachable.includes(node.id)
      );

      healedPlan.edges = healedPlan.edges.filter(
        edge =>
          !esslReport.dagAnalysis.unreachable.includes(edge.from) &&
          !esslReport.dagAnalysis.unreachable.includes(edge.to)
      );

      healingStats.nodesRemoved = beforeCount - healedPlan.nodes.length;
      healingStats.edgesRemoved = plan.edges.length - healedPlan.edges.length;

      patches.push("pruned_unreachable_nodes");

      this.eventBus.publish({
        type: "autoheal_pruned_nodes",
        data: {
          taskId,
          removed: esslReport.dagAnalysis.unreachable,
          nodesRemoved: healingStats.nodesRemoved,
          edgesRemoved: healingStats.edgesRemoved
        },
        source: 'auto_healer'
      });
    }

    // 2. Attempt to resolve missing skills by spawning agents
    const missingSkills = esslReport.dagAnalysis.missingSkills;
    if (missingSkills.length > 0 && registry.spawnAgent) {
      const resolvedSkills: string[] = [];

      missingSkills.forEach(skill => {
        try {
          // Attempt to spawn an agent with the required skill
          const spawnedAgent = registry.spawnAgent('specialist', [skill]);

          if (spawnedAgent) {
            resolvedSkills.push(skill);
            healingStats.skillsResolved++;

            this.eventBus.publish({
              type: "autoheal_agent_spawned",
              data: {
                taskId,
                skill,
                agentId: spawnedAgent.id,
                agentName: spawnedAgent.name
              },
              source: 'auto_healer'
            });
          }
        } catch (error) {
          console.warn(`Failed to spawn agent for skill ${skill}:`, error);
        }
      });

      if (resolvedSkills.length > 0) {
        patches.push("spawned_missing_agents");
      }
    }

    // 3. Reduce depth if DAG is too deep
    if (esslReport.dagAnalysis.structureRisk.tooDeep) {
      const originalDepth = this.calculateDepth(healedPlan.nodes, healedPlan.edges);
      healedPlan = this.flattenDAG(healedPlan);
      const newDepth = this.calculateDepth(healedPlan.nodes, healedPlan.edges);
      healingStats.depthReduced = originalDepth - newDepth;

      patches.push("flattened_dag");

      this.eventBus.publish({
        type: "autoheal_flattened_dag",
        data: {
          taskId,
          originalDepth,
          newDepth,
          reduction: healingStats.depthReduced
        },
        source: 'auto_healer'
      });
    }

    // 4. Reduce excessive fan-out
    if (esslReport.dagAnalysis.structureRisk.excessiveFanOut) {
      const originalMaxFanOut = this.calculateMaxFanOut(healedPlan.nodes, healedPlan.edges);
      healedPlan = this.compactFanOut(healedPlan);
      const newMaxFanOut = this.calculateMaxFanOut(healedPlan.nodes, healedPlan.edges);
      healingStats.fanOutReduced = originalMaxFanOut - newMaxFanOut;

      patches.push("fanout_reduced");

      this.eventBus.publish({
        type: "autoheal_fanout_reduced",
        data: {
          taskId,
          originalFanOut: originalMaxFanOut,
          newFanOut: newMaxFanOut,
          reduction: healingStats.fanOutReduced
        },
        source: 'auto_healer'
      });
    }

    // 5. Optimize for token efficiency if needed
    if (esslReport.riskProfile.tokenOverrun) {
      healedPlan = this.optimizeForTokens(healedPlan, esslReport);
      patches.push("token_optimized");

      this.eventBus.publish({
        type: "autoheal_token_optimized",
        data: { taskId },
        source: 'auto_healer'
      });
    }

    // 6. Add safety nodes if needed
    if (esslReport.dagAnalysis.structureRisk.tooManyNodes) {
      healedPlan = this.addSafetyNodes(healedPlan);
      patches.push("safety_nodes_added");

      this.eventBus.publish({
        type: "autoheal_safety_nodes",
        data: { taskId },
        source: 'auto_healer'
      });
    }

    // 7. Re-validate the healed plan
    const riskAfter = this.assessRisksAfterHealing(healedPlan, registry);

    // Determine if execution is now safe
    const allowExecution = this.shouldAllowExecution(riskAfter);

    const report: HealingReport = {
      taskId,
      appliedPatches: patches,
      healedPlan,
      riskAfter,
      allowExecution,
      healingStats,
      generatedAt: new Date()
    };

    this.eventBus.publish({
      type: "autoheal_end",
      data: {
        taskId,
        report,
        success: allowExecution,
        patchesApplied: patches.length
      },
      source: 'auto_healer'
    });

    return report;
  }

  /**
   * Count total issues found by ESSL
   */
  private countIssues(esslReport: PreExecutionReport): number {
    let count = 0;

    // Structure risks
    if (esslReport.dagAnalysis.structureRisk.tooDeep) count++;
    if (esslReport.dagAnalysis.structureRisk.tooManyNodes) count++;
    if (esslReport.dagAnalysis.structureRisk.excessiveFanOut) count++;
    if (esslReport.dagAnalysis.structureRisk.unreachableNodes) count++;

    // Other risks
    if (esslReport.riskProfile.missingSkills) count++;
    if (esslReport.riskProfile.tokenOverrun) count++;
    if (esslReport.riskProfile.timeOverrun) count++;

    return count;
  }

  /**
   * Calculate DAG depth
   */
  private calculateDepth(nodes: DAGNode[], edges: DAGEdge[]): number {
    const children: { [key: string]: string[] } = {};

    edges.forEach(edge => {
      if (!children[edge.from]) children[edge.from] = [];
      children[edge.from].push(edge.to);
    });

    function dfs(nodeId: string): number {
      if (!children[nodeId]) return 1;
      return 1 + Math.max(...children[nodeId].map(childId => dfs(childId)));
    }

    const roots = nodes.filter(node =>
      edges.every(edge => edge.to !== node.id)
    );

    if (roots.length === 0) return 999;

    return Math.max(...roots.map(root => dfs(root.id)));
  }

  /**
   * Calculate maximum fan-out
   */
  private calculateMaxFanOut(nodes: DAGNode[], edges: DAGEdge[]): number {
    const counter: { [key: string]: number } = {};

    edges.forEach(edge => {
      counter[edge.from] = (counter[edge.from] || 0) + 1;
    });

    return Math.max(...Object.values(counter), 0);
  }

  /**
   * Flatten DAG to reduce depth
   */
  private flattenDAG(plan: TaskPlan): TaskPlan {
    // Simple flattening: convert to linear chain
    const flattened = {
      nodes: plan.nodes.map((node, index) => ({
        ...node,
        id: `flat_${index}`
      })),
      edges: [] as DAGEdge[]
    };

    // Create sequential edges
    for (let i = 0; i < flattened.nodes.length - 1; i++) {
      flattened.edges.push({
        from: `flat_${i}`,
        to: `flat_${i + 1}`
      });
    }

    return flattened;
  }

  /**
   * Compact excessive fan-out
   */
  private compactFanOut(plan: TaskPlan): TaskPlan {
    const fanOutCount: { [key: string]: number } = {};

    plan.edges.forEach(edge => {
      fanOutCount[edge.from] = (fanOutCount[edge.from] || 0) + 1;
    });

    // Keep only edges where fan-out is reasonable (max 3)
    const compactedEdges = plan.edges.filter(edge =>
      fanOutCount[edge.from] <= 3
    );

    return {
      nodes: plan.nodes,
      edges: compactedEdges
    };
  }

  /**
   * Optimize DAG for token efficiency
   */
  private optimizeForTokens(plan: TaskPlan, esslReport: PreExecutionReport): TaskPlan {
    // Remove nodes with very high estimated token usage
    const optimizedNodes = plan.nodes.filter(node => {
      const estimatedTokens = (node as any).estimatedTokens || 120;
      return estimatedTokens < 500; // Remove very expensive nodes
    });

    // Rebuild edges to maintain connectivity
    const optimizedEdges = plan.edges.filter(edge =>
      optimizedNodes.some(node => node.id === edge.from) &&
      optimizedNodes.some(node => node.id === edge.to)
    );

    return {
      nodes: optimizedNodes,
      edges: optimizedEdges
    };
  }

  /**
   * Add safety/validation nodes
   */
  private addSafetyNodes(plan: TaskPlan): TaskPlan {
    const safetyNodes = plan.nodes.slice(0, Math.min(10, plan.nodes.length)); // Limit to 10 safety nodes

    // Add validation nodes
    safetyNodes.forEach((node, index) => {
      const validationNode: DAGNode = {
        id: `validate_${index}`,
        label: `Validate: ${node.label.substring(0, 20)}...`,
        status: 'pending'
      };

      plan.nodes.push(validationNode);
      plan.edges.push({
        from: node.id,
        to: validationNode.id
      });
    });

    return plan;
  }

  /**
   * Assess remaining risks after healing
   */
  private assessRisksAfterHealing(plan: TaskPlan, registry: AgentRegistry): { remainingRisks: string[], improvements: string[] } {
    const remainingRisks: string[] = [];
    const improvements: string[] = [];

    const depth = this.calculateDepth(plan.nodes, plan.edges);
    const maxFanOut = this.calculateMaxFanOut(plan.nodes, plan.edges);

    // Check structure
    if (depth > 20) remainingRisks.push("still_too_deep");
    else improvements.push("depth_optimized");

    if (plan.nodes.length > 50) remainingRisks.push("still_too_many_nodes");
    else improvements.push("node_count_optimized");

    if (maxFanOut > 5) remainingRisks.push("still_excessive_fanout");
    else improvements.push("fanout_optimized");

    // Check for missing skills (after potential agent spawning)
    const hasAllSkills = plan.nodes.every(node => {
      const requiredSkill = (node as any).requiredSkill;
      return !requiredSkill || registry.hasSkill(requiredSkill);
    });

    if (!hasAllSkills) remainingRisks.push("skills_still_missing");
    else improvements.push("skills_resolved");

    return { remainingRisks, improvements };
  }

  /**
   * Determine if execution should be allowed after healing
   */
  private shouldAllowExecution(riskAfter: { remainingRisks: string[], improvements: string[] }): boolean {
    // Allow execution if no critical risks remain
    const criticalRisks = ['still_too_deep', 'still_too_many_nodes', 'skills_still_missing'];

    return !criticalRisks.some(risk => riskAfter.remainingRisks.includes(risk));
  }

  /**
   * Get healing statistics
   */
  getHealingStats(): { totalHealed: number, successRate: number } {
    // This would track healing success over time
    return { totalHealed: 0, successRate: 0 };
  }
}
