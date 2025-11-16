import { FastifyInstance } from 'fastify';
import { EventBus, EJaJBezjajEvent } from '../services/EventBus';
import { env } from '../config/env';

export interface SSERouteOptions {
  eventBus: EventBus;
}

export async function sseRoutes(fastify: FastifyInstance, options: SSERouteOptions) {
  const { eventBus } = options;

  // SSE endpoint for real-time events
  fastify.get('/api/events/stream', (request, reply) => {
    reply.raw.setHeader('Connection', 'keep-alive');
    reply.raw.setHeader('Cache-Control', 'no-cache');
    reply.raw.setHeader('Content-Type', 'text/event-stream');
    reply.raw.setHeader('Access-Control-Allow-Origin', '*');
    reply.raw.flushHeaders();

    const sendEvent = (data: any) => {
      reply.raw.write(`data: ${JSON.stringify(data)}\n\n`);
    };

    // Send initial connection event
    sendEvent({
      type: 'connection',
      message: 'Connected to EJaJBezjaj OS event stream',
      timestamp: new Date().toISOString()
    });

    // Subscribe to EventBus for real-time events
    const unsubscribe = eventBus.subscribeSSE((event: EJaJBezjajEvent) => {
      sendEvent({
        type: event.type,
        data: event.data,
        timestamp: event.timestamp.toISOString(),
        source: event.source || 'system'
      });
    });

    // Send heartbeat at configured interval
    const heartbeatInterval = setInterval(() => {
      sendEvent({
        type: 'heartbeat',
        timestamp: new Date().toISOString()
      });
    }, env.ssePing);

    // Clean up on client disconnect
    request.raw.on('close', () => {
      clearInterval(heartbeatInterval);
      unsubscribe();
      console.log('SSE connection closed');
    });

    console.log('SSE connection established');
  });
}
