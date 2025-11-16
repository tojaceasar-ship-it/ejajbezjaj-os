import { FastifyInstance } from 'fastify';
import { EventBus } from '../services/EventBus';

export interface WSRouteOptions {
  eventBus: EventBus;
}

export async function wsRoutes(fastify: FastifyInstance, options: WSRouteOptions) {
  const { eventBus } = options;
  const connections = new Set<any>();

  fastify.get('/api/ws', { websocket: true }, (connection, req) => {
    connections.add(connection);

    console.log('WebSocket connection established');

    // Send welcome message
    connection.socket.send(JSON.stringify({
      type: 'welcome',
      message: 'Connected to EJaJBezjaj OS WebSocket',
      timestamp: new Date().toISOString()
    }));

    // Handle incoming messages
    connection.socket.on('message', (message: Buffer) => {
      try {
        const data = JSON.parse(message.toString());
        console.log('Received WS message:', data);

        // Echo the message back with timestamp
        const response = {
          ...data,
          echo: true,
          timestamp: new Date().toISOString()
        };

        connection.socket.send(JSON.stringify(response));

        // Publish to EventBus for other components
        eventBus.publish({
          type: 'websocket_message',
          data: data,
          source: 'websocket'
        });

      } catch (error) {
        console.error('Invalid WS message:', error);
        connection.socket.send(JSON.stringify({
          type: 'error',
          message: 'Invalid JSON format',
          timestamp: new Date().toISOString()
        }));
      }
    });

    // Handle connection close
    connection.socket.on('close', () => {
      connections.delete(connection);
      console.log('WebSocket connection closed');

      eventBus.publish({
        type: 'websocket_disconnect',
        data: { connectionCount: connections.size },
        source: 'websocket'
      });
    });

    // Handle connection errors
    connection.socket.on('error', (error: Error) => {
      console.error('WebSocket error:', error);
      connections.delete(connection);
    });

    // Publish connection event
    eventBus.publish({
      type: 'websocket_connect',
      data: { connectionCount: connections.size },
      source: 'websocket'
    });
  });

  // Broadcast to all WebSocket connections
  const broadcastToWebSockets = (data: any) => {
    connections.forEach(connection => {
      try {
        connection.socket.send(JSON.stringify(data));
      } catch (error) {
        console.error('Error broadcasting to WebSocket:', error);
        connections.delete(connection);
      }
    });
  };

  // Subscribe to EventBus to broadcast system events
  eventBus.subscribe((event) => {
    if (event.type !== 'websocket_message' && event.type !== 'websocket_connect' && event.type !== 'websocket_disconnect') {
      broadcastToWebSockets({
        type: 'system_event',
        event: event,
        timestamp: new Date().toISOString()
      });
    }
  });
}
