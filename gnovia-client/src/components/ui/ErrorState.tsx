import { Stack, Text, ThemeIcon, Button, Container } from '@mantine/core';
import { IconAlertTriangle } from '@tabler/icons-react';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ message = 'Something went wrong', onRetry }: ErrorStateProps) {
  return (
    <Container size="xs" py={80}>
      <Stack align="center" gap="md" ta="center">
        <ThemeIcon size={64} radius="xl" variant="light" color="red">
          <IconAlertTriangle size={32} />
        </ThemeIcon>
        <Text fw={600} size="lg">
          Oops!
        </Text>
        <Text c="dimmed" size="sm">
          {message}
        </Text>
        {onRetry && (
          <Button variant="light" color="brand" onClick={onRetry} mt="sm">
            Try Again
          </Button>
        )}
      </Stack>
    </Container>
  );
}
