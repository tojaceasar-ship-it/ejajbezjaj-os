import Fastify from 'fastify';
import fastifyCors from '@fastify/cors';
import fastifyWebsocket from '@fastify/websocket';
import { EJaJBezjajSupervisor } from './services/EJaJBezjajSupervisor.js';

const fastify = Fastify({
  logger: true
});

// Global state
let startTime: Date;
let supervisor: EJaJBezjajSupervisor;

// Register plugins
fastify.register(fastifyCors, {
  origin: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: false
});

fastify.register(fastifyWebsocket);

// Initialize core systems
async function initializeSystems() {
  supervisor = new EJaJBezjajSupervisor();
  await supervisor.initialize();
}

// SSE endpoint for telemetry streaming
fastify.get('/api/sse/telemetry', { websocket: true }, async (connection, req) => {
  const unsubscribe = supervisor.addTelemetryListener((event) => {
    connection.socket.send(JSON.stringify(event));
  });

  connection.socket.on('close', () => {
    unsubscribe();
  });
});

// System routes
fastify.get('/api/system/status', async (request, reply) => {
  return reply.status(200).send({
    status: 'ok',
    timestamp: new Date().toISOString(),
    system: 'EJaJBezjaj OS',
    version: '1.0.0',
    uptime: startTime ? Date.now() - startTime.getTime() : 0,
    state: supervisor.getSystemState()
  });
});

fastify.post('/api/system/goal', async (request, reply) => {
  const { goal } = request.body as { goal: string };
  
  if (!goal) {
    return reply.status(400).send({ error: 'Goal is required' });
  }

  const result = await supervisor.submitGoal(goal);
  return reply.status(200).send(result);
});

fastify.get('/api/system/pause', async (request, reply) => {
  supervisor.pause();
  return reply.status(200).send({ status: 'paused' });
});

fastify.get('/api/system/resume', async (request, reply) => {
  supervisor.resume();
  return reply.status(200).send({ status: 'resumed' });
});

fastify.get('/api/system/metrics', async (request, reply) => {
  const { limit } = request.query as { limit?: string };
  const metricsLimit = limit ? parseInt(limit, 10) : 100;
  return reply.status(200).send({
    metrics: supervisor.getMetricsHistory(metricsLimit),
    workerPoolStats: supervisor.getWorkerPoolStats(),
    plannerStats: supervisor.getPlannerStats()
  });
});

// Agent routes
fastify.get('/api/agents', async (request, reply) => {
  return reply.status(200).send({
    agents: supervisor.listAgents()
  });
});

fastify.post('/api/agents/spawn', async (request, reply) => {
  const { type } = request.body as { type: 'PLANNER' | 'WORKER' | 'CRITIC' | 'RESEARCHER' | 'CODER' | 'TESTER' };
  
  if (!type) {
    return reply.status(400).send({ error: 'Agent type is required' });
  }

  const agentId = supervisor.spawnAgent(type);
  return reply.status(200).send({ agentId, type });
});

fastify.delete('/api/agents/:id', async (request, reply) => {
  const { id } = request.params as { id: string };
  const success = supervisor.terminateAgent(id);
  return reply.status(200).send({ success });
});

fastify.get('/api/agents/prompts/:type', async (request, reply) => {
  const { type } = request.params as { type: 'PLANNER' | 'WORKER' | 'CRITIC' | 'RESEARCHER' | 'CODER' | 'TESTER' };
  const prompt = supervisor.getAgentPrompt(type);
  return reply.status(200).send({ prompt });
});

fastify.put('/api/agents/prompts/:type', async (request, reply) => {
  const { type } = request.params as { type: 'PLANNER' | 'WORKER' | 'CRITIC' | 'RESEARCHER' | 'CODER' | 'TESTER' };
  const { prompt } = request.body as { prompt: string };
  
  if (!prompt) {
    return reply.status(400).send({ error: 'Prompt is required' });
  }

  supervisor.updateAgentPrompt(type, prompt);
  return reply.status(200).send({ success: true });
});

// Worker pool routes
fastify.get('/api/workers', async (request, reply) => {
  return reply.status(200).send({
    stats: supervisor.getWorkerPoolStats()
  });
});

fastify.post('/api/workers/spawn', async (request, reply) => {
  try {
    // This would need to be exposed in WorkerPool
    return reply.status(200).send({ message: 'Worker spawned' });
  } catch (error) {
    return reply.status(500).send({ error: 'Failed to spawn worker' });
  }
});

fastify.delete('/api/workers/:id', async (request, reply) => {
  const { id } = request.params as { id: string };
  const success = supervisor.forceStopWorker(id);
  return reply.status(200).send({ success });
});

fastify.post('/api/workers/restart', async (request, reply) => {
  await supervisor.restartWorkerPool();
  return reply.status(200).send({ success: true });
});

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
    await initializeSystems();
    await fastify.listen({ port: process.env.PORT ? parseInt(process.env.PORT, 10) : 3001, host: '0.0.0.0' });
    console.log(`🚀 EJaJBezjaj OS Backend running on http://localhost:${process.env.PORT || 3001}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
}

// Start server if run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  bootstrap();
}
