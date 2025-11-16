import { FastifyInstance } from 'fastify';
import { TokenStore } from '../services/TokenStore';

export interface TokenRoutesOptions {
  tokenStore: TokenStore;
}

export async function tokenRoutes(fastify: FastifyInstance, options: TokenRoutesOptions) {
  const { tokenStore } = options;

  // GET /api/tokens/recent - Get recent token usage entries
  fastify.get('/api/tokens/recent', async (request, reply) => {
    try {
      const limit = (request.query as any)?.limit ? parseInt((request.query as any).limit) : 100;
      const recent = tokenStore.getRecent(limit);

      return {
        success: true,
        data: recent,
        total: recent.length,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error fetching recent tokens:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to fetch recent token usage'
      });
    }
  });

  // GET /api/tokens/task/:id - Get token usage for a specific task
  fastify.get('/api/tokens/task/:id', async (request, reply) => {
    try {
      const { id } = request.params as { id: string };
      const taskStats = tokenStore.getByTask(id);

      if (!taskStats) {
        return reply.code(404).send({
          success: false,
          error: 'Task not found or no token usage recorded'
        });
      }

      return {
        success: true,
        data: taskStats,
        taskId: id,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error fetching task tokens:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to fetch task token usage'
      });
    }
  });

  // GET /api/tokens/agent/:name - Get token usage for a specific agent
  fastify.get('/api/tokens/agent/:name', async (request, reply) => {
    try {
      const { name } = request.params as { name: string };
      const agentStats = tokenStore.getByAgent(name);

      if (!agentStats) {
        return reply.code(404).send({
          success: false,
          error: 'Agent not found or no token usage recorded'
        });
      }

      return {
        success: true,
        data: agentStats,
        agentName: name,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error fetching agent tokens:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to fetch agent token usage'
      });
    }
  });

  // GET /api/tokens/timeline - Get token usage timeline
  fastify.get('/api/tokens/timeline', async (request, reply) => {
    try {
      const hours = (request.query as any)?.hours ? parseInt((request.query as any).hours) : 24;
      const timeline = tokenStore.getTimeline(hours);

      return {
        success: true,
        data: timeline,
        hours,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error fetching token timeline:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to fetch token timeline'
      });
    }
  });

  // GET /api/tokens/tasks - Get all task aggregations
  fastify.get('/api/tokens/tasks', async (request, reply) => {
    try {
      const tasks = tokenStore.getAllTasks();

      return {
        success: true,
        data: tasks,
        total: Object.keys(tasks).length,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error fetching task aggregations:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to fetch task aggregations'
      });
    }
  });

  // GET /api/tokens/agents - Get all agent aggregations
  fastify.get('/api/tokens/agents', async (request, reply) => {
    try {
      const agents = tokenStore.getAllAgents();

      return {
        success: true,
        data: agents,
        total: Object.keys(agents).length,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error fetching agent aggregations:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to fetch agent aggregations'
      });
    }
  });

  // GET /api/tokens/stats - Get system-wide statistics
  fastify.get('/api/tokens/stats', async (request, reply) => {
    try {
      const systemStats = tokenStore.getSystemStats();
      const lastHourStats = tokenStore.getLastHourStats();
      const todayStats = tokenStore.getTodayStats();

      return {
        success: true,
        data: {
          system: systemStats,
          lastHour: lastHourStats,
          today: todayStats
        },
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error fetching token stats:', error);
      return reply.code(500).send({
        success: false,
        error: 'Failed to fetch token statistics'
      });
    }
  });
}
