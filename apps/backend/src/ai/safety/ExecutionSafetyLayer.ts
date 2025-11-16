import { TaskPlan, DAGNode, DAGEdge } from '../planner/EJaJBezjajPlanner';

export interface AgentRegistry {
  hasSkill(skill: string): boolean;
  getAgents(): Array<{ capabilities: string[] }>;
}

export interface DAGSafetyAnalysis {
  structureRisk: {
    tooManyNodes: boolean;
    tooDeep: boolean;
    excessiveFanOut: boolean;
    unreachableNodes: boolean;
  };
  depth: number;
  fanOut: number;
  unreachable: string[];
  missingSkills: string[];
}

export interface TokenEstimation {
  tokens: number;
  costUSD: number;
}

export interface TimeEstimation {
  ms: number;
}

export interface RiskProfile {
  structure: {
    tooDeep: boolean;
    tooManyNodes: boolean;
    excessiveFanOut: boolean;
    unreachableNodes: boolean;
  };
  missingSkills: boolean;
  tokenOverrun: boolean;
  timeOverrun: boolean;
}

export interface PreExecutionReport {
  taskId: string;
  dagAnalysis: DAGSafetyAnalysis;
  tokenEst: TokenEstimation;
  timeEst: TimeEstimation;
  riskProfile: RiskProfile;
  allowExecution: boolean;
  generatedAt: Date;
  recommendations: string[];
}

export class ExecutionSafetyLayer {
  private maxDepth: number;
  private maxNodes: number;
  private maxFanOut: number;

  constructor(options: { maxDepth?: number; maxNodes?: number; maxFanOut?: number } = {}) {
    this.maxDepth = options.maxDepth || 20;
    this.maxNodes = options.maxNodes || 50;
    this.maxFanOut = options.maxFanOut || 5;
  }

  /**
   * Main analysis method for DAG safety
   */
  analyzeDAG(plan: TaskPlan, agentsRegistry: AgentRegistry): DAGSafetyAnalysis {
    const nodes = plan.nodes || [];
    const edges = plan.edges || [];

    const depth = this.computeDepth(nodes, edges);
    const fanOut = this.computeFanOut(nodes, edges);
    const unreachable = this.findUnreachableNodes(nodes, edges);
    const missingSkills = this.findMissingSkills(nodes, agentsRegistry);

    const structureRisk = {
      tooManyNodes: nodes.length > this.maxNodes,
      tooDeep: depth > this.maxDepth,
      excessiveFanOut: fanOut > this.maxFanOut,
      unreachableNodes: unreachable.length > 0
    };

    return {
      structureRisk,
      depth,
      fanOut,
      unreachable,
      missingSkills
    };
  }

  /**
   * Compute maximum depth of the DAG
   */
  private computeDepth(nodes: DAGNode[], edges: DAGEdge[]): number {
    const children: { [key: string]: string[] } = {};

    // Build adjacency list
    edges.forEach(edge => {
      if (!children[edge.from]) children[edge.from] = [];
      children[edge.from].push(edge.to);
    });

    // DFS to compute depth
    function dfs(nodeId: string): number {
      if (!children[nodeId]) return 1;
      return 1 + Math.max(...children[nodeId].map(childId => dfs(childId)));
    }

    // Find root nodes (nodes with no incoming edges)
    const roots = nodes.filter(node =>
      edges.every(edge => edge.to !== node.id)
    );

    if (roots.length === 0) return 999; // Invalid DAG

    return Math.max(...roots.map(root => dfs(root.id)));
  }

  /**
   * Compute maximum fan-out (number of outgoing edges from any node)
   */
  private computeFanOut(nodes: DAGNode[], edges: DAGEdge[]): number {
    const counter: { [key: string]: number } = {};

    edges.forEach(edge => {
      counter[edge.from] = (counter[edge.from] || 0) + 1;
    });

    return Math.max(...Object.values(counter), 0);
  }

  /**
   * Find nodes that are unreachable from root nodes
   */
  private findUnreachableNodes(nodes: DAGNode[], edges: DAGEdge[]): string[] {
    const reachable = new Set<string>();
    const roots = nodes.filter(node =>
      edges.every(edge => edge.to !== node.id)
    );

    const graph: { [key: string]: string[] } = {};

    // Build adjacency list
    edges.forEach(edge => {
      if (!graph[edge.from]) graph[edge.from] = [];
      graph[edge.from].push(edge.to);
    });

    // DFS from roots
    function dfs(nodeId: string): void {
      reachable.add(nodeId);
      (graph[nodeId] || []).forEach(childId => dfs(childId));
    }

    roots.forEach(root => dfs(root.id));

    return nodes
      .filter(node => !reachable.has(node.id))
      .map(node => node.id);
  }

  /**
   * Find required skills that no agent can provide
   */
  private findMissingSkills(nodes: DAGNode[], registry: AgentRegistry): string[] {
    const missingSkills: string[] = [];

    nodes.forEach(node => {
      // Check if node has requiredSkill property (we'll add this to DAGNode interface)
      const requiredSkill = (node as any).requiredSkill;
      if (requiredSkill && !registry.hasSkill(requiredSkill)) {
        if (!missingSkills.includes(requiredSkill)) {
          missingSkills.push(requiredSkill);
        }
      }
    });

    return missingSkills;
  }

  /**
   * Estimate total tokens and cost for execution
   */
  estimateTokens(plan: TaskPlan, agentsRegistry: AgentRegistry): TokenEstimation {
    let tokens = 0;

    plan.nodes.forEach(node => {
      // Use estimatedTokens if available, otherwise base on node complexity
      const complexity = (node as any).estimatedTokens || this.estimateNodeComplexity(node);
      tokens += complexity;
    });

    const costUSD = tokens * 0.000002; // Approximate cost per token

    return { tokens, costUSD };
  }

  /**
   * Estimate execution time
   */
  estimateExecutionTime(plan: TaskPlan): TimeEstimation {
    const baseTimePerNode = 300; // 300ms per node average
    const parallelizationFactor = 0.7; // Assume 70% parallelization efficiency

    const ms = Math.ceil(plan.nodes.length * baseTimePerNode * parallelizationFactor);

    return { ms };
  }

  /**
   * Estimate complexity of a single node based on its properties
   */
  private estimateNodeComplexity(node: DAGNode): number {
    let complexity = 120; // Base complexity

    // Increase based on label length (rough proxy for task complexity)
    if (node.label) {
      complexity += Math.min(node.label.length * 2, 200);
    }

    // Increase for nodes that might require more processing
    const complexKeywords = ['analyze', 'optimize', 'debug', 'research', 'design'];
    if (node.label && complexKeywords.some(keyword =>
      node.label.toLowerCase().includes(keyword)
    )) {
      complexity *= 1.5;
    }

    return Math.round(complexity);
  }

  /**
   * Generate complete pre-execution report
   */
  generateReport(taskId: string, plan: TaskPlan, registry: AgentRegistry): PreExecutionReport {
    const dagAnalysis = this.analyzeDAG(plan, registry);
    const tokenEst = this.estimateTokens(plan, registry);
    const timeEst = this.estimateExecutionTime(plan);

    const riskProfile: RiskProfile = {
      structure: dagAnalysis.structureRisk,
      missingSkills: dagAnalysis.missingSkills.length > 0,
      tokenOverrun: tokenEst.tokens > 3000,
      timeOverrun: timeEst.ms > 15000
    };

    const allowExecution =
      !riskProfile.structure.tooDeep &&
      !riskProfile.structure.tooManyNodes &&
      !riskProfile.tokenOverrun &&
      !riskProfile.timeOverrun &&
      dagAnalysis.missingSkills.length === 0;

    const recommendations: string[] = [];

    if (riskProfile.structure.tooDeep) {
      recommendations.push("DAG depth exceeds maximum. Consider breaking down complex tasks into smaller steps.");
    }

    if (riskProfile.structure.tooManyNodes) {
      recommendations.push("Too many nodes in DAG. Consider consolidating similar tasks.");
    }

    if (riskProfile.structure.excessiveFanOut) {
      recommendations.push("High fan-out detected. Consider sequential processing to reduce complexity.");
    }

    if (dagAnalysis.unreachable.length > 0) {
      recommendations.push(`Found ${dagAnalysis.unreachable.length} unreachable nodes. Check DAG structure.`);
    }

    if (riskProfile.missingSkills) {
      recommendations.push(`Missing skills: ${dagAnalysis.missingSkills.join(', ')}. Add agents with required capabilities.`);
    }

    if (riskProfile.tokenOverrun) {
      recommendations.push("Estimated token usage is high. Consider simplifying the task or breaking it down.");
    }

    if (riskProfile.timeOverrun) {
      recommendations.push("Estimated execution time is long. Consider parallel processing or task optimization.");
    }

    if (allowExecution) {
      recommendations.push("✅ DAG structure is safe for execution.");
    }

    return {
      taskId,
      dagAnalysis,
      tokenEst,
      timeEst,
      riskProfile,
      allowExecution,
      generatedAt: new Date(),
      recommendations
    };
  }

  /**
   * Quick validation for simple checks
   */
  validate(plan: TaskPlan): { valid: boolean; reason?: string } {
    const nodes = plan.nodes || [];
    const edges = plan.edges || [];

    if (nodes.length === 0) {
      return { valid: false, reason: "DAG has no nodes" };
    }

    if (nodes.length > this.maxNodes) {
      return { valid: false, reason: `Too many nodes: ${nodes.length} > ${this.maxNodes}` };
    }

    const depth = this.computeDepth(nodes, edges);
    if (depth > this.maxDepth) {
      return { valid: false, reason: `DAG too deep: ${depth} > ${this.maxDepth}` };
    }

    const unreachable = this.findUnreachableNodes(nodes, edges);
    if (unreachable.length > 0) {
      return { valid: false, reason: `Unreachable nodes: ${unreachable.join(', ')}` };
    }

    return { valid: true };
  }
}
