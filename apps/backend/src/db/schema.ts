import { pgTable, text, integer, timestamp, jsonb, uuid, varchar, decimal } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// Agents table
export const agents = pgTable('agents', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  type: varchar('type', { length: 50 }).notNull(), // supervisor, worker, specialist
  status: varchar('status', { length: 20 }).notNull().default('idle'),
  capabilities: jsonb('capabilities').$type<string[]>().default([]),
  currentTaskId: uuid('current_task_id'),
  performance: jsonb('performance').$type<{
    tasksCompleted: number;
    averageDuration: number;
    successRate: number;
  }>().default({ tasksCompleted: 0, averageDuration: 0, successRate: 1.0 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Tasks table
export const tasks = pgTable('tasks', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  status: varchar('status', { length: 20 }).notNull().default('pending'),
  priority: varchar('priority', { length: 20 }).notNull().default('medium'),
  progress: decimal('progress', { precision: 5, scale: 2 }).default('0'),
  assignedAgentId: uuid('assigned_agent_id').references(() => agents.id),
  steps: jsonb('steps').$type<Array<{
    id: string;
    name: string;
    status: string;
    output?: string;
    error?: string;
    duration?: number;
  }>>().default([]),
  metadata: jsonb('metadata').$type<Record<string, any>>().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  completedAt: timestamp('completed_at'),
});

// Events table for telemetry
export const events = pgTable('events', {
  id: uuid('id').primaryKey().defaultRandom(),
  type: varchar('type', { length: 100 }).notNull(), // task_created, task_completed, agent_spawned, etc.
  entityType: varchar('entity_type', { length: 50 }).notNull(), // task, agent, system
  entityId: uuid('entity_id'),
  data: jsonb('data').$type<Record<string, any>>().default({}),
  timestamp: timestamp('timestamp').defaultNow().notNull(),
});

// Prompts table
export const prompts = pgTable('prompts', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull(),
  type: varchar('type', { length: 50 }).notNull(), // system, agent, task
  content: text('content').notNull(),
  version: integer('version').default(1).notNull(),
  isActive: integer('is_active').default(1).notNull(),
  metadata: jsonb('metadata').$type<Record<string, any>>().default({}),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// Relations
export const agentsRelations = relations(agents, ({ many }) => ({
  tasks: many(tasks),
}));

export const tasksRelations = relations(tasks, ({ one }) => ({
  assignedAgent: one(agents, {
    fields: [tasks.assignedAgentId],
    references: [agents.id],
  }),
}));

// Types
export type Agent = typeof agents.$inferSelect;
export type NewAgent = typeof agents.$inferInsert;

export type Task = typeof tasks.$inferSelect;
export type NewTask = typeof tasks.$inferInsert;

export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;

export type Prompt = typeof prompts.$inferSelect;
export type NewPrompt = typeof prompts.$inferInsert;
