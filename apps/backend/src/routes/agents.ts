import { FastifyInstance } from 'fastify';
import { AgentRegistry, StaticAgent, DynamicAgent } from '../ai/agents/registry';

export interface AgentsRouteOptions {
  agentRegistry: AgentRegistry;
}

export async function agentsRoutes(fastify: FastifyInstance, options: AgentsRouteOptions) {
  const { agentRegistry } = options;

  // GET /api/system/agents - List all agents (static + dynamic)
  fastify.get('/', async (request, reply) => {
    try {
      const agents = agentRegistry.listAgents();
      return reply.send(agents);
    } catch (error) {
      console.error('Error listing agents:', error);
      return reply.code(500).send({ error: 'Failed to list agents' });
    }
  });

  // GET /api/system/agents/:name - Get agent details with prompt
  fastify.get('/:name', async (request, reply) => {
    const { name } = request.params as { name: string };

    try {
      const agent = agentRegistry.getAgent(name);
      if (!agent) {
        return reply.code(404).send({ error: 'Agent not found' });
      }

      // Read current prompt
      const prompt = agent.promptPath ? await agentRegistry.readPrompt(agent.name) : null;

      return reply.send({
        ...agent,
        prompt: prompt || 'No prompt available'
      });
    } catch (error) {
      console.error('Error getting agent:', error);
      return reply.code(500).send({ error: 'Failed to get agent' });
    }
  });

  // POST /api/system/agents/updatePrompt - Update agent prompt
  fastify.post('/updatePrompt', async (request, reply) => {
    const { name, text } = request.body as { name: string; text: string };

    if (!name || !text) {
      return reply.code(400).send({ error: 'Name and text are required' });
    }

    try {
      const success = await agentRegistry.updatePrompt(name, text);
      if (!success) {
        return reply.code(404).send({ error: 'Agent not found or update failed' });
      }

      return reply.send({ message: 'Prompt updated successfully' });
    } catch (error) {
      console.error('Error updating prompt:', error);
      return reply.code(500).send({ error: 'Failed to update prompt' });
    }
  });

  // POST /api/system/agents/spawn - Spawn new dynamic agent
  fastify.post('/spawn', async (request, reply) => {
    const { type, prompt, name } = request.body as {
      type: string;
      prompt?: string;
      name?: string;
    };

    if (!type) {
      return reply.code(400).send({ error: 'Agent type is required' });
    }

    try {
      const agent = agentRegistry.spawnAgent(type, { prompt, name });
      if (!agent) {
        return reply.code(400).send({ error: 'Invalid agent type or spawn failed' });
      }

      return reply.code(201).send({
        message: 'Agent spawned successfully',
        agent
      });
    } catch (error) {
      console.error('Error spawning agent:', error);
      return reply.code(500).send({ error: 'Failed to spawn agent' });
    }
  });
}
