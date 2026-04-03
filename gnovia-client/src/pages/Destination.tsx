import { useState, useEffect } from 'react';
import { useQuery } from '@apollo/client/react';
import { useMutation } from '@apollo/client/react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import {
  Container,
  Title,
  Text,
  Group,
  Stack,
  Image,
  Badge,
  Card,
  SimpleGrid,
  RingProgress,
  Center,
  Progress,
  Paper,
  Accordion,
  ActionIcon,
  Tooltip,
  Divider,
} from '@mantine/core';
import {
  IconHeart,
  IconHeartFilled,
  IconDroplet,
  IconWind,
  IconTemperature,
  IconCloud,
  IconShieldCheck,
  IconCalendar,
  IconCoin,
  IconSun,
  IconArrowLeft,
  IconClock,
} from '@tabler/icons-react';
import { GET_DESTINATION, GET_ME } from '../graphql/queries';
import { TOGGLE_FAVORITE } from '../graphql/mutations';
import { DetailSkeleton } from '../components/ui/LoadingSkeleton';
import { ErrorState } from '../components/ui/ErrorState';

const climateColors: Record<string, string> = {
  TROPICAL: 'green', DRY: 'yellow', TEMPERATE: 'blue', CONTINENTAL: 'grape', POLAR: 'cyan',
};

const riskColors: Record<string, string> = {
  LOW: 'green', MODERATE: 'yellow', HIGH: 'orange', CRITICAL: 'red',
};

const suitabilityColors: Record<string, string> = {
  GREAT: 'green', GOOD: 'teal', FAIR: 'yellow', POOR: 'red',
};

function getScoreColor(score: number): string {
  if (score >= 80) return 'green';
  if (score >= 60) return 'teal';
  if (score >= 40) return 'yellow';
  return 'red';
}

function DestinationPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth0();

  const { data, loading, error, refetch } = useQuery(GET_DESTINATION, {
    variables: { id },
    skip: !id,
  });

  // Check if destination is in user's favorites
  const { data: meData } = useQuery(GET_ME, {
    skip: !isAuthenticated,
  });

  const [toggleFavorite, { loading: favLoading }] = useMutation(TOGGLE_FAVORITE);
  const [isFavorited, setIsFavorited] = useState(false);

  // Sync favorite state from user's favorites list
  useEffect(() => {
    if (meData && id) {
      const me = (meData as any)?.me;
      const favIds = me?.favorites?.map((f: any) => f.id) || [];
      setIsFavorited(favIds.includes(id));
    }
  }, [meData, id]);

  const dest = (data as any)?.destination;

  if (loading) return <DetailSkeleton />;
  if (error) return <ErrorState message={error.message} onRetry={() => refetch()} />;
  if (!dest) return <ErrorState message="Destination not found" />;

  const weather = dest.weather;
  const score = dest.travelScore;
  const country = dest.country;

  const handleToggleFavorite = async () => {
    if (!isAuthenticated) return;
    const result = await toggleFavorite({ variables: { destinationId: id } });
    const toggled = (result.data as any)?.toggleFavorite?.isFavorited;
    if (typeof toggled === 'boolean') setIsFavorited(toggled);
  };

  return (
    <Container size="lg" py="xl">
      {/* Back button */}
      <Group mb="md">
        <ActionIcon variant="subtle" color="gray" onClick={() => navigate(-1)}>
          <IconArrowLeft size={20} />
        </ActionIcon>
        <Text size="sm" c="dimmed">Back</Text>
      </Group>

      {/* Hero Image */}
      <Card radius="lg" padding={0} mb="xl" style={{ overflow: 'hidden' }}>
        <Image
          src={dest.imageUrl || `https://placehold.co/1200x400/1a1b1e/20c997?text=${encodeURIComponent(dest.name)}`}
          height={350}
          alt={dest.name}
          fallbackSrc={`https://placehold.co/1200x400/1a1b1e/20c997?text=${encodeURIComponent(dest.name)}`}
        />
      </Card>

      {/* Header: Name, Country, Actions */}
      <Group justify="space-between" align="flex-start" mb="xl">
        <Stack gap="xs">
          <Title order={1} fz={{ base: 28, sm: 36 }}>{dest.name}</Title>
          <Group gap="sm">
            {country.flagUrl && <Image src={country.flagUrl} w={24} h={16} radius={2} />}
            <Text size="md" c="dimmed">{country.name}</Text>
            <Badge color={riskColors[country.riskLevel]} variant="light" size="sm">
              Risk: {country.riskLevel}
            </Badge>
            {dest.climate && (
              <Badge color={climateColors[dest.climate] || 'gray'} variant="light" size="sm">
                {dest.climate}
              </Badge>
            )}
          </Group>
        </Stack>
        {isAuthenticated && (
          <Tooltip label="Toggle Favorite">
            <ActionIcon
              variant="subtle"
              color="red"
              size="xl"
              loading={favLoading}
              onClick={handleToggleFavorite}
            >
              {isFavorited ? <IconHeartFilled size={24} /> : <IconHeart size={24} />}
            </ActionIcon>
          </Tooltip>
        )}
      </Group>

      {/* Description */}
      {dest.description && (
        <Text size="md" c="dimmed" lh={1.7} mb="xl">
          {dest.description}
        </Text>
      )}

      {/* Info Badges */}
      <Group gap="sm" mb="xl">
        {dest.avgBudgetPerDay && (
          <Badge leftSection={<IconCoin size={12} />} variant="light" color="accent" size="lg">
            ${dest.avgBudgetPerDay}/day
          </Badge>
        )}
        {dest.bestSeason && (
          <Badge leftSection={<IconCalendar size={12} />} variant="light" color="brand" size="lg">
            Best: {dest.bestSeason}
          </Badge>
        )}
        {dest.timezone && (
          <Badge leftSection={<IconClock size={12} />} variant="light" color="gray" size="lg">
            {dest.timezone}
          </Badge>
        )}
      </Group>

      <Divider mb="xl" />

      {/* Main Grid: Weather + Score */}
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="xl" mb="xl">
        {/* Weather Card */}
        {weather && (
          <Paper p="lg" radius="lg" className="glass">
            <Group justify="space-between" mb="md">
              <Text fw={700} size="lg">Current Weather</Text>
              <Badge color={suitabilityColors[weather.suitability]} variant="filled" size="lg">
                {weather.suitability}
              </Badge>
            </Group>

            <Group gap="xl" mb="lg">
              <Stack align="center" gap={4}>
                <Text fz={48} fw={800} className="gradient-text">
                  {Math.round(weather.temperature)}°
                </Text>
                <Text size="xs" c="dimmed">Feels {Math.round(weather.feelsLike)}°</Text>
              </Stack>
              <Stack gap="xs" style={{ flex: 1 }}>
                <Group gap="xs">
                  <IconCloud size={16} color="var(--mantine-color-dimmed)" />
                  <Text size="sm">{weather.description}</Text>
                </Group>
                <Group gap="xs">
                  <IconDroplet size={16} color="var(--mantine-color-ocean-5)" />
                  <Text size="sm">Humidity: {weather.humidity}%</Text>
                </Group>
                <Group gap="xs">
                  <IconWind size={16} color="var(--mantine-color-dimmed)" />
                  <Text size="sm">Wind: {weather.windSpeed} m/s</Text>
                </Group>
                <Group gap="xs">
                  <IconTemperature size={16} color="var(--mantine-color-dimmed)" />
                  <Text size="sm">Range: {Math.round(weather.tempMin)}° – {Math.round(weather.tempMax)}°</Text>
                </Group>
              </Stack>
            </Group>
          </Paper>
        )}

        {/* Travel Score Card */}
        {score && (
          <Paper p="lg" radius="lg" className="glass">
            <Text fw={700} size="lg" mb="md">Travel Score</Text>

            <Group gap="xl" mb="lg" align="center">
              <RingProgress
                size={120}
                thickness={10}
                roundCaps
                sections={[{ value: score.overall, color: getScoreColor(score.overall) }]}
                label={
                  <Center>
                    <Stack align="center" gap={0}>
                      <Text fz={28} fw={800}>{score.overall}</Text>
                      <Text size="xs" c="dimmed">/100</Text>
                    </Stack>
                  </Center>
                }
              />

              <Stack gap="sm" style={{ flex: 1 }}>
                {[
                  { label: 'Weather', value: score.weatherScore, icon: IconSun, color: 'yellow' },
                  { label: 'Safety', value: score.safetyScore, icon: IconShieldCheck, color: 'green' },
                  { label: 'Season', value: score.seasonScore, icon: IconCalendar, color: 'brand' },
                  { label: 'Budget', value: score.crowdScore, icon: IconCoin, color: 'accent' },
                ].map((item) => (
                  <Group key={item.label} gap="xs">
                    <item.icon size={14} />
                    <Text size="xs" w={60}>{item.label}</Text>
                    <Progress
                      value={item.value || 0}
                      color={item.color}
                      size="sm"
                      style={{ flex: 1 }}
                      radius="xl"
                    />
                    <Text size="xs" fw={600} w={24} ta="right">{item.value || 0}</Text>
                  </Group>
                ))}
              </Stack>
            </Group>

            {/* Reasoning */}
            {score.reasoning?.length > 0 && (
              <Accordion variant="filled" radius="md">
                <Accordion.Item value="reasoning">
                  <Accordion.Control>
                    <Text size="sm" fw={500}>Score Reasoning</Text>
                  </Accordion.Control>
                  <Accordion.Panel>
                    <Stack gap="xs">
                      {score.reasoning.map((r: string, i: number) => (
                        <Text key={i} size="sm" c="dimmed">• {r}</Text>
                      ))}
                    </Stack>
                  </Accordion.Panel>
                </Accordion.Item>
              </Accordion>
            )}
          </Paper>
        )}
      </SimpleGrid>

      {/* Country Info */}
      <Paper p="lg" radius="lg" className="glass" mb="xl">
        <Text fw={700} size="lg" mb="md">Country Info</Text>
        <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="md">
          <Stack gap={4} align="center">
            <Text size="xs" c="dimmed">Region</Text>
            <Text fw={600} size="sm">{country.region || 'N/A'}</Text>
          </Stack>
          <Stack gap={4} align="center">
            <Text size="xs" c="dimmed">Capital</Text>
            <Text fw={600} size="sm">{country.capital || 'N/A'}</Text>
          </Stack>
          <Stack gap={4} align="center">
            <Text size="xs" c="dimmed">Population</Text>
            <Text fw={600} size="sm">{country.population ? country.population.toLocaleString() : 'N/A'}</Text>
          </Stack>
          <Stack gap={4} align="center">
            <Text size="xs" c="dimmed">Risk Level</Text>
            <Badge color={riskColors[country.riskLevel]} variant="filled">{country.riskLevel}</Badge>
          </Stack>
        </SimpleGrid>
      </Paper>

      {/* Activities */}
      {dest.activities?.length > 0 && (
        <>
          <Title order={2} fz={24} mb="md">
            Activities ({dest.activities.length})
          </Title>
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg" mb="xl">
            {dest.activities.map((activity: any) => (
              <Card key={activity.id} padding="md" radius="lg" className="glass">
                {activity.imageUrl && (
                  <Card.Section>
                    <Image src={activity.imageUrl} height={140} alt={activity.name} />
                  </Card.Section>
                )}
                <Stack gap="xs" mt="sm">
                  <Text fw={600} size="md" lineClamp={1}>{activity.name}</Text>
                  {activity.description && (
                    <Text size="sm" c="dimmed" lineClamp={2}>{activity.description}</Text>
                  )}
                  <Group gap="xs">
                    {activity.type && (
                      <Badge size="xs" variant="light" color="brand">{activity.type}</Badge>
                    )}
                    {activity.duration && (
                      <Badge size="xs" variant="light" color="gray" leftSection={<IconClock size={10} />}>
                        {activity.duration}h
                      </Badge>
                    )}
                    {activity.estimatedCost != null && (
                      <Badge size="xs" variant="light" color="accent">
                        ${activity.estimatedCost}
                      </Badge>
                    )}
                  </Group>
                  {activity.categories?.length > 0 && (
                    <Group gap={4}>
                      {activity.categories.map((cat: any) => (
                        <Badge key={cat.id} size="xs" variant="outline" color="gray">
                          {cat.icon} {cat.name}
                        </Badge>
                      ))}
                    </Group>
                  )}
                </Stack>
              </Card>
            ))}
          </SimpleGrid>
        </>
      )}

      {/* Photo Gallery */}
      {dest.photos?.length > 0 && (
        <>
          <Title order={2} fz={24} mb="md">Photos</Title>
          <SimpleGrid cols={{ base: 2, sm: 3, lg: 4 }} spacing="md">
            {dest.photos.map((photo: string, i: number) => (
              <Image
                key={i}
                src={photo}
                radius="lg"
                height={160}
                alt={`${dest.name} photo ${i + 1}`}
              />
            ))}
          </SimpleGrid>
        </>
      )}
    </Container>
  );
}

export default DestinationPage;
