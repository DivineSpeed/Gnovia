import {
  ApolloClient,
  InMemoryCache,
  createHttpLink,
  split,
} from '@apollo/client';
import { ApolloProvider } from '@apollo/client/react';
import { setContext } from '@apollo/client/link/context';
import { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import { getMainDefinition } from '@apollo/client/utilities';
import { createClient } from 'graphql-ws';
import { useAuth0 } from '@auth0/auth0-react';
import { useMemo } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';
const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:4000';

interface ApolloWrapperProps {
  children: React.ReactNode;
}

export function ApolloWrapper({ children }: ApolloWrapperProps) {
  const { getAccessTokenSilently, isAuthenticated } = useAuth0();

  const client = useMemo(() => {
    // HTTP link
    const httpLink = createHttpLink({
      uri: `${API_URL}/graphql`,
    });

    // Auth link — injects Bearer token
    const authLink = setContext(async (_, { headers }) => {
      try {
        if (isAuthenticated) {
          const token = await getAccessTokenSilently();
          return {
            headers: {
              ...headers,
              authorization: `Bearer ${token}`,
            },
          };
        }
      } catch {
        // Not authenticated — proceed without token
      }
      return { headers };
    });

    // WebSocket link for subscriptions
    const wsLink = new GraphQLWsLink(
      createClient({
        url: `${WS_URL}/graphql`,
        connectionParams: async () => {
          try {
            if (isAuthenticated) {
              const token = await getAccessTokenSilently();
              return { Authorization: `Bearer ${token}` };
            }
          } catch {
            // no token
          }
          return {};
        },
      }),
    );

    // Split: WS for subscriptions, HTTP for queries/mutations
    const splitLink = split(
      ({ query }) => {
        const definition = getMainDefinition(query);
        return (
          definition.kind === 'OperationDefinition' &&
          definition.operation === 'subscription'
        );
      },
      wsLink,
      authLink.concat(httpLink),
    );

    return new ApolloClient({
      link: splitLink,
      cache: new InMemoryCache({
        typePolicies: {
          Query: {
            fields: {
              destinations: {
                keyArgs: ['filter', 'sort'],
                merge(_existing, incoming) {
                  return incoming;
                },
              },
              countries: {
                keyArgs: ['filter', 'sort'],
                merge(_existing, incoming) {
                  return incoming;
                },
              },
            },
          },
        },
      }),
      defaultOptions: {
        watchQuery: {
          fetchPolicy: 'cache-and-network',
        },
      },
    });
  }, [getAccessTokenSilently, isAuthenticated]);

  return <ApolloProvider client={client}>{children}</ApolloProvider>;
}
