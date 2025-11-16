export interface EJaJBezjajEvent {
  type: string;
  data?: any;
  timestamp: Date;
  source?: string;
}

export class EventBus {
  private listeners: Set<(event: EJaJBezjajEvent) => void> = new Set();
  private sseConnections: Set<(event: EJaJBezjajEvent) => void> = new Set();
  private taskStore: any = null;
  private tokenStore: any = null;

  constructor(taskStore?: any, tokenStore?: any) {
    this.taskStore = taskStore;
    this.tokenStore = tokenStore;
    console.log('📡 EventBus initialized');
  }

  // Subscribe to all events
  subscribe(callback: (event: EJaJBezjajEvent) => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  // Subscribe SSE connections
  subscribeSSE(callback: (event: EJaJBezjajEvent) => void): () => void {
    this.sseConnections.add(callback);
    return () => this.sseConnections.delete(callback);
  }

  // Publish event to all listeners
  publish(event: Omit<EJaJBezjajEvent, 'timestamp'>): void {
    const fullEvent: EJaJBezjajEvent = {
      ...event,
      timestamp: new Date()
    };

    // Store task-related events in TaskStore
    if (this.taskStore && event.data && typeof event.data === 'object' && 'taskId' in event.data) {
      this.taskStore.addEvent(event.data.taskId, {
        type: event.type,
        timestamp: fullEvent.timestamp.getTime(),
        data: event.data
      });
    }

    // Handle token usage events
    if (event.type === 'token_usage' && this.tokenStore && event.data) {
      this.tokenStore.addEntry(event.data);
    }

    // Notify regular listeners
    this.listeners.forEach(callback => {
      try {
        callback(fullEvent);
      } catch (error) {
        console.error('Error in event listener:', error);
      }
    });

    // Notify SSE connections (including token events)
    this.sseConnections.forEach(callback => {
      try {
        callback(fullEvent);
      } catch (error) {
        console.error('Error in SSE listener:', error);
      }
    });

    console.log(`📢 Event published: ${fullEvent.type}`);
  }

  // Remove a specific listener
  remove(callback: (event: EJaJBezjajEvent) => void): void {
    this.listeners.delete(callback);
    this.sseConnections.delete(callback);
  }

  // Get listener count (for debugging)
  getListenerCount(): number {
    return this.listeners.size;
  }

  // Get SSE connection count
  getSSECount(): number {
    return this.sseConnections.size;
  }
}
