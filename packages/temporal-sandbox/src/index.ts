/**
 * Temporal Sandbox - Time-Travel Mechanism for System State Snapshots
 * 
 * This module provides snapshot and rollback capabilities for the system,
 * allowing recovery from critical errors by reverting to previous states.
 */

import { v4 as uuidv4 } from 'uuid';

/**
 * Represents a point-in-time snapshot of system state
 */
export interface Snapshot<T = any> {
  id: string;
  timestamp: number;
  label?: string;
  description?: string;
  state: T;
  metadata: {
    taskId?: string;
    nodeId?: string;
    agentId?: string;
    actionType: 'pre_action' | 'periodic' | 'manual' | 'checkpoint';
  };
  checksum: string;
  size: number;
}

/**
 * Configuration for temporal sandbox
 */
export interface TemporalConfig {
  maxSnapshots: number;       // Maximum snapshots to retain
  snapshotInterval: number;   // Auto-snapshot interval in ms
  enableCompression: boolean; // Enable state compression
  retentionPeriod: number;    // How long to keep snapshots (ms)
}

/**
 * Default configuration
 */
const DEFAULT_CONFIG: TemporalConfig = {
  maxSnapshots: 100,
  snapshotInterval: 60000,    // 1 minute
  enableCompression: true,
  retentionPeriod: 3600000    // 1 hour
};

/**
 * Calculate simple checksum for state verification
 */
function calculateChecksum(data: any): string {
  const str = JSON.stringify(data);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash.toString(36);
}

/**
 * Deep clone an object (simple implementation)
 */
function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * TemporalSandbox Class - Manages time-travel snapshots
 */
export class TemporalSandbox<T = any> {
  private config: TemporalConfig;
  private snapshots: Map<string, Snapshot<T>> = new Map();
  private timeline: string[] = [];  // Ordered list of snapshot IDs
  private currentState?: T;
  private autoSnapshotTimer?: NodeJS.Timeout;

  constructor(config?: Partial<TemporalConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.startAutoSnapshot();
  }

  /**
   * Create a snapshot of the current state
   */
  createSnapshot(
    state: T,
    options: {
      label?: string;
      description?: string;
      taskId?: string;
      nodeId?: string;
      agentId?: string;
      actionType?: Snapshot['metadata']['actionType'];
    } = {}
  ): Snapshot<T> {
    const snapshot: Snapshot<T> = {
      id: uuidv4(),
      timestamp: Date.now(),
      label: options.label,
      description: options.description,
      state: deepClone(state),
      metadata: {
        taskId: options.taskId,
        nodeId: options.nodeId,
        agentId: options.agentId,
        actionType: options.actionType || 'pre_action'
      },
      checksum: '',
      size: 0
    };

    // Calculate checksum and size
    snapshot.checksum = calculateChecksum(snapshot.state);
    snapshot.size = JSON.stringify(snapshot.state).length;

    // Store snapshot
    this.snapshots.set(snapshot.id, snapshot);
    this.timeline.push(snapshot.id);

    // Update current state reference
    this.currentState = deepClone(state);

    // Enforce max snapshots limit
    this.enforceSnapshotLimit();

    console.log(`📸 Snapshot created: ${snapshot.id} (${snapshot.label || 'unnamed'})`);
    return snapshot;
  }

  /**
   * Restore system to a previous snapshot
   */
  restore(snapshotId: string): T | null {
    const snapshot = this.snapshots.get(snapshotId);
    
    if (!snapshot) {
      console.error(`❌ Snapshot not found: ${snapshotId}`);
      return null;
    }

    console.log(`⏪ Restoring to snapshot: ${snapshot.id} (${snapshot.label || 'unnamed'})`);
    
    const restoredState = deepClone(snapshot.state);
    this.currentState = restoredState;

    // Publish restore event
    this.publishEvent('restore', {
      snapshotId,
      timestamp: snapshot.timestamp,
      label: snapshot.label
    });

    return restoredState;
  }

  /**
   * Get the current state
   */
  getCurrentState(): T | undefined {
    return this.currentState;
  }

  /**
   * Get a specific snapshot by ID
   */
  getSnapshot(snapshotId: string): Snapshot<T> | null {
    return this.snapshots.get(snapshotId) || null;
  }

  /**
   * Get all snapshots ordered by timestamp
   */
  getAllSnapshots(): Snapshot<T>[] {
    return this.timeline
      .map(id => this.snapshots.get(id))
      .filter((s): s is Snapshot<T> => s !== undefined)
      .sort((a, b) => a.timestamp - b.timestamp);
  }

  /**
   * Get snapshots for a specific task
   */
  getTaskSnapshots(taskId: string): Snapshot<T>[] {
    return this.getAllSnapshots().filter(s => s.metadata.taskId === taskId);
  }

  /**
   * Get snapshots for a specific agent
   */
  getAgentSnapshots(agentId: string): Snapshot<T>[] {
    return this.getAllSnapshots().filter(s => s.metadata.agentId === agentId);
  }

  /**
   * Delete a specific snapshot
   */
  deleteSnapshot(snapshotId: string): boolean {
    const existed = this.snapshots.delete(snapshotId);
    if (existed) {
      this.timeline = this.timeline.filter(id => id !== snapshotId);
      console.log(`🗑️ Snapshot deleted: ${snapshotId}`);
    }
    return existed;
  }

  /**
   * Clear all snapshots
   */
  clearAllSnapshots(): void {
    this.snapshots.clear();
    this.timeline = [];
    this.currentState = undefined;
    console.log('🧹 All snapshots cleared');
  }

  /**
   * Travel to a specific point in time (by timestamp)
   */
  travelToTime(timestamp: number): T | null {
    // Find the closest snapshot before or at the target timestamp
    const relevantSnapshots = this.getAllSnapshots()
      .filter(s => s.timestamp <= timestamp);
    
    if (relevantSnapshots.length === 0) {
      console.error(`❌ No snapshot found before timestamp: ${timestamp}`);
      return null;
    }

    // Get the most recent snapshot before the target time
    const targetSnapshot = relevantSnapshots[relevantSnapshots.length - 1];
    return this.restore(targetSnapshot.id);
  }

  /**
   * Compare two snapshots
   */
  compareSnapshots(snapshotId1: string, snapshotId2: string): {
    added: string[];
    removed: string[];
    modified: string[];
    unchanged: string[];
  } | null {
    const snap1 = this.getSnapshot(snapshotId1);
    const snap2 = this.getSnapshot(snapshotId2);

    if (!snap1 || !snap2) return null;

    const state1 = snap1.state as any;
    const state2 = snap2.state as any;

    const keys1 = Object.keys(state1);
    const keys2 = Object.keys(state2);

    const allKeys = new Set([...keys1, ...keys2]);
    const result = {
      added: [] as string[],
      removed: [] as string[],
      modified: [] as string[],
      unchanged: [] as string[]
    };

    allKeys.forEach(key => {
      if (!(key in state1)) {
        result.added.push(key);
      } else if (!(key in state2)) {
        result.removed.push(key);
      } else if (JSON.stringify(state1[key]) !== JSON.stringify(state2[key])) {
        result.modified.push(key);
      } else {
        result.unchanged.push(key);
      }
    });

    return result;
  }

  /**
   * Get timeline of changes
   */
  getTimeline(): {
    id: string;
    timestamp: number;
    label?: string;
    actionType: string;
    taskId?: string;
  }[] {
    return this.getAllSnapshots().map(s => ({
      id: s.id,
      timestamp: s.timestamp,
      label: s.label,
      actionType: s.metadata.actionType,
      taskId: s.metadata.taskId
    }));
  }

  /**
   * Export snapshots for persistence
   */
  exportState(): object {
    return {
      config: this.config,
      snapshots: Array.from(this.snapshots.values()),
      timeline: this.timeline,
      currentState: this.currentState
    };
  }

  /**
   * Import snapshots from persistence
   */
  importState(state: any): void {
    if (state.config) {
      this.config = { ...DEFAULT_CONFIG, ...state.config };
    }
    if (state.snapshots) {
      state.snapshots.forEach((snap: Snapshot<T>) => {
        this.snapshots.set(snap.id, snap);
      });
    }
    if (state.timeline) {
      this.timeline = state.timeline;
    }
    if (state.currentState) {
      this.currentState = state.currentState;
    }
  }

  /**
   * Start automatic periodic snapshots
   */
  private startAutoSnapshot(): void {
    if (this.autoSnapshotTimer) {
      clearInterval(this.autoSnapshotTimer);
    }

    this.autoSnapshotTimer = setInterval(() => {
      if (this.currentState) {
        this.createSnapshot(this.currentState, {
          label: `Auto-snapshot ${new Date().toISOString()}`,
          actionType: 'periodic'
        });
      }
    }, this.config.snapshotInterval);
  }

  /**
   * Stop automatic snapshots
   */
  stopAutoSnapshot(): void {
    if (this.autoSnapshotTimer) {
      clearInterval(this.autoSnapshotTimer);
      this.autoSnapshotTimer = undefined;
    }
  }

  /**
   * Enforce maximum snapshot limit (FIFO)
   */
  private enforceSnapshotLimit(): void {
    while (this.snapshots.size > this.config.maxSnapshots) {
      const oldestId = this.timeline.shift();
      if (oldestId) {
        this.snapshots.delete(oldestId);
      }
    }
  }

  /**
   * Clean up old snapshots based on retention period
   */
  cleanupOldSnapshots(): number {
    const cutoff = Date.now() - this.config.retentionPeriod;
    let deletedCount = 0;

    const oldSnapshots = this.getAllSnapshots()
      .filter(s => s.timestamp < cutoff);

    oldSnapshots.forEach(s => {
      if (this.deleteSnapshot(s.id)) {
        deletedCount++;
      }
    });

    console.log(`🧹 Cleaned up ${deletedCount} old snapshots`);
    return deletedCount;
  }

  /**
   * Verify snapshot integrity
   */
  verifySnapshot(snapshotId: string): boolean {
    const snapshot = this.getSnapshot(snapshotId);
    if (!snapshot) return false;

    const calculatedChecksum = calculateChecksum(snapshot.state);
    return calculatedChecksum === snapshot.checksum;
  }

  /**
   * Verify all snapshots
   */
  verifyAllSnapshots(): { valid: number; corrupted: number } {
    let valid = 0;
    let corrupted = 0;

    this.getAllSnapshots().forEach(s => {
      if (this.verifySnapshot(s.id)) {
        valid++;
      } else {
        corrupted++;
        console.warn(`⚠️ Corrupted snapshot detected: ${s.id}`);
      }
    });

    return { valid, corrupted };
  }

  /**
   * Get storage statistics
   */
  getStorageStats(): {
    totalSnapshots: number;
    totalSize: number;
    averageSize: number;
    oldestSnapshot?: number;
    newestSnapshot?: number;
  } {
    const snapshots = this.getAllSnapshots();
    const totalSize = snapshots.reduce((sum, s) => sum + s.size, 0);

    return {
      totalSnapshots: snapshots.length,
      totalSize,
      averageSize: snapshots.length > 0 ? totalSize / snapshots.length : 0,
      oldestSnapshot: snapshots[0]?.timestamp,
      newestSnapshot: snapshots[snapshots.length - 1]?.timestamp
    };
  }

  /**
   * Publish internal events (can be extended with EventBus)
   */
  private publishEvent(eventType: string, data: any): void {
    // Placeholder for event publishing
    // In production, integrate with the main EventBus
    console.log(`📡 Temporal Event: ${eventType}`, data);
  }
}

export default TemporalSandbox;
