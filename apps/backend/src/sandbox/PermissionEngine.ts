export class PermissionEngine {
  private agentName: string;
  private level: number;

  constructor(agentName: string, level: number = 1) {
    this.agentName = agentName;
    this.level = level;
  }

  /**
   * Check if a path is allowed for this agent
   * Agents can only write within /tmp/agents/<name>/
   */
  isPathAllowed(path: string): boolean {
    const base = `/tmp/agents/${this.agentName}`;
    return path.startsWith(base);
  }

  /**
   * Check if agent can read a file
   */
  canReadFile(path: string): boolean {
    return this.isPathAllowed(path);
  }

  /**
   * Check if agent can write to a file
   */
  canWriteFile(path: string): boolean {
    return this.isPathAllowed(path);
  }

  /**
   * Check if agent can spawn other agents
   * Only Meta-Supervisor (level 3) can spawn agents
   */
  canSpawnAgent(): boolean {
    return this.level === 3;
  }

  /**
   * Check if agent can make network requests
   * Level 2+ may allow external requests if configured; default = block
   */
  canMakeNetworkRequest(url: string): boolean {
    // Level 1: No network access
    if (this.level < 2) return false;

    // Level 2+: Allow HTTP/HTTPS to whitelisted domains
    try {
      const urlObj = new URL(url);
      // Allow localhost and common development domains for level 2+
      const allowedHosts = [
        'localhost',
        '127.0.0.1',
        '0.0.0.0',
        'api.openai.com',
        'api.anthropic.com',
        'api.cohere.ai'
      ];

      return allowedHosts.some(host => urlObj.hostname.includes(host));
    } catch {
      return false;
    }
  }

  /**
   * Check if agent can use requested number of tokens
   */
  canUseTokens(requestedTokens: number, maxTokens: number = 600): boolean {
    return requestedTokens <= maxTokens;
  }

  /**
   * Check if agent can make another LLM call
   */
  canCallLLM(calls: number, maxCalls: number = 3): boolean {
    return calls < maxCalls;
  }

  /**
   * Get the agent's permission level
   */
  getLevel(): number {
    return this.level;
  }

  /**
   * Get the agent's name
   */
  getAgentName(): string {
    return this.agentName;
  }

  /**
   * Check if agent can execute system commands
   */
  canExecuteCommand(command: string): boolean {
    // Level 1: No system commands
    if (this.level < 2) return false;

    // Level 2: Limited safe commands
    const allowedCommands = ['ls', 'pwd', 'echo', 'cat', 'grep'];
    const cmd = command.split(' ')[0];

    return allowedCommands.includes(cmd);
  }

  /**
   * Check if agent can access environment variables
   */
  canAccessEnv(envVar: string): boolean {
    // Level 1: No environment access
    if (this.level < 2) return false;

    // Level 2+: Allow safe environment variables
    const allowedEnvVars = ['NODE_ENV', 'HOME', 'USER', 'PATH'];
    return allowedEnvVars.includes(envVar);
  }
}
