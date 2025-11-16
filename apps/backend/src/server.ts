import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import fastifyWebsocket from '@fastify/websocket';
import { env } from './config/env';
import { EventBus } from './services/EventBus';
import { TaskStore } from './services/TaskStore';
import { TokenStore } from './services/TokenStore';
import { LLMWrapper } from './services/LLMWrapper';
import { EJaJBezjajSupervisor } from './ai/supervisor/EJaJBezjajSupervisor';
import { EJaJBezjajPlanner } from './ai/planner/EJaJBezjajPlanner';
import { WorkerPool } from './ai/workers/WorkerPool';
import { AgentRegistry } from './ai/agents/registry';
const fastify = Fastify({
  logger: true
});

// Global state
let startTime: Date;

// Register plugins with production settings
fastify.register(fastifyCors, {
  origin: env.allowedOrigins,
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: false
});

fastify.register(fastifyWebsocket);

// Initialize core systems
const taskStore = new TaskStore();
const tokenStore = new TokenStore();
const eventBus = new EventBus(taskStore, tokenStore);
const llmWrapper = new LLMWrapper(eventBus);
const agentRegistry = new AgentRegistry(eventBus);
const supervisor = new EJaJBezjajSupervisor(eventBus, taskStore, llmWrapper);
const planner = new EJaJBezjajPlanner(eventBus, llmWrapper);
const workerPool = new WorkerPool(eventBus, taskStore, llmWrapper);

// Set up event listeners
eventBus.subscribe((event) => {
  // Handle agent spawn events
  if (event.type === 'agent_spawn') {
    supervisor.onAgentSpawn(event.data.agent);
  }
});

// Register routes
import { sseRoutes } from './routes/sse';
import { wsRoutes } from './routes/ws';
import { systemRoutes } from './routes/system';
import { tasksRoutes } from './routes/tasks';
import { agentsRoutes } from './routes/agents';
import { tokenRoutes } from './routes/tokens';

fastify.register(sseRoutes, { eventBus });
fastify.register(wsRoutes, { eventBus });
fastify.register(systemRoutes, { supervisor, planner, workerPool, agentRegistry });
fastify.register(tasksRoutes, { taskStore, supervisor });
fastify.register(agentsRoutes, { prefix: '/api/system/agents', agentRegistry });
fastify.register(tokenRoutes, { tokenStore });

// Health check endpoint
fastify.get('/health', async (request, reply) => {
  return reply.status(200).send({
    status: 'ok',
    timestamp: new Date().toISOString(),
    system: 'EJaJBezjaj OS',
    version: '1.0.0',
    uptime: startTime ? Date.now() - startTime.getTime() : 0
  });
});

// Bootstrap function
export async function bootstrap() {
  try {
    startTime = new Date();
    await fastify.listen({ port: env.port, host: '0.0.0.0' });
    console.log(`🚀 EJaJBezjaj OS Backend running on http://localhost:${env.port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

// Start server if run directly
if (require.main === module) {
  bootstrap();
}
