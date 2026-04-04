import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import express from 'express';
import cors from 'cors';
import { connectDB } from '../src/config/db';
import { env } from '../src/config/env';
import { logger } from '../src/utils/logger';
import type { GraphQLContext } from '../src/types/context';
import { schema } from '../src/schema';
import { createDataLoaders } from '../src/dataloaders';
import { authenticateRequest } from '../src/middleware/auth';
import { syncUser } from '../src/services/userSync';
import depthLimit from 'graphql-depth-limit';
import { createComplexityLimitRule } from 'graphql-validation-complexity';

const app = express();

// CORS — allow all origins (or restrict to your frontend domain)
app.use(cors({
  origin: true,
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Handle preflight requests
app.options('*', cors());

app.use(express.json());

let serverStarted = false;
let apolloServer: ApolloServer<GraphQLContext>;

async function ensureStarted() {
  if (serverStarted) return;

  await connectDB();

  apolloServer = new ApolloServer<GraphQLContext>({
    schema,
    validationRules: [
      depthLimit(10),
      createComplexityLimitRule(20000),
    ],
    formatError: (formattedError) => {
      if (env.NODE_ENV === 'production' && !formattedError.extensions?.code) {
        return { message: 'Internal server error', extensions: { code: 'INTERNAL_SERVER_ERROR' } };
      }
      return formattedError;
    },
  });

  await apolloServer.start();

  app.use(
    '/graphql',
    expressMiddleware(apolloServer, {
      context: async ({ req }): Promise<GraphQLContext> => {
        const user = await authenticateRequest(req.headers.authorization);
        const dbUser = user ? await syncUser(user) : null;
        return {
          loaders: createDataLoaders(),
          user,
          dbUser,
        };
      },
    }),
  );

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  serverStarted = true;
  logger.info('Vercel serverless function initialized');
}

export default async function handler(req: any, res: any) {
  await ensureStarted();
  app(req, res);
}
