/**
 * Semantic DSL - Compressed Language for Inter-Agent Communication
 * 
 * This module implements a tokenized language for efficient communication
 * between AI agents, reducing token costs and latency.
 */

/**
 * Action types in the Semantic DSL
 */
export enum ActionType {
  READ = 'READ',
  WRITE = 'WRITE',
  EXECUTE = 'EXEC',
  QUERY = 'QUERY',
  TRANSFORM = 'TRANS',
  VALIDATE = 'VALID',
  NOTIFY = 'NOTIFY',
  REQUEST = 'REQ',
  RESPONSE = 'RESP',
  ERROR = 'ERR',
  COMPLETE = 'DONE'
}

/**
 * Entity types that can be referenced
 */
export enum EntityType {
  FILE = 'FILE',
  DIRECTORY = 'DIR',
  FUNCTION = 'FUNC',
  CLASS = 'CLASS',
  VARIABLE = 'VAR',
  API = 'API',
  DATABASE = 'DB',
  CONFIG = 'CONFIG',
  TASK = 'TASK',
  AGENT = 'AGENT'
}

/**
 * Priority levels for messages
 */
export enum Priority {
  LOW = 0,
  NORMAL = 1,
  HIGH = 2,
  CRITICAL = 3
}

/**
 * Semantic message structure
 */
export interface SemanticMessage {
  id: string;
  timestamp: number;
  sender: string;
  receiver?: string;
  action: ActionType;
  entity?: {
    type: EntityType;
    identifier: string;
    path?: string;
  };
  payload?: Record<string, any>;
  priority: Priority;
  context?: {
    taskId?: string;
    nodeId?: string;
    conversationId?: string;
  };
}

/**
 * Tokenized representation of a message
 */
export interface TokenizedMessage {
  tokens: string[];
  originalLength: number;
  compressedLength: number;
  compressionRatio: number;
}

/**
 * Parser result after decoding tokens
 */
export interface ParseResult {
  message: SemanticMessage | null;
  error?: string;
  warnings: string[];
}

/**
 * Action code mappings for compression
 */
const ACTION_CODES: Record<ActionType, string> = {
  [ActionType.READ]: 'R',
  [ActionType.WRITE]: 'W',
  [ActionType.EXECUTE]: 'X',
  [ActionType.QUERY]: 'Q',
  [ActionType.TRANSFORM]: 'T',
  [ActionType.VALIDATE]: 'V',
  [ActionType.NOTIFY]: 'N',
  [ActionType.REQUEST]: 'RE',
  [ActionType.RESPONSE]: 'RS',
  [ActionType.ERROR]: 'E',
  [ActionType.COMPLETE]: 'D'
};

/**
 * Entity code mappings for compression
 */
const ENTITY_CODES: Record<EntityType, string> = {
  [EntityType.FILE]: 'F',
  [EntityType.DIRECTORY]: 'D',
  [EntityType.FUNCTION]: 'FN',
  [EntityType.CLASS]: 'C',
  [EntityType.VARIABLE]: 'V',
  [EntityType.API]: 'A',
  [EntityType.DATABASE]: 'DB',
  [EntityType.CONFIG]: 'CF',
  [EntityType.TASK]: 'TS',
  [EntityType.AGENT]: 'AG'
};

/**
 * Reverse mappings for decoding
 */
const CODE_TO_ACTION: Record<string, ActionType> = Object.entries(ACTION_CODES).reduce(
  (acc, [key, value]) => ({ ...acc, [value]: key as ActionType }),
  {}
);

const CODE_TO_ENTITY: Record<string, EntityType> = Object.entries(ENTITY_CODES).reduce(
  (acc, [key, value]) => ({ ...acc, [value]: key as EntityType }),
  {}
);

/**
 * Generate unique message ID
 */
function generateId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * SemanticDSL Class - Handles encoding and decoding of agent messages
 */
export class SemanticDSL {
  private messageIdCounter: number = 0;
  private conversationContexts: Map<string, SemanticMessage[]> = new Map();

  /**
   * Create a new semantic message
   */
  createMessage(
    sender: string,
    action: ActionType,
    options: {
      receiver?: string;
      entityType?: EntityType;
      entityIdentifier?: string;
      entityPath?: string;
      payload?: Record<string, any>;
      priority?: Priority;
      taskId?: string;
      nodeId?: string;
    }
  ): SemanticMessage {
    const message: SemanticMessage = {
      id: generateId(),
      timestamp: Date.now(),
      sender,
      receiver: options.receiver,
      action,
      entity: options.entityType ? {
        type: options.entityType,
        identifier: options.entityIdentifier || '',
        path: options.entityPath
      } : undefined,
      payload: options.payload,
      priority: options.priority ?? Priority.NORMAL,
      context: {
        taskId: options.taskId,
        nodeId: options.nodeId,
        conversationId: options.taskId
      }
    };

    // Store in conversation context
    if (message.context.conversationId) {
      if (!this.conversationContexts.has(message.context.conversationId)) {
        this.conversationContexts.set(message.context.conversationId, []);
      }
      this.conversationContexts.get(message.context.conversationId)!.push(message);
    }

    return message;
  }

  /**
   * Encode a semantic message to tokenized format
   */
  encode(message: SemanticMessage): TokenizedMessage {
    const originalText = JSON.stringify(message);
    const tokens: string[] = [];

    // Format: [ACTION][ENTITY_TYPE:IDENTIFIER][PRIORITY][PAYLOAD]
    // Example: [W][F:main.ts][1]{content: "..."}
    
    // Action code
    tokens.push(`[${ACTION_CODES[message.action]}]`);

    // Entity (if present)
    if (message.entity) {
      const entityCode = ENTITY_CODES[message.entity.type];
      tokens.push(`[${entityCode}:${message.entity.identifier}]`);
      if (message.entity.path) {
        tokens.push(`[@${message.entity.path}]`);
      }
    }

    // Priority
    tokens.push(`[${message.priority}]`);

    // Sender/Receiver
    tokens.push(`(>${message.sender})`);
    if (message.receiver) {
      tokens.push(`(<${message.receiver})`);
    }

    // Payload (compressed if possible)
    if (message.payload && Object.keys(message.payload).length > 0) {
      const payloadStr = JSON.stringify(message.payload);
      tokens.push(`{${payloadStr}}`);
    }

    // Context metadata
    if (message.context?.taskId) {
      tokens.push(`[#${message.context.taskId}]`);
    }

    const tokenizedString = tokens.join('');
    
    return {
      tokens: tokens,
      originalLength: originalText.length,
      compressedLength: tokenizedString.length,
      compressionRatio: originalText.length / tokenizedString.length
    };
  }

  /**
   * Decode tokenized message back to semantic message
   */
  decode(tokenizedString: string): ParseResult {
    const warnings: string[] = [];
    let message: Partial<SemanticMessage> = {
      id: generateId(),
      timestamp: Date.now()
    };

    try {
      // Parse action
      const actionMatch = tokenizedString.match(/^\[([A-Z]+)\]/);
      if (actionMatch) {
        const actionCode = actionMatch[1];
        if (CODE_TO_ACTION[actionCode]) {
          message.action = CODE_TO_ACTION[actionCode];
        } else {
          warnings.push(`Unknown action code: ${actionCode}`);
        }
      } else {
        return { message: null, error: 'Missing action code', warnings };
      }

      // Parse entity
      const entityMatch = tokenizedString.match(/\[([A-Z]+):([^\]]+)\]/);
      if (entityMatch) {
        const entityCode = entityMatch[1];
        const identifier = entityMatch[2];
        if (CODE_TO_ENTITY[entityCode]) {
          message.entity = {
            type: CODE_TO_ENTITY[entityCode],
            identifier
          };
        }
      }

      // Parse path
      const pathMatch = tokenizedString.match(/\[@([^\]]+)\]/);
      if (pathMatch && message.entity) {
        message.entity.path = pathMatch[1];
      }

      // Parse priority
      const priorityMatch = tokenizedString.match(/\[(\d+)\]/);
      if (priorityMatch) {
        message.priority = parseInt(priorityMatch[1], 10) as Priority;
      }

      // Parse sender/receiver
      const senderMatch = tokenizedString.match(/\(>([^)]+)\)/);
      if (senderMatch) {
        message.sender = senderMatch[1];
      }

      const receiverMatch = tokenizedString.match(/\(<([^)]+)\)/);
      if (receiverMatch) {
        message.receiver = receiverMatch[1];
      }

      // Parse payload
      const payloadMatch = tokenizedString.match(/\{(.+)\}/);
      if (payloadMatch) {
        try {
          message.payload = JSON.parse(payloadMatch[1]);
        } catch (e) {
          warnings.push('Failed to parse payload JSON');
        }
      }

      // Parse context (task ID)
      const contextMatch = tokenizedString.match(/\[#([^\]]+)\]/);
      if (contextMatch) {
        message.context = { taskId: contextMatch[1] };
      }

      // Validate required fields
      if (!message.action || !message.sender) {
        return { 
          message: null, 
          error: 'Missing required fields (action or sender)', 
          warnings 
        };
      }

      return {
        message: message as SemanticMessage,
        warnings
      };

    } catch (error) {
      return {
        message: null,
        error: `Parse error: ${(error as Error).message}`,
        warnings
      };
    }
  }

  /**
   * Batch encode multiple messages
   */
  batchEncode(messages: SemanticMessage[]): TokenizedMessage[] {
    return messages.map(msg => this.encode(msg));
  }

  /**
   * Batch decode multiple tokenized strings
   */
  batchDecode(tokenizedStrings: string[]): ParseResult[] {
    return tokenizedStrings.map(str => this.decode(str));
  }

  /**
   * Calculate total token savings
   */
  calculateSavings(messages: SemanticMessage[]): {
    originalTokens: number;
    compressedTokens: number;
    savedTokens: number;
    savingsPercentage: number;
  } {
    const encoded = this.batchEncode(messages);
    
    const originalTokens = encoded.reduce((sum, e) => sum + e.originalLength, 0);
    const compressedTokens = encoded.reduce((sum, e) => sum + e.compressedLength, 0);
    const savedTokens = originalTokens - compressedTokens;

    return {
      originalTokens,
      compressedTokens,
      savedTokens,
      savingsPercentage: originalTokens > 0 ? (savedTokens / originalTokens) * 100 : 0
    };
  }

  /**
   * Get conversation history
   */
  getConversation(conversationId: string): SemanticMessage[] {
    return this.conversationContexts.get(conversationId) || [];
  }

  /**
   * Clear conversation history
   */
  clearConversation(conversationId: string): void {
    this.conversationContexts.delete(conversationId);
  }

  /**
   * Create a quick action message (shorthand)
   */
  quickAction(
    sender: string,
    shorthand: string,
    options?: {
      receiver?: string;
      taskId?: string;
      payload?: Record<string, any>;
    }
  ): SemanticMessage {
    // Parse shorthand format: ACTION:ENTITY_TYPE:IDENTIFIER
    // Examples: "W:F:main.ts", "R:DB:users", "X:FN:processData"
    const parts = shorthand.split(':');
    
    const actionMap: Record<string, ActionType> = {
      'R': ActionType.READ,
      'W': ActionType.WRITE,
      'X': ActionType.EXECUTE,
      'Q': ActionType.QUERY,
      'T': ActionType.TRANSFORM,
      'V': ActionType.VALIDATE,
      'N': ActionType.NOTIFY
    };

    const entityMap: Record<string, EntityType> = {
      'F': EntityType.FILE,
      'D': EntityType.DIRECTORY,
      'FN': EntityType.FUNCTION,
      'C': EntityType.CLASS,
      'V': EntityType.VARIABLE,
      'A': EntityType.API,
      'DB': EntityType.DATABASE,
      'CF': EntityType.CONFIG,
      'TS': EntityType.TASK,
      'AG': EntityType.AGENT
    };

    const action = actionMap[parts[0]] || ActionType.NOTIFY;
    const entityType = parts[1] ? entityMap[parts[1]] : undefined;
    const entityIdentifier = parts[2] || '';

    return this.createMessage(sender, action, {
      ...options,
      entityType,
      entityIdentifier
    });
  }

  /**
   * Convert natural language intent to semantic message
   */
  parseIntent(
    intent: string,
    sender: string,
    context?: { taskId?: string; nodeId?: string }
  ): SemanticMessage | null {
    const intentLower = intent.toLowerCase();

    // Detect action type from intent
    let action: ActionType = ActionType.NOTIFY;
    if (intentLower.includes('read') || intentLower.includes('get')) {
      action = ActionType.READ;
    } else if (intentLower.includes('write') || intentLower.includes('create') || intentLower.includes('save')) {
      action = ActionType.WRITE;
    } else if (intentLower.includes('execute') || intentLower.includes('run')) {
      action = ActionType.EXECUTE;
    } else if (intentLower.includes('query') || intentLower.includes('search')) {
      action = ActionType.QUERY;
    } else if (intentLower.includes('validate') || intentLower.includes('check')) {
      action = ActionType.VALIDATE;
    }

    // Try to extract file/entity reference
    const fileMatch = intent.match(/['"`]([^'"`]+\.[^'"`]+)['"`]/);
    const entityType = fileMatch ? EntityType.FILE : undefined;
    const entityIdentifier = fileMatch ? fileMatch[1] : undefined;

    return this.createMessage(sender, action, {
      entityType,
      entityIdentifier,
      payload: { intent },
      ...context
    });
  }

  /**
   * Export DSL statistics
   */
  getStatistics(): {
    totalMessages: number;
    conversations: number;
    averageCompressionRatio: number;
  } {
    let totalMessages = 0;
    let totalCompressionRatio = 0;

    this.conversationContexts.forEach(messages => {
      totalMessages += messages.length;
      messages.forEach(msg => {
        const encoded = this.encode(msg);
        totalCompressionRatio += encoded.compressionRatio;
      });
    });

    return {
      totalMessages,
      conversations: this.conversationContexts.size,
      averageCompressionRatio: totalMessages > 0 ? totalCompressionRatio / totalMessages : 0
    };
  }
}

// Convenience functions for common patterns
export const DSL = {
  read: (sender: string, file: string, options?: any) => 
    new SemanticDSL().createMessage(sender, ActionType.READ, {
      entityType: EntityType.FILE,
      entityIdentifier: file,
      ...options
    }),

  write: (sender: string, file: string, content: any, options?: any) =>
    new SemanticDSL().createMessage(sender, ActionType.WRITE, {
      entityType: EntityType.FILE,
      entityIdentifier: file,
      payload: { content },
      ...options
    }),

  execute: (sender: string, func: string, args?: any, options?: any) =>
    new SemanticDSL().createMessage(sender, ActionType.EXECUTE, {
      entityType: EntityType.FUNCTION,
      entityIdentifier: func,
      payload: { args },
      ...options
    }),

  notify: (sender: string, message: string, receiver?: string) =>
    new SemanticDSL().createMessage(sender, ActionType.NOTIFY, {
      receiver,
      payload: { message }
    })
};

export default SemanticDSL;
