import { FastifyInstance } from 'fastify';
import { EJaJBezjajSupervisor } from '../ai/supervisor/EJaJBezjajSupervisor';
import { EJaJBezjajPlanner } from '../ai/planner/EJaJBezjajPlanner';
import { WorkerPool } from '../ai/workers/WorkerPool';
import { AgentRegistry } from '../ai/agents/registry';

export interface SystemRouteOptions {
  supervisor: EJaJBezjajSupervisor;
  planner: EJaJBezjajPlanner;
  workerPool: WorkerPool;
  agentRegistry?: AgentRegistry;
}

export async function systemRoutes(fastify: FastifyInstance, options: SystemRouteOptions) {
  const { supervisor, planner, workerPool, agentRegistry } = options;

  // System status endpoint
  fastify.get('/api/system/status', async (request, reply) => {
    const uptime = process.uptime() * 1000; // Convert to milliseconds

    return {
      name: "EJaJBezjaj OS",
      version: "1.0.0",
      supervisor: "online", // TODO: Implement actual status checking
      planner: "online",
      workerPool: workerPool.getActiveAgents().length > 0 ? "active" : "idle",
      uptime: Math.floor(uptime),
      timestamp: new Date().toISOString()
    };
  });

  // System health endpoint (detailed)
  fastify.get('/api/system/health', async (request, reply) => {
    const activeTasks = supervisor.getActiveTasks();
    const activeAgents = workerPool.getActiveAgents();

    return {
      status: "healthy",
      components: {
        supervisor: { status: "online", tasks: activeTasks.length },
        planner: { status: "online", plans: 0 }, // TODO: Implement plan tracking
        workerPool: {
          status: "online",
          totalAgents: workerPool.getAllAgents().length,
          activeAgents: activeAgents.length
        }
      },
      metrics: {
        activeTasks: activeTasks.length,
        totalTasks: supervisor.getAllTasks().length,
        activeAgents: activeAgents.length,
        totalAgents: workerPool.getAllAgents().length
      },
      uptime: Math.floor(process.uptime() * 1000),
      timestamp: new Date().toISOString()
    };
  });
}
