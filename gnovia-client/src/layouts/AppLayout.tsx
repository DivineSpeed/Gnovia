import { useState } from 'react';
import {
  AppShell,
  Group,
  Burger,
  NavLink,
  ScrollArea,
  Divider,
  Box,
} from '@mantine/core';
import {
  IconHome,
  IconCompass,
  IconPlane,
  IconSparkles,
  IconShieldCog,
} from '@tabler/icons-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import { useQuery } from '@apollo/client/react';
import { AuthButtons } from '../components/auth/AuthButtons';
import { Footer } from '../components/Footer';
import { GET_ME } from '../graphql/queries';

const NAV_LINKS = [
  { label: 'Home', icon: IconHome, path: '/' },
  { label: 'Explore', icon: IconCompass, path: '/explore' },
  { label: 'My Trips', icon: IconPlane, path: '/trips', protected: true },
  { label: 'Suggest', icon: IconSparkles, path: '/suggest', protected: true },
];

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const [opened, setOpened] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth0();
  const { data: meData } = useQuery(GET_ME, { skip: !isAuthenticated });
  const isAdmin = (meData as any)?.me?.role === 'ADMIN';

  const handleNavigate = (path: string) => {
    navigate(path);
    setOpened(false);
  };

  const visibleLinks = [
    ...NAV_LINKS.filter((link) => !link.protected || isAuthenticated),
    ...(isAdmin ? [{ label: 'Admin', icon: IconShieldCog, path: '/admin', protected: true }] : []),
  ];

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{
        width: 260,
        breakpoint: 'sm',
        collapsed: { desktop: true, mobile: !opened },
      }}
      padding="md"
    >
      {/* ── Header ── */}
      <AppShell.Header
        style={{
          background: 'rgba(26, 27, 30, 0.85)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid rgba(255, 255, 255, 0.06)',
        }}
      >
        <Group h="100%" px="md" justify="space-between">
          {/* Left: Logo + Burger */}
          <Group gap="sm">
            <Burger
              opened={opened}
              onClick={() => setOpened(!opened)}
              hiddenFrom="sm"
              size="sm"
            />
            <Group
              gap={6}
              style={{ cursor: 'pointer' }}
              onClick={() => handleNavigate('/')}
            >
              <img src="/logo.png" alt="Gnovia" style={{ height: 28 }} />
            </Group>
          </Group>

          {/* Center: Desktop Nav Links */}
          <Group gap={4} visibleFrom="sm">
            {visibleLinks.map((link) => (
              <Box
                key={link.path}
                component="button"
                onClick={() => handleNavigate(link.path)}
                style={{
                  all: 'unset',
                  cursor: 'pointer',
                  padding: '6px 14px',
                  borderRadius: 'var(--mantine-radius-md)',
                  fontSize: '0.875rem',
                  fontWeight: location.pathname === link.path ? 600 : 400,
                  color: location.pathname === link.path
                    ? 'var(--mantine-color-brand-4)'
                    : 'var(--mantine-color-dimmed)',
                  background: location.pathname === link.path
                    ? 'rgba(155, 89, 229, 0.1)'
                    : 'transparent',
                  transition: 'all 0.2s ease',
                }}
              >
                {link.label}
              </Box>
            ))}
          </Group>

          {/* Right: Theme Toggle + Auth */}
          <Group gap="sm">
            <AuthButtons />
          </Group>
        </Group>
      </AppShell.Header>

      {/* ── Mobile Navbar ── */}
      <AppShell.Navbar
        py="md"
        px="sm"
        style={{
          background: 'rgba(26, 27, 30, 0.95)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <ScrollArea>
          {visibleLinks.map((link) => (
            <NavLink
              key={link.path}
              label={link.label}
              leftSection={<link.icon size={18} />}
              active={location.pathname === link.path}
              onClick={() => handleNavigate(link.path)}
              variant="subtle"
              mb={4}
              style={{ borderRadius: 'var(--mantine-radius-md)' }}
            />
          ))}
          <Divider my="sm" />
          <AuthButtons />
        </ScrollArea>
      </AppShell.Navbar>

      <AppShell.Main style={{ display: 'flex', flexDirection: 'column', minHeight: 'calc(100vh - 60px)' }}>
        <div style={{ flex: 1 }}>
          {children}
        </div>
        <Footer />
      </AppShell.Main>
    </AppShell>
  );
}
