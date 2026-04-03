import { useQuery } from '@apollo/client/react';
import {
  Container,
  Title,
  Text,
  Button,
  Group,
  Stack,
  SimpleGrid,
  Card,
  Badge,
  Paper,
  Box,
} from '@mantine/core';
import { IconCompass, IconSparkles, IconMapPin, IconWorld, IconMountain, IconUsers } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { GET_DESTINATIONS, GET_COUNTRIES } from '../graphql/queries';
import { DestinationCard } from '../components/destinations/DestinationCard';
import { Globe, type MarkerData } from '../components/Globe';

function HomePage() {
  const navigate = useNavigate();

  // Fetch destinations for globe + featured cards
  const { data: destData } = useQuery(GET_DESTINATIONS, {
    variables: { pagination: { first: 50 } },
  });

  const { data: countryData } = useQuery(GET_COUNTRIES, {
    variables: { pagination: { first: 1 } },
  });

  const destResult = destData as any;
  const countryResult = countryData as any;
  const allEdges = destResult?.destinations?.edges || [];
  const totalDestinations = destResult?.destinations?.pageInfo?.totalCount || 0;
  const totalCountries = countryResult?.countries?.pageInfo?.totalCount || 0;

  // Top 12 by travel score — for the featured cards section
  const destinations = [...allEdges]
    .sort((a: any, b: any) => (b.node.travelScore?.overall || 0) - (a.node.travelScore?.overall || 0))
    .slice(0, 12);

  // All destinations — for the globe markers
  const globeMarkers: MarkerData[] = allEdges.map((edge: any) => {
    const d = edge.node;
    return {
      lat: d.lat,
      lng: d.lng,
      name: d.name,
      country: d.country?.name,
      climate: d.climate,
      score: d.travelScore?.overall,
      budget: d.avgBudgetPerDay ? `$${d.avgBudgetPerDay}/day` : undefined,
      highlight: d.description,
    };
  });

  return (
    <>
      {/* ── Hero Section with Globe ── */}
      <Box
        style={{
          position: 'relative',
          overflow: 'hidden',
          minHeight: '85vh',
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <Container size="xl" style={{ position: 'relative', zIndex: 1 }}>
          <Group
            align="center"
            justify="space-between"
            gap="xl"
            wrap="wrap"
            style={{ minHeight: '70vh' }}
          >
            {/* Left: Text + CTAs */}
            <Stack gap="lg" maw={520} className="fade-in-up">
              <Badge
                size="lg"
                variant="filled"
                color="brand"
                styles={{ root: { textTransform: 'none', fontWeight: 500, letterSpacing: '0.02em' } }}
                className="badge-glow"
              >
                ✨ AI-Powered Travel Planning
              </Badge>

              <Title order={1} fz={{ base: 40, sm: 52, md: 64 }} fw={900} lh={1.05}>
                Explore the world{' '}
                <Text component="span" inherit className="gradient-text">
                  intelligently
                </Text>
              </Title>

              <Text size="lg" c="dimmed" lh={1.7} maw={440}>
                Real-time weather, smart scoring, and personalized AI
                recommendations — plan your perfect trip with Gnovia.
              </Text>

              <Group mt="sm">
                <Button
                  size="lg"
                  variant="filled"
                  color="brand"
                  leftSection={<IconCompass size={20} />}
                  onClick={() => navigate('/explore')}
                  className="glow-pulse"
                  styles={{
                    root: { fontWeight: 600, letterSpacing: '0.01em' },
                  }}
                >
                  Explore Destinations
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  color="brand"
                  leftSection={<IconSparkles size={20} />}
                  onClick={() => navigate('/suggest')}
                  styles={{
                    root: {
                      borderColor: 'rgba(155, 89, 229, 0.3)',
                      color: '#b07ced',
                      fontWeight: 600,
                    },
                  }}
                >
                  Smart Suggest
                </Button>
              </Group>
            </Stack>

            {/* Right: Interactive Globe */}
            <Box
              className="fade-in-up fade-in-up-delay-2"
              style={{
                flex: '0 1 auto',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
              }}
              visibleFrom="md"
            >
              <Globe width={620} height={620} markers={globeMarkers} />
            </Box>
          </Group>
        </Container>
      </Box>

      {/* ── Stats Bar ── */}
      <Container size="lg" pb={60} className="fade-in-up fade-in-up-delay-3">
        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="lg">
          {[
            { icon: IconWorld, value: totalCountries, label: 'Countries', suffix: '+' },
            { icon: IconMountain, value: totalDestinations, label: 'Destinations', suffix: '+' },
            { icon: IconUsers, value: '24/7', label: 'Live Weather Data', suffix: '' },
          ].map((stat) => (
            <Paper key={stat.label} p="xl" radius="lg" className="glass card-hover" ta="center">
              <stat.icon size={24} style={{ color: '#b07ced', marginBottom: 8 }} />
              <Text className="stat-value" mb={4}>
                {stat.value}{stat.suffix}
              </Text>
              <Text size="sm" c="dimmed" fw={500}>
                {stat.label}
              </Text>
            </Paper>
          ))}
        </SimpleGrid>
      </Container>

      {/* ── Section Divider ── */}
      <Container size="lg"><div className="section-divider" /></Container>

      {/* ── Feature Cards ── */}
      <Container size="lg" py={60}>
        <Stack align="center" gap="sm" mb="xl" ta="center">
          <Text size="sm" fw={600} c="brand" tt="uppercase" style={{ letterSpacing: '0.1em' }}>
            Why Gnovia
          </Text>
          <Title order={2} fz={{ base: 24, sm: 32 }} fw={800}>
            Everything you need to{' '}
            <Text component="span" inherit className="gradient-text">plan perfectly</Text>
          </Title>
        </Stack>

        <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="lg">
          {[
            {
              icon: IconMapPin,
              title: 'Live Weather Data',
              description: 'Real-time weather from OpenWeatherMap with automatic suitability scoring for every destination.',
              gradient: { from: '#b07ced', to: '#7c3acd' },
            },
            {
              icon: IconCompass,
              title: 'Travel Score Engine',
              description: 'Weighted 0–100 ratings combining weather, safety, season, and budget into one actionable number.',
              gradient: { from: '#00b8ff', to: '#0076a3' },
            },
            {
              icon: IconSparkles,
              title: 'Smart Suggestions',
              description: 'AI-powered recommendations based on your travel style, budget, and climate preferences.',
              gradient: { from: '#ffc107', to: '#ff8f00' },
            },
          ].map((feature) => (
            <Card key={feature.title} padding="xl" className="glass card-hover" radius="lg">
              <Box
                mb="md"
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 12,
                  background: `linear-gradient(135deg, ${feature.gradient.from}, ${feature.gradient.to})`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <feature.icon size={24} color="white" />
              </Box>
              <Text fw={700} size="lg" mb="xs" c="white">
                {feature.title}
              </Text>
              <Text size="sm" c="dimmed" lh={1.7}>
                {feature.description}
              </Text>
            </Card>
          ))}
        </SimpleGrid>
      </Container>

      {/* ── Section Divider ── */}
      <Container size="lg"><div className="section-divider" /></Container>

      {/* ── Featured Destinations ── */}
      {destinations.length > 0 && (
        <Container size="xl" py={60}>
          <Group justify="space-between" mb="xl">
            <Stack gap={4}>
              <Text size="sm" fw={600} c="brand" tt="uppercase" style={{ letterSpacing: '0.1em' }}>
                Popular Right Now
              </Text>
              <Title order={2} fz={{ base: 24, sm: 30 }} fw={800}>
                Featured Destinations
              </Title>
            </Stack>
            <Button
              variant="subtle"
              color="brand"
              onClick={() => navigate('/explore')}
              styles={{ root: { fontWeight: 600 } }}
            >
              View All →
            </Button>
          </Group>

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
        </Container>
      )}
    </>
  );
}

export default HomePage;
