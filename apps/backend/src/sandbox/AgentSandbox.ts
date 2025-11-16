import fs from "fs/promises";
import path from "path";
import { PermissionEngine } from "./PermissionEngine.js";
import { EventBus } from "../services/EventBus.js";
import { LLMWrapper } from "../services/LLMWrapper.js";

export interface LLMSandboxOptions {
  taskId?: string;
  nodeId?: string;
  model?: string;
}

export class AgentSandbox {
  private agentName: string;
  private engine: PermissionEngine;
  private llmCalls: number;
  private eventBus: EventBus;

  constructor(agentName: string, level: number = 1, eventBus: EventBus) {
    this.agentName = agentName;
    this.engine = new PermissionEngine(agentName, level);
    this.llmCalls = 0;
    this.eventBus = eventBus;

    // Ensure agent directory exists
    this.ensureAgentDirectory();
  }

  /**
   * Make a sandboxed LLM call
   */
  async llm(prompt: string, options: LLMSandboxOptions = {}): Promise<string> {
    // Check LLM call limits
    if (!this.engine.canCallLLM(this.llmCalls)) {
      this.eventBus.publish({
        type: "sandbox_violation",
        data: {
          agent: this.agentName,
          action: "llm",
          reason: "llm_call_limit",
          calls: this.llmCalls
        },
        source: 'sandbox'
      });
      throw new Error("Sandbox: LLM call limit exceeded");
    }

    // Estimate tokens and check limits
    const estTokens = Math.ceil(prompt.length / 4);
    if (!this.engine.canUseTokens(estTokens)) {
      this.eventBus.publish({
        type: "sandbox_token_violation",
        data: {
          agent: this.agentName,
          tokens: estTokens,
          reason: "token_limit_exceeded"
        },
        source: 'sandbox'
      });
      throw new Error("Sandbox: token limit exceeded");
    }

    this.llmCalls++;

    try {
      // Create a temporary LLMWrapper instance for this call
      const llmWrapper = new LLMWrapper(this.eventBus);
      const result = await llmWrapper.call(prompt, {
        agentName: this.agentName,
        taskId: options.taskId,
        nodeId: options.nodeId,
        model: options.model
      });

      return result;
    } catch (error) {
      // Log the error but don't rethrow sandbox violations
      this.eventBus.publish({
        type: "agent_log",
        data: {
          agent: this.agentName,
          level: "error",
          message: `LLM call failed: ${error.message}`,
          taskId: options.taskId,
          nodeId: options.nodeId
        },
        source: 'sandbox'
      });
      throw error;
    }
  }

  /**
   * Sandboxed file read
   */
  async readFile(filePath: string): Promise<string> {
    if (!this.engine.canReadFile(filePath)) {
      this.eventBus.publish({
        type: "sandbox_violation",
        data: {
          agent: this.agentName,
          action: "readFile",
          reason: "fs_read_forbidden",
          path: filePath
        },
        source: 'sandbox'
      });
      throw new Error("Sandbox: readFile forbidden");
    }

    try {
      const content = await fs.readFile(filePath, "utf8");

      this.eventBus.publish({
        type: "agent_log",
        data: {
          agent: this.agentName,
          level: "info",
          message: `Read file: ${filePath}`,
          path: filePath
        },
        source: 'sandbox'
      });

      return content;
    } catch (error) {
      this.eventBus.publish({
        type: "agent_log",
        data: {
          agent: this.agentName,
          level: "error",
          message: `Failed to read file: ${error.message}`,
          path: filePath
        },
        source: 'sandbox'
      });
      throw error;
    }
  }

  /**
   * Sandboxed file write
   */
  async writeFile(filePath: string, data: string): Promise<void> {
    if (!this.engine.canWriteFile(filePath)) {
      this.eventBus.publish({
        type: "sandbox_violation",
        data: {
          agent: this.agentName,
          action: "writeFile",
          reason: "fs_write_forbidden",
          path: filePath
        },
        source: 'sandbox'
      });
      throw new Error("Sandbox: writeFile forbidden");
    }

    try {
      await fs.writeFile(filePath, data);

      this.eventBus.publish({
        type: "agent_log",
        data: {
          agent: this.agentName,
          level: "info",
          message: `Wrote file: ${filePath}`,
          path: filePath
        },
        source: 'sandbox'
      });
    } catch (error) {
      this.eventBus.publish({
        type: "agent_log",
        data: {
          agent: this.agentName,
          level: "error",
          message: `Failed to write file: ${error.message}`,
          path: filePath
        },
        source: 'sandbox'
      });
      throw error;
    }
  }

  /**
   * Sandboxed network request
   */
  async fetch(url: string, options: RequestInit = {}): Promise<Response> {
    if (!this.engine.canMakeNetworkRequest(url)) {
      this.eventBus.publish({
        type: "sandbox_violation",
        data: {
          agent: this.agentName,
          action: "fetch",
          reason: "network_forbidden",
          url
        },
        source: 'sandbox'
      });
      throw new Error("Sandbox: network request forbidden");
    }

    try {
      const response = await fetch(url, options);

      this.eventBus.publish({
        type: "agent_log",
        data: {
          agent: this.agentName,
          level: "info",
          message: `Network request: ${options.method || 'GET'} ${url}`,
          url,
          status: response.status
        },
        source: 'sandbox'
      });

      return response;
    } catch (error) {
      this.eventBus.publish({
        type: "agent_log",
        data: {
          agent: this.agentName,
          level: "error",
          message: `Network request failed: ${error.message}`,
          url
        },
        source: 'sandbox'
      });
      throw error;
    }
  }

  /**
   * Execute a system command (limited)
   */
  async executeCommand(command: string): Promise<string> {
    if (!this.engine.canExecuteCommand(command)) {
      this.eventBus.publish({
        type: "sandbox_violation",
        data: {
          agent: this.agentName,
          action: "executeCommand",
          reason: "command_forbidden",
          command
        },
        source: 'sandbox'
      });
      throw new Error("Sandbox: command execution forbidden");
    }

    // For now, we'll simulate command execution
    // In a real implementation, this would use child_process with proper sandboxing
    this.eventBus.publish({
      type: "agent_log",
      data: {
        agent: this.agentName,
        level: "info",
        message: `Executed command: ${command}`,
        command
      },
      source: 'sandbox'
    });

    // Mock command output
    return `Command executed: ${command}`;
  }

  /**
   * Get environment variable (limited)
   */
  getEnv(envVar: string): string | undefined {
    if (!this.engine.canAccessEnv(envVar)) {
      this.eventBus.publish({
        type: "sandbox_violation",
        data: {
          agent: this.agentName,
          action: "getEnv",
          reason: "env_access_forbidden",
          envVar
        },
        source: 'sandbox'
      });
      throw new Error("Sandbox: environment variable access forbidden");
    }

    const value = process.env[envVar];

    this.eventBus.publish({
      type: "agent_log",
      data: {
        agent: this.agentName,
        level: "info",
        message: `Accessed environment variable: ${envVar}`,
        envVar
      },
      source: 'sandbox'
    });

    return value;
  }

  /**
   * Log agent activity
   */
  log(data: any): void {
    this.eventBus.publish({
      type: "agent_log",
      data: {
        agent: this.agentName,
        level: "info",
        message: typeof data === 'string' ? data : JSON.stringify(data),
        data
      },
      source: 'sandbox'
    });
  }

  /**
   * Get agent information
   */
  getAgentInfo(): { name: string; level: number; calls: number } {
    return {
      name: this.agentName,
      level: this.engine.getLevel(),
      calls: this.llmCalls
    };
  }

  /**
   * Ensure agent isolation directory exists
   */
  private async ensureAgentDirectory(): Promise<void> {
    const agentDir = `/tmp/agents/${this.agentName}`;

    try {
      await fs.mkdir(agentDir, { recursive: true });

      this.eventBus.publish({
        type: "agent_log",
        data: {
          agent: this.agentName,
          level: "info",
          message: `Created agent directory: ${agentDir}`,
          path: agentDir
        },
        source: 'sandbox'
      });
    } catch (error) {
      this.eventBus.publish({
        type: "agent_log",
        data: {
          agent: this.agentName,
          level: "error",
          message: `Failed to create agent directory: ${error.message}`,
          path: agentDir
        },
        source: 'sandbox'
      });
      throw error;
    }
  }

  /**
   * Get agent's working directory
   */
  getWorkingDirectory(): string {
    return `/tmp/agents/${this.agentName}`;
  }
}
