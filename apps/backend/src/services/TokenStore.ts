import { TokenUsageEvent } from './LLMWrapper';

export interface TokenAggregation {
  tokensInput: number;
  tokensOutput: number;
  totalTokens: number;
  totalCost: number;
  callCount: number;
  averageCostPerCall: number;
  lastActivity: number;
}

export interface TimelineBucket {
  timestamp: number; // minute-aligned timestamp
  tokensInput: number;
  tokensOutput: number;
  totalTokens: number;
  totalCost: number;
  callCount: number;
}

export class TokenStore {
  private history: TokenUsageEvent[] = [];
  private maxHistorySize = 2000;

  // Aggregations
  private aggregateByTask: Map<string, TokenAggregation> = new Map();
  private aggregateByAgent: Map<string, TokenAggregation> = new Map();
  private timelineBuckets: Map<number, TimelineBucket> = new Map();

  constructor() {
    console.log('📊 TokenStore initialized');
  }

  /**
   * Add a new token usage entry and update all aggregations
   */
  addEntry(entry: TokenUsageEvent): void {
    // Add to history, maintaining max size
    this.history.push(entry);
    if (this.history.length > this.maxHistorySize) {
      this.history.shift(); // Remove oldest entry
    }

    // Update task aggregation
    if (entry.taskId) {
      this.updateTaskAggregation(entry.taskId, entry);
    }

    // Update agent aggregation
    if (entry.agentName) {
      this.updateAgentAggregation(entry.agentName, entry);
    }

    // Update timeline aggregation
    this.updateTimelineAggregation(entry);

    console.log(`📈 Token entry added: ${entry.tokensInput + entry.tokensOutput} tokens, $${entry.costUSD.toFixed(4)}`);
  }

  /**
   * Get recent token usage entries (last 100 by default)
   */
  getRecent(limit: number = 100): TokenUsageEvent[] {
    return this.history.slice(-limit).reverse(); // Most recent first
  }

  /**
   * Get aggregation data for a specific task
   */
  getByTask(taskId: string): TokenAggregation | null {
    return this.aggregateByTask.get(taskId) || null;
  }

  /**
   * Get aggregation data for a specific agent
   */
  getByAgent(agentName: string): TokenAggregation | null {
    return this.aggregateByAgent.get(agentName) || null;
  }

  /**
   * Get all task aggregations
   */
  getAllTasks(): Record<string, TokenAggregation> {
    const result: Record<string, TokenAggregation> = {};
    for (const [taskId, agg] of this.aggregateByTask) {
      result[taskId] = agg;
    }
    return result;
  }

  /**
   * Get all agent aggregations
   */
  getAllAgents(): Record<string, TokenAggregation> {
    const result: Record<string, TokenAggregation> = {};
    for (const [agentName, agg] of this.aggregateByAgent) {
      result[agentName] = agg;
    }
    return result;
  }

  /**
   * Get timeline data for the last N hours (default 24)
   */
  getTimeline(hours: number = 24): TimelineBucket[] {
    const now = Date.now();
    const cutoff = now - (hours * 60 * 60 * 1000); // Convert hours to milliseconds

    // Filter buckets within time range and sort by timestamp
    const buckets = Array.from(this.timelineBuckets.values())
      .filter(bucket => bucket.timestamp >= cutoff)
      .sort((a, b) => a.timestamp - b.timestamp);

    // Fill in gaps with empty buckets for consistent timeline
    return this.fillTimelineGaps(buckets, hours);
  }

  /**
   * Get total system statistics
   */
  getSystemStats(): {
    totalTokens: number;
    totalCost: number;
    totalCalls: number;
    activeTasks: number;
    activeAgents: number;
  } {
    let totalTokens = 0;
    let totalCost = 0;
    let totalCalls = 0;

    // Sum all task aggregations
    for (const agg of this.aggregateByTask.values()) {
      totalTokens += agg.totalTokens;
      totalCost += agg.totalCost;
      totalCalls += agg.callCount;
    }

    return {
      totalTokens,
      totalCost,
      totalCalls,
      activeTasks: this.aggregateByTask.size,
      activeAgents: this.aggregateByAgent.size
    };
  }

  /**
   * Get cost statistics for the last hour
   */
  getLastHourStats(): { tokens: number; cost: number; calls: number } {
    const now = Date.now();
    const oneHourAgo = now - (60 * 60 * 1000);

    const recentEntries = this.history.filter(entry => entry.timestamp >= oneHourAgo);

    return recentEntries.reduce(
      (acc, entry) => ({
        tokens: acc.tokens + entry.tokensInput + entry.tokensOutput,
        cost: acc.cost + entry.costUSD,
        calls: acc.calls + 1
      }),
      { tokens: 0, cost: 0, calls: 0 }
    );
  }

  /**
   * Get cost statistics for today
   */
  getTodayStats(): { tokens: number; cost: number; calls: number } {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    const todayEntries = this.history.filter(entry => entry.timestamp >= startOfDay);

    return todayEntries.reduce(
      (acc, entry) => ({
        tokens: acc.tokens + entry.tokensInput + entry.tokensOutput,
        cost: acc.cost + entry.costUSD,
        calls: acc.calls + 1
      }),
      { tokens: 0, cost: 0, calls: 0 }
    );
  }

  /**
   * Update task aggregation
   */
  private updateTaskAggregation(taskId: string, entry: TokenUsageEvent): void {
    const existing = this.aggregateByTask.get(taskId);
    const current: TokenAggregation = existing || {
      tokensInput: 0,
      tokensOutput: 0,
      totalTokens: 0,
      totalCost: 0,
      callCount: 0,
      averageCostPerCall: 0,
      lastActivity: 0
    };

    current.tokensInput += entry.tokensInput;
    current.tokensOutput += entry.tokensOutput;
    current.totalTokens += entry.tokensInput + entry.tokensOutput;
    current.totalCost += entry.costUSD;
    current.callCount += 1;
    current.averageCostPerCall = current.totalCost / current.callCount;
    current.lastActivity = entry.timestamp;

    this.aggregateByTask.set(taskId, current);
  }

  /**
   * Update agent aggregation
   */
  private updateAgentAggregation(agentName: string, entry: TokenUsageEvent): void {
    const existing = this.aggregateByAgent.get(agentName);
    const current: TokenAggregation = existing || {
      tokensInput: 0,
      tokensOutput: 0,
      totalTokens: 0,
      totalCost: 0,
      callCount: 0,
      averageCostPerCall: 0,
      lastActivity: 0
    };

    current.tokensInput += entry.tokensInput;
    current.tokensOutput += entry.tokensOutput;
    current.totalTokens += entry.tokensInput + entry.tokensOutput;
    current.totalCost += entry.costUSD;
    current.callCount += 1;
    current.averageCostPerCall = current.totalCost / current.callCount;
    current.lastActivity = entry.timestamp;

    this.aggregateByAgent.set(agentName, current);
  }

  /**
   * Update timeline aggregation (minute buckets)
   */
  private updateTimelineAggregation(entry: TokenUsageEvent): void {
    // Align to minute buckets (floor to nearest minute)
    const minuteTimestamp = Math.floor(entry.timestamp / (60 * 1000)) * (60 * 1000);

    const existing = this.timelineBuckets.get(minuteTimestamp);
    const current: TimelineBucket = existing || {
      timestamp: minuteTimestamp,
      tokensInput: 0,
      tokensOutput: 0,
      totalTokens: 0,
      totalCost: 0,
      callCount: 0
    };

    current.tokensInput += entry.tokensInput;
    current.tokensOutput += entry.tokensOutput;
    current.totalTokens += entry.tokensInput + entry.tokensOutput;
    current.totalCost += entry.costUSD;
    current.callCount += 1;

    this.timelineBuckets.set(minuteTimestamp, current);

    // Clean up old buckets (keep only last 7 days)
    const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    for (const [timestamp] of this.timelineBuckets) {
      if (timestamp < sevenDaysAgo) {
        this.timelineBuckets.delete(timestamp);
      }
    }
  }

  /**
   * Fill gaps in timeline with empty buckets for consistent data
   */
  private fillTimelineGaps(buckets: TimelineBucket[], hours: number): TimelineBucket[] {
    if (buckets.length === 0) return [];

    const result: TimelineBucket[] = [];
    const minuteMs = 60 * 1000;
    const bucketCount = hours * 60; // hours * 60 minutes

    // Start from the earliest bucket or last N hours
    const now = Date.now();
    const startTime = Math.max(
      buckets[0]?.timestamp || (now - (hours * 60 * 60 * 1000)),
      now - (hours * 60 * 60 * 1000)
    );

    // Create buckets for each minute
    for (let i = 0; i < bucketCount; i++) {
      const timestamp = startTime + (i * minuteMs);
      const existingBucket = this.timelineBuckets.get(timestamp);

      if (existingBucket) {
        result.push(existingBucket);
      } else {
        // Add empty bucket
        result.push({
          timestamp,
          tokensInput: 0,
          tokensOutput: 0,
          totalTokens: 0,
          totalCost: 0,
          callCount: 0
        });
      }
    }

    return result;
  }

  /**
   * Clear all data (useful for testing)
   */
  clear(): void {
    this.history = [];
    this.aggregateByTask.clear();
    this.aggregateByAgent.clear();
    this.timelineBuckets.clear();
    console.log('🧹 TokenStore cleared');
  }
}
