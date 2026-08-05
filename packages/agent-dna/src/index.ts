/**
 * Agent DNA - Genetic Evolution System for AI Agents
 * 
 * This module implements biological evolution simulation for AI agents,
 * allowing the system to self-improve based on success history.
 */

import { v4 as uuidv4 } from 'uuid';

/**
 * DNA Traits that define an agent's characteristics
 */
export interface DNAScores {
  creativity: number;        // 0-1: Ability to generate novel solutions
  precision: number;         // 0-1: Accuracy and attention to detail
  risk_tolerance: number;    // 0-1: Willingness to try risky approaches
  efficiency: number;        // 0-1: Resource optimization capability
  adaptability: number;      // 0-1: Speed of learning from feedback
  collaboration: number;     // 0-1: Ability to work with other agents
}

/**
 * Agent DNA structure containing genetic information
 */
export interface AgentDNA {
  id: string;
  generation: number;
  traits: DNAScores;
  parentId?: string;
  fitness?: number;
  createdAt: number;
}

/**
 * Success metrics used to calculate fitness
 */
export interface SuccessMetrics {
  tasksCompleted: number;
  successRate: number;       // 0-1
  averageTime: number;       // ms
  tokenEfficiency: number;   // tokens per task
  errorRate: number;         // 0-1
  innovationScore?: number;  // Optional: novelty of solutions
}

/**
 * Configuration for DNA operations
 */
export interface DNAConfig {
  mutationRate: number;      // Probability of trait mutation (0-1)
  mutationMagnitude: number; // Max change per mutation (0-1)
  crossoverRate: number;     // Probability of crossover (0-1)
  elitismCount: number;      // Number of top agents to preserve
  populationSize: number;    // Target population size
}

/**
 * Default DNA configuration
 */
const DEFAULT_CONFIG: DNAConfig = {
  mutationRate: 0.1,
  mutationMagnitude: 0.15,
  crossoverRate: 0.7,
  elitismCount: 2,
  populationSize: 20
};

/**
 * Default DNA traits for new agents
 */
const DEFAULT_TRAITS: DNAScores = {
  creativity: 0.5,
  precision: 0.5,
  risk_tolerance: 0.5,
  efficiency: 0.5,
  adaptability: 0.5,
  collaboration: 0.5
};

/**
 * AgentDNA Class - Manages genetic evolution of AI agents
 */
export class AgentDNA {
  private config: DNAConfig;
  private population: Map<string, AgentDNA> = new Map();
  private fitnessHistory: Map<string, SuccessMetrics[]> = new Map();

  constructor(config?: Partial<DNAConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Create a new agent with random or default DNA
   */
  createAgent(parentId?: string, generation: number = 1): AgentDNA {
    const dna: AgentDNA = {
      id: uuidv4(),
      generation,
      traits: parentId ? this.mutate(this.getAgent(parentId)!.traits) : { ...DEFAULT_TRAITS },
      parentId,
      createdAt: Date.now()
    };

    this.population.set(dna.id, dna);
    return dna;
  }

  /**
   * Get an agent's DNA by ID
   */
  getAgent(id: string): AgentDNA | null {
    return this.population.get(id) || null;
  }

  /**
   * Calculate fitness score based on success metrics
   */
  calculateFitness(metrics: SuccessMetrics): number {
    const weights = {
      successRate: 0.35,
      efficiency: 0.25,
      adaptability: 0.2,
      errorRate: 0.2
    };

    const normalizedEfficiency = 1 / (1 + metrics.averageTime / 10000);
    const fitness = 
      (metrics.successRate * weights.successRate) +
      (normalizedEfficiency * weights.efficiency) +
      ((1 - metrics.errorRate) * weights.errorRate) +
      (metrics.innovationScore || 0.5) * weights.adaptability;

    return Math.min(1, Math.max(0, fitness));
  }

  /**
   * Record success metrics for an agent
   */
  recordMetrics(agentId: string, metrics: SuccessMetrics): void {
    if (!this.fitnessHistory.has(agentId)) {
      this.fitnessHistory.set(agentId, []);
    }
    this.fitnessHistory.get(agentId)!.push(metrics);

    // Update fitness score
    const agent = this.population.get(agentId);
    if (agent) {
      const allMetrics = this.fitnessHistory.get(agentId)!;
      const avgMetrics = this.averageMetrics(allMetrics);
      agent.fitness = this.calculateFitness(avgMetrics);
    }
  }

  /**
   * Mutate DNA traits based on configuration
   */
  private mutate(traits: DNAScores): DNAScores {
    const mutated = { ...traits };
    const keys = Object.keys(mutated) as (keyof DNAScores)[];

    keys.forEach(key => {
      if (Math.random() < this.config.mutationRate) {
        const change = (Math.random() - 0.5) * 2 * this.config.mutationMagnitude;
        mutated[key] = Math.min(1, Math.max(0, mutated[key] + change));
      }
    });

    return mutated;
  }

  /**
   * Perform crossover between two parent DNAs
   */
  crossover(parent1Id: string, parent2Id: string): AgentDNA {
    const parent1 = this.getAgent(parent1Id);
    const parent2 = this.getAgent(parent2Id);

    if (!parent1 || !parent2) {
      throw new Error('Parent DNA not found');
    }

    const child: AgentDNA = {
      id: uuidv4(),
      generation: Math.max(parent1.generation, parent2.generation) + 1,
      traits: this.performCrossover(parent1.traits, parent2.traits),
      parentId: parent1.id,
      createdAt: Date.now()
    };

    this.population.set(child.id, child);
    return child;
  }

  /**
   * Perform crossover operation on traits
   */
  private performCrossover(traits1: DNAScores, traits2: DNAScores): DNAScores {
    const child: DNAScores = {} as DNAScores;
    const keys = Object.keys(traits1) as (keyof DNAScores)[];

    keys.forEach(key => {
      // Uniform crossover with bias toward fitter parent
      if (Math.random() < this.config.crossoverRate) {
        child[key] = Math.random() > 0.5 ? traits1[key] : traits2[key];
      } else {
        // Blended crossover
        child[key] = (traits1[key] + traits2[key]) / 2;
      }
    });

    // Apply small mutation to child
    return this.mutate(child);
  }

  /**
   * Select best agents from population based on fitness
   */
  selectBest(count: number = this.config.elitismCount): AgentDNA[] {
    const sorted = Array.from(this.population.values())
      .filter(a => a.fitness !== undefined)
      .sort((a, b) => (b.fitness || 0) - (a.fitness || 0));

    return sorted.slice(0, count);
  }

  /**
   * Get entire population sorted by fitness
   */
  getPopulationSorted(): AgentDNA[] {
    return Array.from(this.population.values())
      .sort((a, b) => (b.fitness || 0) - (a.fitness || 0));
  }

  /**
   * Evolve population - create new generation
   */
  evolve(generations: number = 1): AgentDNA[] {
    const newAgents: AgentDNA[] = [];

    for (let gen = 0; gen < generations; gen++) {
      // Select elite agents
      const elites = this.selectBest(this.config.elitismCount);

      // Create new agents through crossover and mutation
      while (this.population.size < this.config.populationSize) {
        // Tournament selection
        const parent1 = this.tournamentSelect();
        const parent2 = this.tournamentSelect();

        if (parent1 && parent2 && parent1.id !== parent2.id) {
          const child = this.crossover(parent1.id, parent2.id);
          newAgents.push(child);
        } else if (parent1) {
          const child = this.createAgent(parent1.id, parent1.generation + 1);
          newAgents.push(child);
        }
      }
    }

    return newAgents;
  }

  /**
   * Tournament selection for parent choice
   */
  private tournamentSelect(tournamentSize: number = 3): AgentDNA | null {
    const candidates: AgentDNA[] = [];
    
    for (let i = 0; i < tournamentSize; i++) {
      const randomId = Array.from(this.population.keys())[
        Math.floor(Math.random() * this.population.size)
      ];
      const agent = this.population.get(randomId);
      if (agent) candidates.push(agent);
    }

    return candidates.sort((a, b) => (b.fitness || 0) - (a.fitness || 0))[0] || null;
  }

  /**
   * Average multiple success metrics
   */
  private averageMetrics(metricsArray: SuccessMetrics[]): SuccessMetrics {
    const count = metricsArray.length;
    if (count === 0) {
      return {
        tasksCompleted: 0,
        successRate: 0,
        averageTime: 0,
        tokenEfficiency: 0,
        errorRate: 0
      };
    }

    return {
      tasksCompleted: metricsArray.reduce((sum, m) => sum + m.tasksCompleted, 0) / count,
      successRate: metricsArray.reduce((sum, m) => sum + m.successRate, 0) / count,
      averageTime: metricsArray.reduce((sum, m) => sum + m.averageTime, 0) / count,
      tokenEfficiency: metricsArray.reduce((sum, m) => sum + m.tokenEfficiency, 0) / count,
      errorRate: metricsArray.reduce((sum, m) => sum + m.errorRate, 0) / count,
      innovationScore: metricsArray.reduce((sum, m) => sum + (m.innovationScore || 0.5), 0) / count
    };
  }

  /**
   * Export DNA state for persistence
   */
  exportState(): object {
    return {
      config: this.config,
      population: Array.from(this.population.values()),
      fitnessHistory: Array.from(this.fitnessHistory.entries())
    };
  }

  /**
   * Import DNA state from persistence
   */
  importState(state: any): void {
    if (state.config) {
      this.config = { ...DEFAULT_CONFIG, ...state.config };
    }
    if (state.population) {
      state.population.forEach((dna: AgentDNA) => {
        this.population.set(dna.id, dna);
      });
    }
    if (state.fitnessHistory) {
      state.fitnessHistory.forEach(([id, metrics]: [string, SuccessMetrics[]]) => {
        this.fitnessHistory.set(id, metrics);
      });
    }
  }

  /**
   * Get statistics about the population
   */
  getStatistics(): {
    populationSize: number;
    averageFitness: number;
    maxFitness: number;
    minFitness: number;
    averageGeneration: number;
  } {
    const agents = Array.from(this.population.values()).filter(a => a.fitness !== undefined);
    
    if (agents.length === 0) {
      return {
        populationSize: this.population.size,
        averageFitness: 0,
        maxFitness: 0,
        minFitness: 0,
        averageGeneration: 0
      };
    }

    const fitnesses = agents.map(a => a.fitness!);
    const generations = agents.map(a => a.generation);

    return {
      populationSize: this.population.size,
      averageFitness: fitnesses.reduce((sum, f) => sum + f, 0) / fitnesses.length,
      maxFitness: Math.max(...fitnesses),
      minFitness: Math.min(...fitnesses),
      averageGeneration: generations.reduce((sum, g) => sum + g, 0) / generations.length
    };
  }
}

export default AgentDNA;
