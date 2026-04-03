import path from 'path';
import { loadFilesSync } from '@graphql-tools/load-files';
import { mergeTypeDefs } from '@graphql-tools/merge';
import { makeExecutableSchema } from '@graphql-tools/schema';
import { authDirectiveTransformer } from '../middleware/authDirective';
import { resolvers } from '../resolvers';

const typesArray = loadFilesSync(path.join(__dirname, './typeDefs'), {
  extensions: ['graphql'],
});

export const typeDefs = mergeTypeDefs(typesArray);

// Build executable schema and apply @auth directive
let schema = makeExecutableSchema({ typeDefs, resolvers });
schema = authDirectiveTransformer(schema);

export { schema };
