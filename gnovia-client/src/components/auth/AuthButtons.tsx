import { useAuth0 } from '@auth0/auth0-react';
import { useQuery } from '@apollo/client/react';
import { Button, Menu, Avatar, Group, Text } from '@mantine/core';
import { IconLogin, IconLogout, IconUser, IconUserPlus } from '@tabler/icons-react';
import { GET_ME } from '../../graphql/queries';

export function AuthButtons() {
  const { isAuthenticated, isLoading, loginWithRedirect, logout, user } = useAuth0();
  const { data } = useQuery(GET_ME, { skip: !isAuthenticated });

  const me = (data as any)?.me;
  const avatarUrl = me?.avatarUrl || user?.picture;

  if (isLoading) {
    return null;
  }

  if (isAuthenticated && user) {
    return (
      <Menu shadow="lg" width={200} radius="md">
        <Menu.Target>
          <Avatar
            src={avatarUrl}
            alt={user.name}
            radius="xl"
            size="sm"
            style={{
              cursor: 'pointer',
              border: '2px solid rgba(155, 89, 229, 0.3)',
            }}
          />
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label>
            <Text size="xs" c="dimmed" truncate>
              {user.email}
            </Text>
          </Menu.Label>
          <Menu.Item
            leftSection={<IconUser size={14} />}
            component="a"
            href="/profile"
          >
            Profile
          </Menu.Item>
          <Menu.Divider />
          <Menu.Item
            leftSection={<IconLogout size={14} />}
            color="red"
            onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}
          >
            Log out
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    );
  }

  return (
    <Group gap="xs">
      <Button
        variant="subtle"
        size="xs"
        leftSection={<IconLogin size={16} />}
        onClick={() => loginWithRedirect()}
      >
        Log in
      </Button>
      <Button
        variant="filled"
        color="brand"
        size="xs"
        leftSection={<IconUserPlus size={16} />}
        onClick={() => loginWithRedirect({ authorizationParams: { screen_hint: 'signup' } })}
      >
        Sign up
      </Button>
    </Group>
  );
}
