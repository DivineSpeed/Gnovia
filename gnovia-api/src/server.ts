import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import { ApolloServerPluginDrainHttpServer } from '@apollo/server/plugin/drainHttpServer';
import express from 'express';
import http from 'http';
import cors from 'cors';
import { WebSocketServer } from 'ws';
// @ts-expect-error — graphql-ws uses package exports which require moduleResolution 'node16' or 'bundler'. Works at runtime via tsx.
import { useServer } from 'graphql-ws/use/ws';
import { connectDB } from './config/db';
import { env } from './config/env';
import { logger } from './utils/logger';
import type { GraphQLContext } from './types/context';
import { schema } from './schema';
import { createDataLoaders } from './dataloaders';
import { authenticateRequest } from './middleware/auth';
import { syncUser } from './services/userSync';
import depthLimit from 'graphql-depth-limit';
import { createComplexityLimitRule } from 'graphql-validation-complexity';


async function startServer() {
  // Express + HTTP server
  const app = express();
  const httpServer = http.createServer(app);

  // Connect to MongoDB
  await connectDB();

  // ── WebSocket Server for Subscriptions ──
  const wsServer = new WebSocketServer({
    server: httpServer,
    path: '/graphql',
  });

  const serverCleanup = useServer(
    {
      schema,
      context: async (ctx: any): Promise<GraphQLContext> => {
        // Authenticate via connectionParams (client sends token on WS connect)
        const token =
          (ctx.connectionParams?.Authorization as string) ||
          (ctx.connectionParams?.authorization as string) ||
          (ctx.connectionParams?.token as string) ||
          '';

        const user = await authenticateRequest(token);
        const dbUser = user ? await syncUser(user) : null;

        return {
          loaders: createDataLoaders(),
          user,
          dbUser,
        };
      },
      onConnect: async () => {
        logger.debug('WebSocket client connected');
      },
      onDisconnect: async () => {
        logger.debug('WebSocket client disconnected');
      },
    },
    wsServer,
  );

  // Apollo Server
  const server = new ApolloServer<GraphQLContext>({
    schema,
    validationRules: [
      depthLimit(10),                   // Max query nesting depth
      createComplexityLimitRule(20000),   // Max query complexity score
    ],
    plugins: [
      // Drain HTTP server on shutdown
      ApolloServerPluginDrainHttpServer({ httpServer }),
      // Drain WebSocket server on shutdown
      {
        async serverWillStart() {
          return {
            async drainServer() {
              await serverCleanup.dispose();
            },
          };
        },
      },
    ],
    formatError: (formattedError) => {
      // In production, strip internal error details
      if (env.NODE_ENV === 'production' && !formattedError.extensions?.code) {
        return { message: 'Internal server error', extensions: { code: 'INTERNAL_SERVER_ERROR' } };
      }
      return formattedError;
    },
  });

  await server.start();

  // Global middleware
  app.use(cors());
  app.use(express.json());

  // Mount GraphQL middleware (HTTP)
  app.use(
    '/graphql',
    expressMiddleware(server, {
      context: async ({ req }): Promise<GraphQLContext> => {
        // Verify JWT and extract user (null if no token)
        const user = await authenticateRequest(
          req.headers.authorization,
        );

        // Sync user to MongoDB on authenticated requests
        const dbUser = user ? await syncUser(user) : null;

        return {
          loaders: createDataLoaders(),
          user,
          dbUser,
        };
      },
    }),
  );

  // Health check endpoint
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // Start listening
  httpServer.listen(env.PORT, () => {
    logger.info(`Gnovia API ready at http://localhost:${env.PORT}/graphql`);
    logger.info(`Subscriptions at ws://localhost:${env.PORT}/graphql`);
    logger.info(`Health check at http://localhost:${env.PORT}/health`);
  });

  // Graceful shutdown
  const shutdown = async () => {
    logger.info('Shutting down...');
    await server.stop();
    httpServer.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  logger.error('Failed to start server:', err);
  process.exit(1);
});
