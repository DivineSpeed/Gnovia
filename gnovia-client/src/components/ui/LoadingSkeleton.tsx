import { Skeleton, Stack, Container, Group, SimpleGrid } from '@mantine/core';

/** Full-page card grid skeleton */
export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <Container size="lg" py="xl">
      <Skeleton height={32} width={200} mb="xl" />
      <SimpleGrid cols={{ base: 1, sm: 2, md: 3 }} spacing="lg">
        {Array.from({ length: count }).map((_, i) => (
          <Stack key={i} gap="sm">
            <Skeleton height={180} radius="lg" />
            <Skeleton height={16} width="70%" />
            <Skeleton height={12} width="40%" />
          </Stack>
        ))}
      </SimpleGrid>
    </Container>
  );
}

/** Detail page skeleton */
export function DetailSkeleton() {
  return (
    <Container size="lg" py="xl">
      <Skeleton height={300} radius="lg" mb="xl" />
      <Group mb="md">
        <Skeleton height={28} width={200} />
        <Skeleton height={20} width={100} />
      </Group>
      <Skeleton height={14} mb="sm" />
      <Skeleton height={14} mb="sm" />
      <Skeleton height={14} width="60%" />
    </Container>
  );
}

/** Inline loader skeleton */
export function InlineSkeleton() {
  return (
    <Stack gap="xs">
      <Skeleton height={14} />
      <Skeleton height={14} width="80%" />
      <Skeleton height={14} width="60%" />
    </Stack>
  );
}
