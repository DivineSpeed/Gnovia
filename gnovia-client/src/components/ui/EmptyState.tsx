import { Stack, Text, ThemeIcon, Container } from '@mantine/core';
import { IconMoodEmpty } from '@tabler/icons-react';
import type { ReactNode } from 'react';

interface EmptyStateProps {
  title?: string;
  message?: string;
  icon?: ReactNode;
  action?: ReactNode;
}

export function EmptyState({
  title = 'Nothing here yet',
  message = 'No results found.',
  icon,
  action,
}: EmptyStateProps) {
  return (
    <Container size="xs" py={80}>
      <Stack align="center" gap="md" ta="center">
        {icon || (
          <ThemeIcon size={64} radius="xl" variant="light" color="gray">
            <IconMoodEmpty size={32} />
          </ThemeIcon>
        )}
        <Text fw={600} size="lg">
          {title}
        </Text>
        <Text c="dimmed" size="sm">
          {message}
        </Text>
        {action}
      </Stack>
    </Container>
  );
}
