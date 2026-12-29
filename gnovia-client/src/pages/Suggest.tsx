import { useState } from 'react';
import { useQuery } from '@apollo/client/react';
import { useAuth0 } from '@auth0/auth0-react';
import {
  Container,
  Title,
  Text,
  Group,
  Stack,
  Badge,
  Button,
  Select,
  Paper,
  RingProgress,
  Center,
  Image,
  SimpleGrid,
  Box,
} from '@mantine/core';
import {
  IconSparkles,
  IconCoin,
  IconCloud,
  IconPlane,
  IconShieldCheck,
  IconSun,
  IconCalendar,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { GET_SMART_SUGGEST } from '../graphql/queries';
import { CardGridSkeleton } from '../components/ui/LoadingSkeleton';
import { ErrorState } from '../components/ui/ErrorState';

const CLIMATE_OPTIONS = [
  { value: 'TROPICAL', label: '🌴 Tropical' },
  { value: 'DRY', label: '🏜️ Dry' },
  { value: 'TEMPERATE', label: '🌤️ Temperate' },
  { value: 'CONTINENTAL', label: '❄️ Continental' },
  { value: 'POLAR', label: '🧊 Polar' },
];

const TRAVEL_STYLE_OPTIONS = [
  { value: 'ADVENTURE', label: '🏔️ Adventure' },
  { value: 'RELAX', label: '🏖️ Relaxation' },
  { value: 'CULTURE', label: '🏛️ Cultural' },
  { value: 'MIXED', label: '🎭 Mixed' },
];

const BUDGET_RANGE_OPTIONS = [
  { value: 'BUDGET', label: '💰 Budget ($0–50/day)' },
  { value: 'MODERATE', label: '💵 Moderate ($50–150/day)' },
  { value: 'LUXURY', label: '💎 Luxury ($150+/day)' },
];

function getScoreColor(score: number): string {
  if (score >= 80) return '#22c55e';
  if (score >= 60) return '#06b6d4';
  if (score >= 40) return '#eab308';
  return '#ef4444';
}

function getRankBadge(rank: number) {
  if (rank === 1) return { emoji: '🥇', color: '#ffc107', label: '1st' };
  if (rank === 2) return { emoji: '🥈', color: '#c0c0c0', label: '2nd' };
  if (rank === 3) return { emoji: '🥉', color: '#cd7f32', label: '3rd' };
  return { emoji: `#${rank}`, color: '#666', label: `${rank}th` };
}

function SuggestPage() {
  const { isAuthenticated, loginWithRedirect } = useAuth0();
  const navigate = useNavigate();
  const [climate, setClimate] = useState<string | null>(null);
  const [travelStyle, setTravelStyle] = useState<string | null>(null);
  const [budgetRange, setBudgetRange] = useState<string | null>(null);
  const [shouldFetch, setShouldFetch] = useState(false);

  const input: Record<string, unknown> = {};
  if (climate) input.preferredClimate = climate;
  if (travelStyle) input.travelStyle = travelStyle;
  if (budgetRange) input.budgetRange = budgetRange;

  const { data, loading, error, refetch } = useQuery(GET_SMART_SUGGEST, {
    variables: { input: Object.keys(input).length > 0 ? input : undefined },
    skip: !shouldFetch,
  });

  const result = data as any;
  const suggestions = result?.smartSuggest?.suggestions || [];

  const handleSuggest = () => {
    if (!isAuthenticated) {
      loginWithRedirect();
      return;
    }
    setShouldFetch(true);
    if (shouldFetch) refetch();
  };

  return (
    <Container size="lg" py="xl">
      {/* Header */}
      <Stack align="center" gap="md" ta="center" mb="xl">
        <Box
          style={{
            width: 72,
            height: 72,
            borderRadius: '50%',
            background: 'rgba(155, 89, 229, 0.15)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 30px rgba(155, 89, 229, 0.2)',
          }}
        >
          <IconSparkles size={36} color="#b07ced" />
        </Box>
        <Stack gap={4}>
          <Text size="sm" fw={600} c="brand" tt="uppercase" style={{ letterSpacing: '0.1em' }}>
            Personalized
          </Text>
          <Title order={1} fz={{ base: 28, sm: 36 }} fw={800}>
            Smart Suggestions
          </Title>
        </Stack>
        <Text c="dimmed" maw={500} lh={1.6}>
          Get personalized destination recommendations based on your travel preferences,
          weather data, and safety scores.
        </Text>
      </Stack>

      {/* Preference Controls */}
      <Paper
        p="xl"
        radius="lg"
        mb="xl"
        style={{
          background: 'rgba(26, 26, 46, 0.6)',
          border: '1px solid rgba(255, 255, 255, 0.06)',
        }}
      >
        <Group gap="xs" mb="lg">
          <IconPlane size={18} color="#b07ced" />
          <Text fw={600} size="lg">Your Preferences</Text>
        </Group>

        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md" mb="lg">
          <Select
            label="Climate"
            placeholder="Any climate"
            data={CLIMATE_OPTIONS}
            value={climate}
            onChange={setClimate}
            clearable
            radius="md"
            leftSection={<IconCloud size={16} />}
          />
          <Select
            label="Travel Style"
            placeholder="Any style"
            data={TRAVEL_STYLE_OPTIONS}
            value={travelStyle}
            onChange={setTravelStyle}
            clearable
            radius="md"
          />
          <Select
            label="Budget Range"
            placeholder="Any budget"
            data={BUDGET_RANGE_OPTIONS}
            value={budgetRange}
            onChange={setBudgetRange}
            clearable
            leftSection={<IconCoin size={16} />}
            radius="md"
          />
        </SimpleGrid>

        <Button
          variant="filled"
          color="brand"
          size="lg"
          fullWidth
          leftSection={<IconSparkles size={20} />}
          loading={loading}
          onClick={handleSuggest}
        >
          {isAuthenticated ? 'Get Suggestions' : 'Log in to Get Suggestions'}
        </Button>
      </Paper>

      {/* Results */}
      {loading && <CardGridSkeleton count={3} />}
      {error && <ErrorState message={error.message} onRetry={() => refetch()} />}

      {/* Empty state */}
      {shouldFetch && !loading && !error && suggestions.length === 0 && (
        <Paper
          p="xl"
          radius="lg"
          ta="center"
          style={{
            background: 'rgba(26, 26, 46, 0.6)',
            border: '1px solid rgba(255, 255, 255, 0.06)',
          }}
        >
          <Stack align="center" gap="md">
            <Text fz={48}>🔍</Text>
            <Title order={3}>No matches found</Title>
            <Text c="dimmed" maw={400} lh={1.6}>
              We couldn't find destinations matching your preferences.
              Try adjusting your filters.
            </Text>
            <Button
              variant="light"
              color="brand"
              onClick={() => {
                setClimate(null);
                setTravelStyle(null);
                setBudgetRange(null);
                setShouldFetch(false);
              }}
            >
              Reset Preferences
            </Button>
          </Stack>
        </Paper>
      )}

      {/* Suggestion Cards */}
      {suggestions.length > 0 && (
        <Stack gap="lg">
          <Group justify="space-between">
            <Stack gap={4}>
              <Text size="sm" fw={600} c="brand" tt="uppercase" style={{ letterSpacing: '0.1em' }}>
                Results
              </Text>
              <Title order={2} fz={22}>Top Picks for You</Title>
            </Stack>
            <Badge variant="light" color="brand" size="lg">
              {suggestions.length} matches
            </Badge>
          </Group>

          {suggestions.map((s: any) => {
            const dest = s.destination;
            const score = s.score;
            const rankInfo = getRankBadge(s.rank);

            return (
              <Paper
                key={dest.id}
                p={0}
                radius="lg"
                className="card-hover"
                onClick={() => navigate(`/destination/${dest.id}`)}
                style={{
                  overflow: 'hidden',
                  background: 'rgba(26, 26, 46, 0.6)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  cursor: 'pointer',
                }}
              >
                <Group gap={0} wrap="nowrap" align="stretch">
                  {/* Image side */}
                  <Box
                    style={{
                      position: 'relative',
                      width: 220,
                      minHeight: 200,
                      flexShrink: 0,
                      overflow: 'hidden',
                    }}
                    visibleFrom="sm"
                  >
                    <Image
                      src={dest.imageUrl || `https://placehold.co/220x200/1a1a2e/9b59e5?text=${encodeURIComponent(dest.name)}`}
                      h="100%"
                      w="100%"
                      alt={dest.name}
                      style={{ objectFit: 'cover' }}
                    />
                    {/* Rank badge on image */}
                    <Box
                      style={{
                        position: 'absolute',
                        top: 12,
                        left: 12,
                        fontSize: 28,
                        filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))',
                      }}
                    >
                      {rankInfo.emoji}
                    </Box>
                  </Box>

                  {/* Content side */}
                  <Stack gap="sm" p="lg" style={{ flex: 1 }}>
                    <Group gap="sm" align="center">
                      <Text fw={700} size="xl">{dest.name}</Text>
                      {dest.country?.flagUrl && (
                        <Image src={dest.country.flagUrl} w={20} h={14} radius={2} />
                      )}
                      <Text size="sm" c="dimmed">{dest.country?.name}</Text>
                    </Group>

                    {dest.description && (
                      <Text size="sm" c="dimmed" lineClamp={2} lh={1.5}>
                        {dest.description}
                      </Text>
                    )}

                    <Group gap="xs">
                      {dest.climate && (
                        <Badge size="sm" variant="light" color="brand" styles={{ root: { textTransform: 'none' } }}>
                          {dest.climate}
                        </Badge>
                      )}
                      {dest.avgBudgetPerDay && (
                        <Badge size="sm" variant="light" color="accent" styles={{ root: { textTransform: 'none' } }}>
                          ${dest.avgBudgetPerDay}/day
                        </Badge>
                      )}
                      {dest.bestSeason && (
                        <Badge size="sm" variant="light" color="ocean" styles={{ root: { textTransform: 'none' } }}>
                          Best: {dest.bestSeason}
                        </Badge>
                      )}
                      {dest.country?.riskLevel && (
                        <Badge
                          size="sm"
                          variant="light"
                          color={
                            dest.country.riskLevel === 'LOW' ? 'green' :
                            dest.country.riskLevel === 'MODERATE' ? 'yellow' : 'red'
                          }
                          leftSection={<IconShieldCheck size={12} />}
                          styles={{ root: { textTransform: 'none' } }}
                        >
                          {dest.country.riskLevel}
                        </Badge>
                      )}
                    </Group>

                    {/* Reasoning */}
                    <Paper
                      p="sm"
                      radius="md"
                      style={{
                        background: 'rgba(155, 89, 229, 0.06)',
                        border: '1px solid rgba(155, 89, 229, 0.1)',
                      }}
                    >
                      <Text size="xs" fw={600} c="brand" mb={6}>💡 Why this pick</Text>
                      <Stack gap={4}>
                        {(Array.isArray(s.reasoning) ? s.reasoning : [s.reasoning]).map((reason: string, i: number) => (
                          <Group key={i} gap={8} align="flex-start" wrap="nowrap">
                            <Text c="brand" size="xs" mt={2}>•</Text>
                            <Text size="xs" c="dimmed" lh={1.5}>{reason}</Text>
                          </Group>
                        ))}
                      </Stack>
                    </Paper>
                  </Stack>

                  {/* Score panel */}
                  {score && (
                    <Stack
                      align="center"
                      justify="center"
                      gap="sm"
                      px="lg"
                      style={{
                        borderLeft: '1px solid rgba(255, 255, 255, 0.06)',
                        minWidth: 120,
                      }}
                      visibleFrom="md"
                    >
                      <RingProgress
                        size={76}
                        thickness={5}
                        roundCaps
                        sections={[{ value: score.overall, color: getScoreColor(score.overall) }]}
                        label={
                          <Center>
                            <Text fw={800} fz={18}>{score.overall}</Text>
                          </Center>
                        }
                      />
                      <Stack gap={4}>
                        {[
                          { icon: <IconSun size={12} />, label: 'Weather', value: score.weatherScore },
                          { icon: <IconShieldCheck size={12} />, label: 'Safety', value: score.safetyScore },
                          { icon: <IconCalendar size={12} />, label: 'Season', value: score.seasonScore },
                        ].map((item) => (
                          <Group key={item.label} gap={6}>
                            {item.icon}
                            <Text size="xs" c="dimmed">{item.value || 0}</Text>
                          </Group>
                        ))}
                      </Stack>
                    </Stack>
                  )}
                </Group>
              </Paper>
            );
          })}
        </Stack>
      )}
    </Container>
  );
}

export default SuggestPage;
