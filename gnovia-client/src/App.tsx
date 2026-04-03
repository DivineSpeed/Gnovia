import { MantineProvider, ColorSchemeScript } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import { BrowserRouter } from 'react-router-dom';
import { Auth0Provider } from '@auth0/auth0-react';
import { theme } from './theme';
import { auth0Config } from './config/auth0';
import { ApolloWrapper } from './lib/apollo';
import { AppLayout } from './layouts/AppLayout';
import { AppRoutes } from './routes';
import './index.css';

function App() {
  return (
    <>
      <ColorSchemeScript defaultColorScheme="dark" />
      <MantineProvider theme={theme} defaultColorScheme="dark">
        <Notifications position="top-right" />
        <BrowserRouter>
          <Auth0Provider
            domain={auth0Config.domain}
            clientId={auth0Config.clientId}
            authorizationParams={{
              redirect_uri: auth0Config.redirectUri,
              audience: auth0Config.audience,
            }}
            cacheLocation="localstorage"
            useRefreshTokens={true}
          >
            <ApolloWrapper>
              <AppLayout>
                <AppRoutes />
              </AppLayout>
            </ApolloWrapper>
          </Auth0Provider>
        </BrowserRouter>
      </MantineProvider>
    </>
  );
}

export default App;
