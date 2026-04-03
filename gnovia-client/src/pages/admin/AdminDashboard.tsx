import { useState } from 'react';
import { useQuery } from '@apollo/client/react';
import {
  Container,
  Title,
  Text,
  Group,
  Stack,
  Tabs,
  Paper,
  Badge,
  Box,
} from '@mantine/core';
import {
  IconMapPin,
  IconActivity,
  IconWorld,
  IconShieldCog,
} from '@tabler/icons-react';
import { GET_DESTINATIONS, GET_COUNTRIES } from '../../graphql/queries';
import { DestinationsAdmin } from './DestinationsAdmin';
import { ActivitiesAdmin } from './ActivitiesAdmin';

function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<string | null>('destinations');

  const { data: destData } = useQuery(GET_DESTINATIONS, {
    variables: { pagination: { first: 1 } },
  });
  const { data: countryData } = useQuery(GET_COUNTRIES, {
    variables: { pagination: { first: 1 } },
  });

  const totalDestinations = (destData as any)?.destinations?.pageInfo?.totalCount || 0;
  const totalCountries = (countryData as any)?.countries?.pageInfo?.totalCount || 0;

  return (
    <Container size="xl" py="xl">
      {/* Header */}
      <Group justify="space-between" mb="xl">
        <Stack gap={4}>
          <Group gap="xs">
            <IconShieldCog size={20} color="#b07ced" />
            <Text size="sm" fw={600} c="brand" tt="uppercase" style={{ letterSpacing: '0.1em' }}>
              Administration
            </Text>
          </Group>
          <Title order={1} fz={{ base: 28, sm: 36 }} fw={800}>Admin Dashboard</Title>
        </Stack>
      </Group>

      {/* Stats */}
      <Group gap="md" mb="xl">
        {[
          { label: 'Destinations', value: totalDestinations, icon: <IconMapPin size={18} />, color: '#b07ced' },
          { label: 'Countries', value: totalCountries, icon: <IconWorld size={18} />, color: '#00b8ff' },
        ].map((stat) => (
          <Paper
            key={stat.label}
            p="md"
            radius="md"
            style={{
              background: 'rgba(26, 26, 46, 0.6)',
              border: '1px solid rgba(255, 255, 255, 0.06)',
              flex: 1,
            }}
          >
            <Group gap="sm">
              <Box
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: '50%',
                  background: `${stat.color}15`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: stat.color,
                }}
              >
                {stat.icon}
              </Box>
              <Stack gap={2}>
                <Text size="xs" c="dimmed">{stat.label}</Text>
                <Text fw={700} size="xl">{stat.value}</Text>
              </Stack>
            </Group>
          </Paper>
        ))}
      </Group>

      {/* Tabs */}
      <Tabs value={activeTab} onChange={setActiveTab} radius="md">
        <Tabs.List mb="lg">
          <Tabs.Tab
            value="destinations"
            leftSection={<IconMapPin size={16} />}
            rightSection={<Badge size="xs" variant="light" color="brand">{totalDestinations}</Badge>}
          >
            Destinations
          </Tabs.Tab>
          <Tabs.Tab
            value="activities"
            leftSection={<IconActivity size={16} />}
          >
            Activities
          </Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="destinations">
          <DestinationsAdmin />
        </Tabs.Panel>

        <Tabs.Panel value="activities">
          <ActivitiesAdmin />
        </Tabs.Panel>
      </Tabs>
    </Container>
  );
}

export default AdminDashboard;
