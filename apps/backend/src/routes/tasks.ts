import { FastifyInstance } from 'fastify';
import { TaskStore } from '../services/TaskStore';
import { EJaJBezjajSupervisor } from '../ai/supervisor/EJaJBezjajSupervisor';

export interface TasksRouteOptions {
  taskStore: TaskStore;
  supervisor: EJaJBezjajSupervisor;
}

export async function tasksRoutes(fastify: FastifyInstance, options: TasksRouteOptions) {
  const { taskStore, supervisor } = options;

  // POST /api/tasks - Create and start a new task
  fastify.post('/api/tasks', async (request, reply) => {
    const { description } = request.body as { description: string };

    if (!description || typeof description !== 'string') {
      return reply.code(400).send({ error: 'Description is required' });
    }

    try {
      // Create task
      const task = taskStore.createTask(description);

      // Start task execution pipeline
      supervisor.runTask(task);

      return reply.code(201).send({
        taskId: task.id,
        message: 'Task created and execution started'
      });
    } catch (error) {
      console.error('Error creating task:', error);
      return reply.code(500).send({ error: 'Failed to create task' });
    }
  });

  // GET /api/tasks - List all tasks
  fastify.get('/api/tasks', async (request, reply) => {
    try {
      const tasks = taskStore.listTasks();
      return reply.send({
        tasks,
        total: tasks.length,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error listing tasks:', error);
      return reply.code(500).send({ error: 'Failed to list tasks' });
    }
  });

  // GET /api/tasks/:id - Get task details
  fastify.get('/api/tasks/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    try {
      const task = taskStore.getTask(id);
      if (!task) {
        return reply.code(404).send({ error: 'Task not found' });
      }

      return reply.send(task);
    } catch (error) {
      console.error('Error getting task:', error);
      return reply.code(500).send({ error: 'Failed to get task' });
    }
  });

  // GET /api/tasks/:id/plan - Get task DAG plan
  fastify.get('/api/tasks/:id/plan', async (request, reply) => {
    const { id } = request.params as { id: string };

    try {
      const task = taskStore.getTask(id);
      if (!task) {
        return reply.code(404).send({ error: 'Task not found' });
      }

      if (!task.plan) {
        return reply.code(404).send({ error: 'Task plan not available' });
      }

      return reply.send(task.plan);
    } catch (error) {
      console.error('Error getting task plan:', error);
      return reply.code(500).send({ error: 'Failed to get task plan' });
    }
  });

  // GET /api/tasks/:id/pre-execution - Get pre-execution safety report
  fastify.get('/api/tasks/:id/pre-execution', async (request, reply) => {
    const { id } = request.params as { id: string };

    try {
      const report = supervisor.getPreExecutionReport(id);
      if (!report) {
        return reply.code(404).send({ error: 'Pre-execution report not available' });
      }

      return reply.send(report);
    } catch (error) {
      console.error('Error getting pre-execution report:', error);
      return reply.code(500).send({ error: 'Failed to get pre-execution report' });
    }
  });

  // GET /api/tasks/:id/healing - Get auto-healing report
  fastify.get('/api/tasks/:id/healing', async (request, reply) => {
    const { id } = request.params as { id: string };

    try {
      const report = supervisor.getHealingReport(id);
      if (!report) {
        return reply.code(404).send({ error: 'Healing report not available' });
      }

      return reply.send(report);
    } catch (error) {
      console.error('Error getting healing report:', error);
      return reply.code(500).send({ error: 'Failed to get healing report' });
    }
  });
}
