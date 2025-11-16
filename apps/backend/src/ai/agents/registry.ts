import { EJaJBezjajAgent } from '../workers/WorkerPool';
import { EventBus } from '../../services/EventBus';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface StaticAgent {
  name: string;
  type: string;
  description?: string;
  promptPath?: string;
  status: 'online';
}

export interface DynamicAgent extends StaticAgent {
  id: string;
  spawnedAt: number;
}

export interface AgentTemplate {
  id: string;
  name: string;
  description: string;
  type: EJaJBezjajAgent['type'];
  capabilities: string[];
  promptFile: string;
  config: {
    maxConcurrency: number;
    timeout: number;
    retryAttempts: number;
  };
}

export class AgentRegistry {
  private templates: Map<string, AgentTemplate> = new Map();
  private staticAgents: StaticAgent[] = [];
  private dynamicAgents: DynamicAgent[] = [];
  private eventBus: EventBus;
  private promptsDir: string;

  constructor(eventBus: EventBus) {
    this.eventBus = eventBus;
    this.promptsDir = path.join(__dirname, '../../../../../packages/prompts/agents');
    this.initializeTemplates();
    this.initializeStaticAgents();
  }

  private initializeTemplates(): void {
    const templates: AgentTemplate[] = [
      {
        id: 'supervisor_template',
        name: 'EJaJBezjajSupervisor',
        description: 'Orchestrates and manages the entire agent system',
        type: 'supervisor',
        capabilities: ['task_coordination', 'resource_allocation', 'monitoring', 'decision_making'],
        promptFile: 'supervisor.txt',
        config: {
          maxConcurrency: 1,
          timeout: 300000, // 5 minutes
          retryAttempts: 3
        }
      },
      {
        id: 'worker_template',
        name: 'Worker Agent',
        description: 'Executes tasks and performs work',
        type: 'worker',
        capabilities: ['code_generation', 'data_processing', 'api_calls', 'file_operations'],
        promptFile: 'worker.txt',
        config: {
          maxConcurrency: 5,
          timeout: 60000, // 1 minute
          retryAttempts: 2
        }
      },
      {
        id: 'specialist_template',
        name: 'Specialist Agent',
        description: 'Handles complex and specialized tasks',
        type: 'specialist',
        capabilities: ['advanced_analysis', 'optimization', 'debugging', 'research'],
        promptFile: 'agent-base.txt',
        config: {
          maxConcurrency: 2,
          timeout: 180000, // 3 minutes
          retryAttempts: 3
        }
      }
    ];

    templates.forEach(template => {
      this.templates.set(template.id, template);
    });

    console.log('📋 Agent registry initialized with templates');
  }

  private initializeStaticAgents(): void {
    // Initialize static agents from templates
    this.staticAgents = [
      {
        name: 'EJaJBezjajSupervisor',
        type: 'supervisor',
        description: 'Orchestrates and manages the entire agent system',
        promptPath: 'supervisor.txt',
        status: 'online'
      },
      {
        name: 'WorkerAgent',
        type: 'worker',
        description: 'Executes tasks and performs work',
        promptPath: 'worker.txt',
        status: 'online'
      },
      {
        name: 'SpecialistAgent',
        type: 'specialist',
        description: 'Handles complex and specialized tasks',
        promptPath: 'agent-base.txt',
        status: 'online'
      }
    ];

    console.log('🏗️ Static agents initialized');
  }

  // List all agents (static + dynamic)
  listAgents(): { static: StaticAgent[]; dynamic: DynamicAgent[] } {
    return {
      static: [...this.staticAgents],
      dynamic: [...this.dynamicAgents]
    };
  }

  // Get agent by name or id
  getAgent(identifier: string): StaticAgent | DynamicAgent | null {
    // Check static agents by name
    const staticAgent = this.staticAgents.find(agent => agent.name === identifier);
    if (staticAgent) return staticAgent;

    // Check dynamic agents by name or id
    const dynamicAgent = this.dynamicAgents.find(agent =>
      agent.name === identifier || agent.id === identifier
    );
    if (dynamicAgent) return dynamicAgent;

    return null;
  }

  // Update prompt for an agent
  async updatePrompt(name: string, newPrompt: string): Promise<boolean> {
    const agent = this.getAgent(name);
    if (!agent) return false;

    try {
      await this.writePrompt(name, newPrompt);

      // Update prompt path if it was empty
      if (!agent.promptPath) {
        agent.promptPath = `${name}.txt`;
      }

      // Publish event
      this.eventBus.publish({
        type: 'agent_update',
        data: { name, action: 'prompt_updated' },
        source: 'agent_registry'
      });

      console.log(`📝 Updated prompt for agent: ${name}`);
      return true;
    } catch (error) {
      console.error(`Failed to update prompt for ${name}:`, error);
      return false;
    }
  }

  // Spawn a new dynamic agent
  spawnAgent(type: string, options?: { prompt?: string; name?: string }): DynamicAgent | null {
    const template = Array.from(this.templates.values()).find(t => t.type === type);
    if (!template) return null;

    const agentName = options?.name || `${template.name}_${Date.now()}`;
    const agentId = `dynamic_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const dynamicAgent: DynamicAgent = {
      id: agentId,
      name: agentName,
      type: template.type,
      description: template.description,
      promptPath: options?.prompt ? `${agentName}.txt` : template.promptFile,
      status: 'online',
      spawnedAt: Date.now()
    };

    // Write custom prompt if provided
    if (options?.prompt) {
      this.writePrompt(agentName, options.prompt);
    }

    this.dynamicAgents.push(dynamicAgent);

    // Publish spawn event
    this.eventBus.publish({
      type: 'agent_spawn',
      data: { agent: dynamicAgent },
      source: 'agent_registry'
    });

    console.log(`🆕 Spawned dynamic agent: ${agentName} (${agentId})`);
    return dynamicAgent;
  }

  // Read prompt from file
  async readPrompt(name: string): Promise<string | null> {
    try {
      const filePath = path.join(this.promptsDir, `${name}.txt`);
      const content = await fs.readFile(filePath, 'utf-8');
      return content;
    } catch (error) {
      console.warn(`Failed to read prompt for ${name}:`, error);
      return null;
    }
  }

  // Write prompt to file
  async writePrompt(name: string, text: string): Promise<void> {
    try {
      // Ensure prompts directory exists
      await fs.mkdir(this.promptsDir, { recursive: true });

      const filePath = path.join(this.promptsDir, `${name}.txt`);
      await fs.writeFile(filePath, text, 'utf-8');
      console.log(`💾 Wrote prompt file: ${filePath}`);
    } catch (error) {
      console.error(`Failed to write prompt for ${name}:`, error);
      throw error;
    }
  }

  getTemplate(templateId: string): AgentTemplate | undefined {
    return this.templates.get(templateId);
  }

  getAllTemplates(): AgentTemplate[] {
    return Array.from(this.templates.values());
  }

  getTemplatesByType(type: EJaJBezjajAgent['type']): AgentTemplate[] {
    return this.getAllTemplates().filter(template => template.type === type);
  }

  async loadPrompt(templateId: string): Promise<string> {
    const template = this.getTemplate(templateId);
    if (!template) {
      throw new Error(`Template ${templateId} not found`);
    }

    try {
      // In a real implementation, this would load from the prompts directory
      const fs = require('fs').promises;
      const path = require('path');
      const promptPath = path.join(__dirname, '../../../prompts/system', template.promptFile);
      const prompt = await fs.readFile(promptPath, 'utf-8');
      return prompt;
    } catch (error) {
      console.warn(`Failed to load prompt for ${templateId}, using default`);
      return `You are a ${template.type} agent with capabilities: ${template.capabilities.join(', ')}`;
    }
  }

  createAgentFromTemplate(templateId: string): EJaJBezjajAgent | null {
    const template = this.getTemplate(templateId);
    if (!template) return null;

    return {
      id: `${template.type}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: `${template.name}-${Date.now()}`,
      type: template.type,
      status: 'idle',
      capabilities: [...template.capabilities],
      performance: {
        tasksCompleted: 0,
        averageDuration: 0,
        successRate: 1.0
      }
    };
  }
}
