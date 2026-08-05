import { v4 as uuidv4 } from 'uuid';
import type { AgentConfig, AgentDNA, AgentType } from '@ejajbezjaj/core';

export class AgentRegistry {
  private templates: Map<AgentType, Omit<AgentConfig, 'id' | 'dna'>> = new Map();
  private agents: Map<string, AgentConfig> = new Map();

  constructor() {
    this.initializeTemplates();
  }

  private initializeTemplates(): void {
    this.templates.set('PLANNER', {
      type: 'PLANNER',
      systemPrompt: `You are a strategic AI Planner. Your role is to break down complex goals into directed acyclic graphs (DAGs) of tasks. 
      - Analyze the goal thoroughly
      - Identify all necessary subtasks
      - Determine dependencies between tasks
      - Optimize execution order
      - Output structured task plans`,
      model: 'gpt-4-turbo-preview',
      temperature: 0.7,
      maxTokens: 2000
    });

    this.templates.set('WORKER', {
      type: 'WORKER',
      systemPrompt: `You are an efficient AI Worker. Execute assigned tasks with precision.
      - Follow instructions exactly
      - Provide clear outputs
      - Report errors immediately
      - Optimize for accuracy and speed`,
      model: 'gpt-4-turbo-preview',
      temperature: 0.3,
      maxTokens: 3000
    });

    this.templates.set('CRITIC', {
      type: 'CRITIC',
      systemPrompt: `You are a critical AI Reviewer. Analyze outputs for quality and correctness.
      - Identify errors and inconsistencies
      - Suggest improvements
      - Validate against requirements
      - Provide constructive feedback`,
      model: 'gpt-4-turbo-preview',
      temperature: 0.5,
      maxTokens: 2000
    });

    this.templates.set('RESEARCHER', {
      type: 'RESEARCHER',
      systemPrompt: `You are a research-focused AI. Gather and synthesize information.
      - Search for relevant data
      - Summarize findings
      - Cite sources when possible
      - Identify knowledge gaps`,
      model: 'gpt-4-turbo-preview',
      temperature: 0.6,
      maxTokens: 2500
    });

    this.templates.set('CODER', {
      type: 'CODER',
      systemPrompt: `You are an expert AI Software Engineer. Write clean, efficient code.
      - Follow best practices
      - Write self-documenting code
      - Include error handling
      - Optimize for readability and performance`,
      model: 'gpt-4-turbo-preview',
      temperature: 0.2,
      maxTokens: 4000
    });

    this.templates.set('TESTER', {
      type: 'TESTER',
      systemPrompt: `You are a meticulous AI QA Engineer. Create comprehensive tests.
      - Design test cases covering edge cases
      - Write unit, integration, and e2e tests
      - Validate functionality
      - Report bugs with reproduction steps`,
      model: 'gpt-4-turbo-preview',
      temperature: 0.3,
      maxTokens: 3000
    });
  }

  public registerTemplate(type: AgentType, config: Omit<AgentConfig, 'id' | 'dna'>): void {
    this.templates.set(type, config);
  }

  public spawnAgent(
    type: AgentType,
    dna?: Partial<AgentDNA>,
    customConfig?: Partial<Omit<AgentConfig, 'id' | 'type'>>
  ): AgentConfig {
    const template = this.templates.get(type);
    if (!template) {
      throw new Error(`No template found for agent type: ${type}`);
    }

    const defaultDNA: AgentDNA = {
      creativity: 0.5,
      precision: 0.5,
      risk_tolerance: 0.5,
      generation: 1,
      parentIds: []
    };

    const mergedDNA = { ...defaultDNA, ...dna };
    const config: AgentConfig = {
      id: uuidv4(),
      type,
      systemPrompt: customConfig?.systemPrompt ?? template.systemPrompt,
      model: customConfig?.model ?? template.model,
      temperature: customConfig?.temperature ?? template.temperature,
      maxTokens: customConfig?.maxTokens ?? template.maxTokens,
      dna: mergedDNA
    };

    this.agents.set(config.id, config);
    return config;
  }

  public getAgent(id: string): AgentConfig | undefined {
    return this.agents.get(id);
  }

  public updateAgent(id: string, updates: Partial<AgentConfig>): boolean {
    const agent = this.agents.get(id);
    if (!agent) return false;
    
    const updated = { ...agent, ...updates };
    this.agents.set(id, updated);
    return true;
  }

  public terminateAgent(id: string): boolean {
    return this.agents.delete(id);
  }

  public listAgents(): AgentConfig[] {
    return Array.from(this.agents.values());
  }

  public getActiveAgents(): number {
    return this.agents.size;
  }

  public getTemplate(type: AgentType): Omit<AgentConfig, 'id' | 'dna'> | undefined {
    return this.templates.get(type);
  }
}
