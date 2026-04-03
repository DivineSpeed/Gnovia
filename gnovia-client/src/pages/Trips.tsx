import { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client/react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Title,
  Text,
  Group,
  Stack,
  SimpleGrid,
  Badge,
  Button,
  Modal,
  TextInput,
  NumberInput,
  Select,
  Textarea,
  Image,
  SegmentedControl,
  ActionIcon,
  Menu,
  Paper,
  Box,
} from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import {
  IconPlus,
  IconCalendar,
  IconCoin,
  IconDots,
  IconTrash,
  IconEye,
  IconArrowRight,
  IconPhoto,
} from '@tabler/icons-react';
import { GET_MY_TRIPS } from '../graphql/queries';
import { CREATE_TRIP, DELETE_TRIP, UPDATE_TRIP } from '../graphql/mutations';
import { CardGridSkeleton } from '../components/ui/LoadingSkeleton';
import { ErrorState } from '../components/ui/ErrorState';
import { EmptyState } from '../components/ui/EmptyState';
import { CoverPicker } from '../components/CoverPicker';
import { notifications } from '@mantine/notifications';

const statusColors: Record<string, string> = {
  PLANNING: 'blue',
  UPCOMING: 'brand',
  ACTIVE: 'green',
  COMPLETED: 'gray',
  CANCELLED: 'red',
};

const statusIcons: Record<string, string> = {
  PLANNING: '📝',
  UPCOMING: '🗓️',
  ACTIVE: '✈️',
  COMPLETED: '✅',
  CANCELLED: '❌',
};

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getDaysBetween(start: string, end: string): number {
  const s = new Date(start);
  const e = new Date(end);
  return Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24));
}

function TripsPage() {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [coverPickerTripId, setCoverPickerTripId] = useState<string | null>(null);
  const [savingCover, setSavingCover] = useState(false);

  const { data, loading, error, refetch } = useQuery(GET_MY_TRIPS, {
    variables: {
      filter: statusFilter !== 'ALL' ? { status: statusFilter } : undefined,
      pagination: { first: 50 },
    },
  });

  const [createTrip, { loading: creating }] = useMutation(CREATE_TRIP);
  const [deleteTrip, { loading: deleting }] = useMutation(DELETE_TRIP);
  const [updateTrip] = useMutation(UPDATE_TRIP);

  const result = data as any;
  const trips = result?.myTrips?.edges || [];

  const form = useForm({
    initialValues: {
      name: '',
      startDate: null as Date | null,
      endDate: null as Date | null,
      totalBudget: undefined as number | undefined,
      currency: 'USD',
      notes: '',
    },
    validate: {
      name: (v) => (!v ? 'Trip name is required' : null),
      startDate: (v) => (!v ? 'Start date is required' : null),
      endDate: (v, values) => {
        if (!v) return 'End date is required';
        if (values.startDate && v < values.startDate) return 'End date must be after start';
        return null;
      },
    },
  });

  const handleCreate = async (values: typeof form.values) => {
    try {
      await createTrip({
        variables: {
          input: {
            name: values.name,
            startDate: values.startDate instanceof Date ? values.startDate.toISOString() : values.startDate,
            endDate: values.endDate instanceof Date ? values.endDate.toISOString() : values.endDate,
            totalBudget: values.totalBudget,
            currency: values.currency,
            notes: values.notes || undefined,
          },
        },
      });
      setCreateOpen(false);
      form.reset();
      refetch();
      notifications.show({ title: 'Trip Created!', message: `"${values.name}" is ready for planning.`, color: 'brand' });
    } catch (err: any) {
      notifications.show({ title: 'Error', message: err.message, color: 'red' });
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteTrip({ variables: { id: deleteId } });
      setDeleteId(null);
      refetch();
      notifications.show({ title: 'Trip Deleted', message: 'Trip has been removed.', color: 'red' });
    } catch (err: any) {
      notifications.show({ title: 'Error', message: err.message, color: 'red' });
    }
  };

  const handleCoverSelect = async (url: string) => {
    if (!coverPickerTripId) return;
    setSavingCover(true);
    try {
      await updateTrip({ variables: { id: coverPickerTripId, input: { coverImageUrl: url } } });
      setCoverPickerTripId(null);
      refetch();
      notifications.show({ title: 'Cover Updated', message: 'Trip cover image has been set.', color: 'brand' });
    } catch (err: any) {
      notifications.show({ title: 'Error', message: err.message, color: 'red' });
    } finally {
      setSavingCover(false);
    }
  };

  return (
    <Container size="xl" py="xl">
      {/* Header */}
      <Group justify="space-between" mb="xl">
        <Stack gap={4}>
          <Text size="sm" fw={600} c="brand" tt="uppercase" style={{ letterSpacing: '0.1em' }}>
            Travel Planning
          </Text>
          <Title order={1} fz={{ base: 28, sm: 36 }} fw={800}>My Trips</Title>
          <Text c="dimmed" size="sm">
            Plan and manage your travel adventures
          </Text>
        </Stack>
        <Button
          variant="filled"
          color="brand"
          leftSection={<IconPlus size={18} />}
          onClick={() => setCreateOpen(true)}
        >
          New Trip
        </Button>
      </Group>

      {/* Status Filter */}
      <SegmentedControl
        value={statusFilter}
        onChange={setStatusFilter}
        data={[
          { label: 'All', value: 'ALL' },
          { label: '📝 Planning', value: 'PLANNING' },
          { label: '🗓️ Upcoming', value: 'UPCOMING' },
          { label: '✈️ Active', value: 'ACTIVE' },
          { label: '✅ Completed', value: 'COMPLETED' },
        ]}
        mb="xl"
        radius="md"
        fullWidth
      />

      {/* Trip Grid */}
      {loading ? (
        <CardGridSkeleton count={4} />
      ) : error ? (
        <ErrorState message={error.message} onRetry={() => refetch()} />
      ) : trips.length === 0 ? (
        <EmptyState
          title="No trips yet"
          message="Start planning your next adventure!"
          action={
            <Button
              variant="filled"
              color="brand"
              leftSection={<IconPlus size={16} />}
              onClick={() => setCreateOpen(true)}
            >
              Create Your First Trip
            </Button>
          }
        />
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="lg">
          {trips.map((edge: any) => {
            const trip = edge.node;
            const coverImage = trip.coverImageUrl;
            const days = getDaysBetween(trip.startDate, trip.endDate);

            return (
              <Paper
                key={trip.id}
                p={0}
                radius="lg"
                className="card-hover"
                onClick={() => navigate(`/trip/${trip.id}`)}
                style={{
                  overflow: 'hidden',
                  background: 'rgba(26, 26, 46, 0.6)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  cursor: 'pointer',
                }}
              >
                {/* Cover image with overlay */}
                <Box style={{ position: 'relative', overflow: 'hidden' }}>
                  <Image
                    src={coverImage || `https://placehold.co/400x180/1a1a2e/9b59e5?text=${encodeURIComponent(trip.name)}`}
                    height={170}
                    alt={trip.name}
                    fallbackSrc={`https://placehold.co/400x180/1a1a2e/9b59e5?text=${encodeURIComponent(trip.name)}`}
                  />
                  <Box
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(to top, rgba(10,10,18,0.95) 0%, rgba(10,10,18,0.2) 50%, transparent 100%)',
                      pointerEvents: 'none',
                    }}
                  />

                  {/* Status badge - top left */}
                  <Badge
                    color={statusColors[trip.status]}
                    variant="filled"
                    size="sm"
                    style={{
                      position: 'absolute',
                      top: 12,
                      left: 12,
                      boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
                    }}
                  >
                    {statusIcons[trip.status]} {trip.status}
                  </Badge>

                  {/* Menu - top right */}
                  <Menu shadow="md" width={150} position="bottom-end">
                    <Menu.Target>
                      <ActionIcon
                        variant="filled"
                        color="dark"
                        size="sm"
                        radius="xl"
                        onClick={(e) => e.stopPropagation()}
                        style={{
                          position: 'absolute',
                          top: 12,
                          right: 12,
                          background: 'rgba(10,10,18,0.6)',
                          backdropFilter: 'blur(4px)',
                        }}
                      >
                        <IconDots size={14} />
                      </ActionIcon>
                    </Menu.Target>
                    <Menu.Dropdown onClick={(e) => e.stopPropagation()}>
                      <Menu.Item leftSection={<IconEye size={14} />} onClick={() => navigate(`/trip/${trip.id}`)}>
                        View
                      </Menu.Item>
                      <Menu.Item leftSection={<IconPhoto size={14} />} onClick={() => setCoverPickerTripId(trip.id)}>
                        Set Cover
                      </Menu.Item>
                      <Menu.Divider />
                      <Menu.Item leftSection={<IconTrash size={14} />} color="red" onClick={() => setDeleteId(trip.id)}>
                        Delete
                      </Menu.Item>
                    </Menu.Dropdown>
                  </Menu>

                  {/* Trip name - bottom overlay */}
                  <Box style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '12px 16px' }}>
                    <Text fw={700} size="lg" c="white" lineClamp={1} style={{ textShadow: '0 1px 4px rgba(0,0,0,0.5)' }}>
                      {trip.name}
                    </Text>
                  </Box>
                </Box>

                {/* Card content */}
                <Stack gap="sm" p="md" pt="sm">
                  {/* Date row */}
                  <Group gap="lg">
                    <Group gap={6}>
                      <IconCalendar size={14} color="#b07ced" />
                      <Text size="xs" c="dimmed">
                        {formatDate(trip.startDate)} – {formatDate(trip.endDate)}
                      </Text>
                    </Group>
                    <Badge size="xs" variant="light" color="brand" styles={{ root: { textTransform: 'none' } }}>
                      {days} day{days !== 1 ? 's' : ''}
                    </Badge>
                  </Group>

                  {/* Budget row */}
                  {trip.totalBudget && (
                    <Group gap={6}>
                      <IconCoin size={14} color="#ffc107" />
                      <Text size="sm" fw={600}>
                        {trip.currency} {trip.totalBudget.toLocaleString()}
                      </Text>
                    </Group>
                  )}

                  {/* Action hint */}
                  <Group justify="flex-end" mt={4}>
                    <Group gap={4} style={{ opacity: 0.5 }}>
                      <Text size="xs" c="dimmed">View details</Text>
                      <IconArrowRight size={12} color="var(--mantine-color-dimmed)" />
                    </Group>
                  </Group>
                </Stack>
              </Paper>
            );
          })}
        </SimpleGrid>
      )}

      {/* ── Create Trip Modal ── */}
      <Modal
        opened={createOpen}
        onClose={() => { setCreateOpen(false); form.reset(); }}
        title="Create New Trip"
        radius="lg"
        centered
        size="md"
        overlayProps={{ backgroundOpacity: 0.55, blur: 3 }}
      >
        <form onSubmit={form.onSubmit(handleCreate)}>
          <Stack gap="md">
            <TextInput
              label="Trip Name"
              placeholder="e.g. Southeast Asia 2026"
              required
              {...form.getInputProps('name')}
            />
            <Group grow>
              <DatePickerInput
                label="Start Date"
                placeholder="Pick start date"
                required
                {...form.getInputProps('startDate')}
              />
              <DatePickerInput
                label="End Date"
                placeholder="Pick end date"
                required
                minDate={form.values.startDate || undefined}
                {...form.getInputProps('endDate')}
              />
            </Group>
            <Group grow>
              <NumberInput
                label="Budget"
                placeholder="Total budget"
                min={0}
                decimalScale={2}
                leftSection={<IconCoin size={16} />}
                {...form.getInputProps('totalBudget')}
              />
              <Select
                label="Currency"
                data={['USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF', 'CNY']}
                {...form.getInputProps('currency')}
              />
            </Group>
            <Textarea
              label="Notes"
              placeholder="Any notes about your trip..."
              autosize
              minRows={2}
              maxRows={4}
              {...form.getInputProps('notes')}
            />
            <Button
              type="submit"
              variant="filled"
              color="brand"
              fullWidth
              loading={creating}
              mt="sm"
            >
              Create Trip
            </Button>
          </Stack>
        </form>
      </Modal>

      {/* ── Delete Confirmation Modal ── */}
      <Modal
        opened={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Delete Trip"
        radius="lg"
        centered
        size="sm"
        overlayProps={{ backgroundOpacity: 0.55, blur: 3 }}
      >
        <Stack gap="md">
          <Text size="sm">
            Are you sure you want to delete this trip? This will also remove all
            destinations, itinerary days, and scheduled activities. This action cannot be undone.
          </Text>
          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button color="red" onClick={handleDelete} loading={deleting}>Delete Trip</Button>
          </Group>
        </Stack>
      </Modal>

      {/* ── Cover Picker Modal ── */}
      <CoverPicker
        opened={!!coverPickerTripId}
        onClose={() => setCoverPickerTripId(null)}
        onSelect={handleCoverSelect}
        loading={savingCover}
      />
    </Container>
  );
}

export default TripsPage;
