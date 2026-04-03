import { useState } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  Container,
  Title,
  Text,
  SimpleGrid,
  Group,
  TextInput,
  Select,
  RangeSlider,
  Button,
  Stack,
  Paper,
  Badge,
  Collapse,
  ActionIcon,
} from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { IconSearch, IconFilter, IconSortAscending, IconX } from '@tabler/icons-react';
import { GET_DESTINATIONS } from '../graphql/queries';
import { DestinationCard } from '../components/destinations/DestinationCard';
import { CardGridSkeleton } from '../components/ui/LoadingSkeleton';
import { ErrorState } from '../components/ui/ErrorState';
import { EmptyState } from '../components/ui/EmptyState';

const CLIMATE_OPTIONS = [
  { value: '', label: 'All Climates' },
  { value: 'TROPICAL', label: '🌴 Tropical' },
  { value: 'DRY', label: '🏜️ Dry' },
  { value: 'TEMPERATE', label: '🌤️ Temperate' },
  { value: 'CONTINENTAL', label: '❄️ Continental' },
  { value: 'POLAR', label: '🧊 Polar' },
];

const SORT_OPTIONS = [
  { value: '', label: 'Default' },
  { value: 'NAME_ASC', label: 'Name (A → Z)' },
  { value: 'NAME_DESC', label: 'Name (Z → A)' },
  { value: 'BUDGET_ASC', label: 'Budget (Low → High)' },
  { value: 'BUDGET_DESC', label: 'Budget (High → Low)' },
];

const PAGE_SIZE = 12;

function ExplorePage() {
  const [search, setSearch] = useState('');
  const [climate, setClimate] = useState('');
  const [budgetRange, setBudgetRange] = useState<[number, number]>([0, 500]);
  const [sortValue, setSortValue] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [debouncedSearch] = useDebouncedValue(search, 300);

  const filter: Record<string, unknown> = {};
  if (debouncedSearch) filter.search = debouncedSearch;
  if (climate) filter.climate = climate;
  if (budgetRange[0] > 0) filter.minBudget = budgetRange[0];
  if (budgetRange[1] < 500) filter.maxBudget = budgetRange[1];

  let sort: Record<string, string> | undefined;
  if (sortValue) {
    const [field, direction] = sortValue.split('_');
    sort = { field, direction };
  }

  const { data, loading, error, fetchMore } = useQuery(GET_DESTINATIONS, {
    variables: {
      filter: Object.keys(filter).length > 0 ? filter : undefined,
      pagination: { first: PAGE_SIZE },
      sort,
    },
  });

  const result = data as any;
  const destinations = result?.destinations?.edges || [];
  const pageInfo = result?.destinations?.pageInfo;
  const hasActiveFilters = climate || budgetRange[0] > 0 || budgetRange[1] < 500;

  const handleLoadMore = () => {
    if (pageInfo?.hasNextPage) {
      fetchMore({
        variables: {
          pagination: { first: PAGE_SIZE, after: pageInfo.endCursor },
        },
        updateQuery: (prev: any, { fetchMoreResult }: any) => {
          if (!fetchMoreResult) return prev;
          return {
            destinations: {
              ...fetchMoreResult.destinations,
              edges: [
                ...prev.destinations.edges,
                ...fetchMoreResult.destinations.edges,
              ],
            },
          };
        },
      });
    }
  };

  const clearFilters = () => {
    setSearch('');
    setClimate('');
    setBudgetRange([0, 500]);
    setSortValue('');
  };

  return (
    <Container size="xl" py="xl">
      {/* Header */}
      <Stack gap="md" mb="xl">
        <Stack gap={4}>
          <Text size="sm" fw={600} c="brand" tt="uppercase" style={{ letterSpacing: '0.1em' }}>
            Discover
          </Text>
          <Title order={1} fz={{ base: 28, sm: 36 }} fw={800}>
            Explore Destinations
          </Title>
          <Text c="dimmed" size="sm">
            {pageInfo?.totalCount
              ? `${pageInfo.totalCount} destinations worldwide`
              : 'Discover amazing places to visit'}
          </Text>
        </Stack>

        {/* Search + Filter Controls */}
        <Group gap="sm">
          <TextInput
            placeholder="Search destinations..."
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            style={{ flex: 1 }}
            radius="md"
            size="md"
          />
          <Select
            placeholder="Sort by"
            data={SORT_OPTIONS}
            value={sortValue}
            onChange={(v) => setSortValue(v || '')}
            leftSection={<IconSortAscending size={16} />}
            w={200}
            radius="md"
            size="md"
            clearable
          />
          <ActionIcon
            variant={filtersOpen ? 'filled' : 'light'}
            color="brand"
            size="lg"
            radius="md"
            onClick={() => setFiltersOpen(!filtersOpen)}
            style={{ height: 42, width: 42 }}
          >
            <IconFilter size={18} />
          </ActionIcon>
        </Group>

        {/* Collapsible Filters */}
        <Collapse expanded={filtersOpen}>
          <Paper p="md" radius="md" className="glass">
            <Group align="flex-end" gap="lg">
              <Select
                label="Climate"
                placeholder="All"
                data={CLIMATE_OPTIONS}
                value={climate}
                onChange={(v) => setClimate(v || '')}
                w={180}
                radius="md"
                clearable
              />
              <Stack gap={4} style={{ flex: 1, minWidth: 200 }}>
                <Text size="sm" fw={500}>
                  Budget ($/day): {budgetRange[0]} – {budgetRange[1] >= 500 ? '500+' : budgetRange[1]}
                </Text>
                <RangeSlider
                  min={0}
                  max={500}
                  step={10}
                  value={budgetRange}
                  onChange={setBudgetRange}
                  color="brand"
                  marks={[
                    { value: 0, label: '$0' },
                    { value: 100, label: '$100' },
                    { value: 250, label: '$250' },
                    { value: 500, label: '$500+' },
                  ]}
                  mt="xs"
                  mb="lg"
                />
              </Stack>
              {hasActiveFilters && (
                <Button
                  variant="subtle"
                  color="gray"
                  size="sm"
                  leftSection={<IconX size={14} />}
                  onClick={clearFilters}
                >
                  Clear
                </Button>
              )}
            </Group>
          </Paper>
        </Collapse>

        {/* Active filter badges */}
        {hasActiveFilters && (
          <Group gap="xs">
            {climate && (
              <Badge variant="light" color="brand" rightSection={
                <IconX size={12} style={{ cursor: 'pointer' }} onClick={() => setClimate('')} />
              }>
                {climate}
              </Badge>
            )}
            {(budgetRange[0] > 0 || budgetRange[1] < 500) && (
              <Badge variant="light" color="accent">
                ${budgetRange[0]} – ${budgetRange[1]}/day
              </Badge>
            )}
          </Group>
        )}
      </Stack>

      {/* Results */}
      {loading && destinations.length === 0 ? (
        <CardGridSkeleton count={6} />
      ) : error ? (
        <ErrorState message={error.message} onRetry={() => window.location.reload()} />
      ) : destinations.length === 0 ? (
        <EmptyState
          title="No destinations found"
          message="Try adjusting your filters or search terms."
          action={
            hasActiveFilters ? (
              <Button variant="light" color="brand" onClick={clearFilters}>
                Clear Filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg">
            {destinations.map((edge: any) => (
              <DestinationCard
                key={edge.node.id}
                id={edge.node.id}
                name={edge.node.name}
                description={edge.node.description}
                imageUrl={edge.node.imageUrl}
                climate={edge.node.climate}
                avgBudgetPerDay={edge.node.avgBudgetPerDay}
                country={edge.node.country}
                travelScore={edge.node.travelScore}
              />
            ))}
          </SimpleGrid>

          {/* Load More */}
          {pageInfo?.hasNextPage && (
            <Group justify="center" mt="xl">
              <Button
                variant="light"
                color="brand"
                size="md"
                loading={loading}
                onClick={handleLoadMore}
              >
                Load More ({pageInfo.totalCount - destinations.length} remaining)
              </Button>
            </Group>
          )}
        </>
      )}
    </Container>
  );
}

export default ExplorePage;
