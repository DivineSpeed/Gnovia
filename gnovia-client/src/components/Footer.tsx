import { Container, Group, Text } from '@mantine/core';

export function Footer() {
  return (
    <footer
      style={{
        borderTop: '1px solid rgba(255, 255, 255, 0.06)',
        background: 'rgba(10, 10, 18, 0.6)',
        marginTop: 'auto',
      }}
    >
      <Container size="xl" py="lg">
        <Group justify="space-between" align="center">
          <img src="/logo.png" alt="Gnovia" style={{ height: 22, opacity: 0.7 }} />
          <Text size="xs" c="dimmed">
            © {new Date().getFullYear()} Gnovia. Travel smarter.
          </Text>
        </Group>
      </Container>
    </footer>
  );
}
