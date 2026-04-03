import { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client/react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container,
  Title,
  Text,
  Group,
  Stack,
  Badge,
  Button,
  Image,
  Accordion,
  ActionIcon,
  Paper,
  Modal,
  Select,
  Textarea,
  TextInput,
  Divider,
  Timeline,
} from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import {
  IconArrowLeft,
  IconPlus,
  IconTrash,
  IconCalendar,
  IconCoin,
  IconMapPin,
  IconClock,
  IconX,
} from '@tabler/icons-react';
import { GET_TRIP, GET_DESTINATIONS, GET_DESTINATION_ACTIVITIES } from '../graphql/queries';
import {
  UPDATE_TRIP,
  DELETE_TRIP,
  ADD_TRIP_DESTINATION,
  REMOVE_TRIP_DESTINATION,
  ADD_ITINERARY_DAY,
  REMOVE_ITINERARY_DAY,
  ADD_ITINERARY_ACTIVITY,
  REMOVE_ITINERARY_ACTIVITY,
} from '../graphql/mutations';
import { DetailSkeleton } from '../components/ui/LoadingSkeleton';
import { ErrorState } from '../components/ui/ErrorState';

const statusColors: Record<string, string> = {
  PLANNING: 'blue',
  UPCOMING: 'brand',
  ACTIVE: 'green',
  COMPLETED: 'gray',
  CANCELLED: 'red',
};

const transportIcons: Record<string, string> = {
  FLIGHT: '✈️',
  TRAIN: '🚆',
  BUS: '🚌',
  CAR: '🚗',
  FERRY: '⛴️',
  OTHER: '🚐',
};

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
  });
}

function parseDate(dateStr: string): Date {
  return new Date(dateStr);
}

// Check if two date ranges overlap
function datesOverlap(a1: Date, a2: Date, b1: Date, b2: Date) {
  return a1 <= b2 && b1 <= a2;
}

// Calculate destination cost from activities
function calcDestCost(tripDest: any): number {
  let total = 0;
  for (const day of (tripDest.days || [])) {
    for (const ia of (day.activities || [])) {
      total += ia.activity?.estimatedCost || 0;
    }
  }
  return total;
}

// Calculate total trip cost from all destinations
function calcTripCost(trip: any): number {
  return (trip.destinations || []).reduce((sum: number, d: any) => sum + calcDestCost(d), 0);
}

// Inline activity item for the Add Day modal
interface PendingActivity {
  activityId: string;
  activityName: string;
  startTime: string;
  endTime: string;
}

function TripDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [addDestOpen, setAddDestOpen] = useState(false);
  const [addDayOpen, setAddDayOpen] = useState<string | null>(null); // tripDestinationId
  const [addActivityOpen, setAddActivityOpen] = useState<{ dayId: string; destId: string } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ type: string; id: string; label: string } | null>(null);

  // Pending activities for inline add in "Add Day" modal
  const [pendingActivities, setPendingActivities] = useState<PendingActivity[]>([]);
  const [pendingActivityForm, setPendingActivityForm] = useState({ activityId: '', startTime: '', endTime: '' });

  const { data, loading, error, refetch } = useQuery(GET_TRIP, {
    variables: { id },
    skip: !id,
  });

  const { data: destSearchData } = useQuery(GET_DESTINATIONS, {
    variables: { pagination: { first: 50 } },
  });

  // Get destination ID for the "Add Day" destination
  const addDayDestId = (() => {
    if (!addDayOpen || !data) return null;
    const trip = (data as any)?.trip;
    const td = trip?.destinations?.find((d: any) => d.id === addDayOpen);
    return td?.destination?.id || null;
  })();

  // Also used for standalone "Add Activity" modal
  const activityQueryDestId = addActivityOpen?.destId || addDayDestId;
  const { data: activityData } = useQuery(GET_DESTINATION_ACTIVITIES, {
    variables: { destinationId: activityQueryDestId },
    skip: !activityQueryDestId,
  });

  const [updateTrip] = useMutation(UPDATE_TRIP);
  const [deleteTrip] = useMutation(DELETE_TRIP);
  const [addTripDest, { loading: addingDest }] = useMutation(ADD_TRIP_DESTINATION);
  const [removeTripDest] = useMutation(REMOVE_TRIP_DESTINATION);
  const [addDayMut, { loading: addingDay }] = useMutation(ADD_ITINERARY_DAY);
  const [removeDay] = useMutation(REMOVE_ITINERARY_DAY);
  const [addActivityMut, { loading: addingActivity }] = useMutation(ADD_ITINERARY_ACTIVITY);
  const [removeActivity] = useMutation(REMOVE_ITINERARY_ACTIVITY);

  const trip = (data as any)?.trip;
  const allDestinations = (destSearchData as any)?.destinations?.edges?.map((e: any) => e.node) || [];
  const availableActivities = (activityData as any)?.activities?.edges?.map((e: any) => e.node) || [];

  // Forms
  const destForm = useForm({
    initialValues: {
      destinationId: '',
      arrivalDate: null as Date | null,
      departureDate: null as Date | null,
      transportMode: 'FLIGHT',
    },
    validate: {
      destinationId: (v) => (!v ? 'Select a destination' : null),
      arrivalDate: (v) => (!v ? 'Required' : null),
      departureDate: (v, values) => {
        if (!v) return 'Required';
        if (values.arrivalDate && v < values.arrivalDate) return 'Must be after arrival';
        return null;
      },
    },
  });

  const dayForm = useForm({
    initialValues: { date: null as Date | null, notes: '' },
    validate: { date: (v) => (!v ? 'Date is required' : null) },
  });

  const activityForm = useForm({
    initialValues: { activityId: '', startTime: '', endTime: '', notes: '' },
    validate: { activityId: (v) => (!v ? 'Select an activity' : null) },
  });

  if (loading) return <DetailSkeleton />;
  if (error) return <ErrorState message={error.message} onRetry={() => refetch()} />;
  if (!trip) return <ErrorState message="Trip not found" />;

  const tripStart = trip.startDate ? parseDate(trip.startDate) : undefined;
  const tripEnd = trip.endDate ? parseDate(trip.endDate) : undefined;
  const totalTripCost = calcTripCost(trip);

  // ── Date overlap logic ──
  // Validate destination dates don't overlap with existing
  const validateDestDatesNoOverlap = (arrival: Date, departure: Date): string | null => {
    for (const dest of (trip.destinations || [])) {
      const existStart = parseDate(dest.arrivalDate);
      const existEnd = parseDate(dest.departureDate);
      if (datesOverlap(arrival, departure, existStart, existEnd)) {
        return `Dates overlap with ${dest.destination?.name || 'another destination'} (${formatDate(dest.arrivalDate)} – ${formatDate(dest.departureDate)})`;
      }
    }
    return null;
  };

  const getDestDateRange = (tripDestId: string) => {
    const td = trip.destinations?.find((d: any) => d.id === tripDestId);
    return {
      min: td?.arrivalDate ? parseDate(td.arrivalDate) : undefined,
      max: td?.departureDate ? parseDate(td.departureDate) : undefined,
    };
  };

  // ── Time slot validation ──
  const validateTimeSlot = (startTime: string, endTime: string, existingActivities: PendingActivity[]): string | null => {
    if (!startTime || !endTime) return null;
    if (startTime >= endTime) return 'End time must be after start time';
    for (const ea of existingActivities) {
      if (!ea.startTime || !ea.endTime) continue;
      if (startTime < ea.endTime && endTime > ea.startTime) {
        return `Overlaps with "${ea.activityName}" (${ea.startTime}–${ea.endTime})`;
      }
    }
    return null;
  };

  // ── Handlers ──
  const handleStatusChange = async (status: string) => {
    await updateTrip({ variables: { id, input: { status } } });
    refetch();
    notifications.show({ title: 'Status Updated', message: `Trip is now ${status}`, color: 'brand' });
  };

  const handleAddDestination = async (values: typeof destForm.values) => {
    // Extra overlap check
    if (values.arrivalDate && values.departureDate) {
      const overlapErr = validateDestDatesNoOverlap(
        values.arrivalDate instanceof Date ? values.arrivalDate : parseDate(values.arrivalDate as any),
        values.departureDate instanceof Date ? values.departureDate : parseDate(values.departureDate as any),
      );
      if (overlapErr) {
        notifications.show({ title: 'Date Conflict', message: overlapErr, color: 'red' });
        return;
      }
    }
    try {
      const existingDests = trip.destinations || [];
      await addTripDest({
        variables: {
          tripId: id,
          input: {
            destinationId: values.destinationId,
            arrivalDate: values.arrivalDate instanceof Date ? values.arrivalDate.toISOString() : values.arrivalDate,
            departureDate: values.departureDate instanceof Date ? values.departureDate.toISOString() : values.departureDate,
            order: existingDests.length + 1,
            transportMode: values.transportMode,
          },
        },
      });
      setAddDestOpen(false);
      destForm.reset();
      refetch();
      notifications.show({ title: 'Destination Added', message: 'Added to your trip!', color: 'brand' });
    } catch (err: any) {
      notifications.show({ title: 'Error', message: err.message, color: 'red' });
    }
  };

  const handleAddDayWithActivities = async (tripDestinationId: string) => {
    const tripDest = trip.destinations?.find((d: any) => d.id === tripDestinationId);
    const existingDays = tripDest?.days?.length || 0;
    try {
      // 1. Create the day
      const dayResult = await addDayMut({
        variables: {
          tripDestinationId,
          input: {
            dayNumber: existingDays + 1,
            date: dayForm.values.date instanceof Date ? dayForm.values.date.toISOString() : dayForm.values.date,
            notes: dayForm.values.notes || undefined,
          },
        },
      });

      const newDayId = (dayResult.data as any)?.addItineraryDay?.id;

      // 2. Add pending activities to the day
      if (newDayId && pendingActivities.length > 0) {
        for (const pa of pendingActivities) {
          await addActivityMut({
            variables: {
              itineraryDayId: newDayId,
              input: {
                activityId: pa.activityId,
                startTime: pa.startTime || undefined,
                endTime: pa.endTime || undefined,
              },
            },
          });
        }
      }

      setAddDayOpen(null);
      dayForm.reset();
      setPendingActivities([]);
      setPendingActivityForm({ activityId: '', startTime: '', endTime: '' });
      refetch();
      notifications.show({
        title: 'Day Added',
        message: `Day ${existingDays + 1} created${pendingActivities.length > 0 ? ` with ${pendingActivities.length} activit${pendingActivities.length === 1 ? 'y' : 'ies'}` : ''}`,
        color: 'brand',
      });
    } catch (err: any) {
      notifications.show({ title: 'Error', message: err.message, color: 'red' });
    }
  };

  const handleAddPendingActivity = () => {
    const { activityId, startTime, endTime } = pendingActivityForm;
    if (!activityId) {
      notifications.show({ title: 'Error', message: 'Select an activity', color: 'red' });
      return;
    }
    // Time slot validation
    const timeErr = validateTimeSlot(startTime, endTime, pendingActivities);
    if (timeErr) {
      notifications.show({ title: 'Time Conflict', message: timeErr, color: 'red' });
      return;
    }
    const act = availableActivities.find((a: any) => a.id === activityId);
    setPendingActivities([...pendingActivities, {
      activityId,
      activityName: act?.name || 'Activity',
      startTime,
      endTime,
    }]);
    setPendingActivityForm({ activityId: '', startTime: '', endTime: '' });
  };

  const handleAddActivity = async () => {
    if (!addActivityOpen) return;
    // Time slot validation against existing activities on that day
    const tripDest = trip.destinations?.find((d: any) =>
      d.days?.some((day: any) => day.id === addActivityOpen.dayId)
    );
    const day = tripDest?.days?.find((d: any) => d.id === addActivityOpen.dayId);
    const existingSlots: PendingActivity[] = (day?.activities || []).map((ia: any) => ({
      activityId: ia.activity?.id,
      activityName: ia.activity?.name,
      startTime: ia.startTime || '',
      endTime: ia.endTime || '',
    }));

    if (activityForm.values.startTime && activityForm.values.endTime) {
      const timeErr = validateTimeSlot(activityForm.values.startTime, activityForm.values.endTime, existingSlots);
      if (timeErr) {
        notifications.show({ title: 'Time Conflict', message: timeErr, color: 'red' });
        return;
      }
    }

    try {
      await addActivityMut({
        variables: {
          itineraryDayId: addActivityOpen.dayId,
          input: {
            activityId: activityForm.values.activityId,
            startTime: activityForm.values.startTime || undefined,
            endTime: activityForm.values.endTime || undefined,
            notes: activityForm.values.notes || undefined,
          },
        },
      });
      setAddActivityOpen(null);
      activityForm.reset();
      refetch();
      notifications.show({ title: 'Activity Added', message: 'Activity scheduled!', color: 'brand' });
    } catch (err: any) {
      notifications.show({ title: 'Error', message: err.message, color: 'red' });
    }
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    try {
      if (deleteConfirm.type === 'trip') {
        await deleteTrip({ variables: { id: deleteConfirm.id } });
        navigate('/trips');
        notifications.show({ title: 'Trip Deleted', message: 'Trip removed.', color: 'red' });
      } else if (deleteConfirm.type === 'destination') {
        await removeTripDest({ variables: { id: deleteConfirm.id } });
        refetch();
        notifications.show({ title: 'Removed', message: 'Destination removed from trip.', color: 'red' });
      } else if (deleteConfirm.type === 'day') {
        await removeDay({ variables: { id: deleteConfirm.id } });
        refetch();
      } else if (deleteConfirm.type === 'activity') {
        await removeActivity({ variables: { id: deleteConfirm.id } });
        refetch();
      }
      setDeleteConfirm(null);
    } catch (err: any) {
      notifications.show({ title: 'Error', message: err.message, color: 'red' });
    }
  };

  // Select data
  const destSelectData = allDestinations.map((d: any) => ({
    value: d.id,
    label: `${d.name} (${d.country?.name || ''})`,
  }));

  const activitySelectData = availableActivities.map((a: any) => ({
    value: a.id,
    label: `${a.name} (${a.type}${a.estimatedCost ? ` · $${a.estimatedCost}` : ''}${a.duration ? ` · ${a.duration}min` : ''})`,
  }));

  return (
    <Container size="lg" py="xl">
      {/* Back */}
      <Group mb="md">
        <ActionIcon variant="subtle" color="gray" onClick={() => navigate('/trips')}>
          <IconArrowLeft size={20} />
        </ActionIcon>
        <Text size="sm" c="dimmed">Back to Trips</Text>
      </Group>

      {/* Trip Header */}
      <Paper p="xl" radius="lg" className="glass" mb="xl">
        <Group justify="space-between" align="flex-start">
          <Stack gap="xs">
            <Title order={1} fz={{ base: 24, sm: 32 }}>{trip.name}</Title>
            <Group gap="sm">
              <Badge color={statusColors[trip.status]} variant="filled" size="lg">
                {trip.status}
              </Badge>
              <Group gap={4}>
                <IconCalendar size={14} color="var(--mantine-color-dimmed)" />
                <Text size="sm" c="dimmed">
                  {formatDate(trip.startDate)} – {formatDate(trip.endDate)}
                </Text>
              </Group>
              {trip.totalBudget && (
                <Group gap={4}>
                  <IconCoin size={14} color="var(--mantine-color-dimmed)" />
                  <Text size="sm" c="dimmed">Budget: {trip.currency} {trip.totalBudget.toLocaleString()}</Text>
                </Group>
              )}
            </Group>
            {trip.notes && <Text size="sm" c="dimmed" mt="xs">{trip.notes}</Text>}
          </Stack>

          <Stack align="flex-end" gap="xs">
            <Group>
              <Select
                placeholder="Change Status"
                data={['PLANNING', 'UPCOMING', 'ACTIVE', 'COMPLETED', 'CANCELLED']}
                value={trip.status}
                onChange={(v) => v && handleStatusChange(v)}
                size="xs"
                w={150}
              />
              <ActionIcon
                variant="subtle"
                color="red"
                onClick={() => setDeleteConfirm({ type: 'trip', id: trip.id, label: trip.name })}
              >
                <IconTrash size={18} />
              </ActionIcon>
            </Group>
            {/* Total Trip Cost */}
            {totalTripCost > 0 && (
              <Badge variant="filled" color="brand" size="lg">
                Total Cost: ${totalTripCost.toFixed(2)}
              </Badge>
            )}
          </Stack>
        </Group>
      </Paper>

      {/* Destinations */}
      <Group justify="space-between" mb="md">
        <Title order={2} fz={22}>
          Destinations ({trip.destinations?.length || 0})
        </Title>
        <Button
          variant="light" color="brand" size="sm"
          leftSection={<IconPlus size={16} />}
          onClick={() => setAddDestOpen(true)}
        >
          Add Destination
        </Button>
      </Group>

      {trip.destinations?.length === 0 ? (
        <Paper p="xl" radius="lg" className="glass" ta="center" mb="xl">
          <Stack align="center" gap="sm">
            <IconMapPin size={32} color="var(--mantine-color-dimmed)" />
            <Text c="dimmed">No destinations added yet</Text>
            <Button variant="light" color="brand" size="sm" onClick={() => setAddDestOpen(true)}>
              Add Your First Destination
            </Button>
          </Stack>
        </Paper>
      ) : (
        <Accordion variant="separated" radius="lg" mb="xl">
          {trip.destinations
            ?.slice()
            .sort((a: any, b: any) => a.order - b.order)
            .map((tripDest: any) => {
              const dest = tripDest.destination;
              const destCost = calcDestCost(tripDest);

              return (
                <Accordion.Item key={tripDest.id} value={tripDest.id}>
                  <Accordion.Control>
                    <Group justify="space-between" pr="md">
                      <Group gap="sm">
                        <Text size="lg">{transportIcons[tripDest.transportMode] || '📍'}</Text>
                        <Stack gap={2}>
                          <Group gap="xs">
                            <Text fw={600}>{dest?.name || 'Unknown'}</Text>
                            {dest?.country?.flagUrl && (
                              <Image src={dest.country.flagUrl} w={16} h={12} radius={2} />
                            )}
                          </Group>
                          <Text size="xs" c="dimmed">
                            {formatDate(tripDest.arrivalDate)} → {formatDate(tripDest.departureDate)}
                          </Text>
                        </Stack>
                      </Group>
                      {destCost > 0 && (
                        <Badge variant="light" color="accent" size="sm">
                          ${destCost.toFixed(2)}
                        </Badge>
                      )}
                    </Group>
                  </Accordion.Control>
                  <Accordion.Panel>
                    <Stack gap="md">
                      {/* Itinerary Days */}
                      {tripDest.days?.length > 0 ? (
                        <Timeline active={-1} bulletSize={24} lineWidth={2}>
                          {tripDest.days
                            .slice()
                            .sort((a: any, b: any) => a.dayNumber - b.dayNumber)
                            .map((day: any) => (
                              <Timeline.Item
                                key={day.id}
                                bullet={<Text size="xs" fw={700}>{day.dayNumber}</Text>}
                                title={
                                  <Group justify="space-between">
                                    <Text fw={600} size="sm">Day {day.dayNumber} — {formatDate(day.date)}</Text>
                                    <Group gap={4}>
                                      <ActionIcon variant="subtle" color="brand" size="xs"
                                        onClick={() => setAddActivityOpen({ dayId: day.id, destId: dest?.id })}
                                      >
                                        <IconPlus size={12} />
                                      </ActionIcon>
                                      <ActionIcon variant="subtle" color="red" size="xs"
                                        onClick={() => setDeleteConfirm({ type: 'day', id: day.id, label: `Day ${day.dayNumber}` })}
                                      >
                                        <IconX size={12} />
                                      </ActionIcon>
                                    </Group>
                                  </Group>
                                }
                              >
                                {day.notes && <Text size="xs" c="dimmed" mb="xs">{day.notes}</Text>}

                                {day.activities?.length > 0 ? (
                                  <Stack gap={4} mt="xs">
                                    {day.activities.map((ia: any) => (
                                      <Paper key={ia.id} p="xs" radius="md" className="glass">
                                        <Group justify="space-between">
                                          <Group gap="xs">
                                            <IconClock size={12} />
                                            {ia.startTime && (
                                              <Text size="xs" fw={500}>
                                                {ia.startTime}{ia.endTime ? ` – ${ia.endTime}` : ''}
                                              </Text>
                                            )}
                                            <Text size="xs">{ia.activity?.name}</Text>
                                            <Badge size="xs" variant="light" color="dimmed">{ia.activity?.type}</Badge>
                                            {ia.activity?.estimatedCost > 0 && (
                                              <Badge size="xs" variant="light" color="accent">${ia.activity.estimatedCost}</Badge>
                                            )}
                                          </Group>
                                          <Group gap={4}>
                                            <Badge size="xs" variant="light" color={ia.status === 'CONFIRMED' ? 'green' : 'gray'}>
                                              {ia.status}
                                            </Badge>
                                            <ActionIcon variant="subtle" color="red" size="xs"
                                              onClick={() => setDeleteConfirm({ type: 'activity', id: ia.id, label: ia.activity?.name })}
                                            >
                                              <IconX size={10} />
                                            </ActionIcon>
                                          </Group>
                                        </Group>
                                      </Paper>
                                    ))}
                                  </Stack>
                                ) : (
                                  <Text size="xs" c="dimmed" mt="xs" fs="italic">
                                    No activities yet — click + to add one
                                  </Text>
                                )}
                              </Timeline.Item>
                            ))}
                        </Timeline>
                      ) : (
                        <Text size="sm" c="dimmed" ta="center" py="sm">
                          No itinerary days yet — add a day to start planning
                        </Text>
                      )}

                      <Divider />

                      <Group justify="space-between">
                        <Button variant="subtle" size="xs" leftSection={<IconPlus size={14} />}
                          onClick={() => { setAddDayOpen(tripDest.id); setPendingActivities([]); }}
                        >
                          Add Day
                        </Button>
                        <Button variant="subtle" color="red" size="xs" leftSection={<IconTrash size={14} />}
                          onClick={() => setDeleteConfirm({ type: 'destination', id: tripDest.id, label: dest?.name })}
                        >
                          Remove Destination
                        </Button>
                      </Group>
                    </Stack>
                  </Accordion.Panel>
                </Accordion.Item>
              );
            })}
        </Accordion>
      )}

      {/* ── Add Destination Modal ── */}
      <Modal
        opened={addDestOpen}
        onClose={() => { setAddDestOpen(false); destForm.reset(); }}
        title="Add Destination to Trip"
        radius="lg" centered size="md"
        overlayProps={{ backgroundOpacity: 0.55, blur: 3 }}
      >
        <form onSubmit={destForm.onSubmit(handleAddDestination)}>
          <Stack gap="md">
            <Select
              label="Destination"
              placeholder="Search destinations..."
              data={destSelectData}
              searchable required
              {...destForm.getInputProps('destinationId')}
            />
            <Group grow>
              <DatePickerInput
                label="Arrival"
                placeholder="Arrival date"
                required
                minDate={tripStart}
                maxDate={tripEnd}
                {...destForm.getInputProps('arrivalDate')}
              />
              <DatePickerInput
                label="Departure"
                placeholder="Departure date"
                required
                minDate={destForm.values.arrivalDate || tripStart}
                maxDate={tripEnd}
                {...destForm.getInputProps('departureDate')}
              />
            </Group>
            {/* Overlap warning */}
            {destForm.values.arrivalDate && destForm.values.departureDate && (() => {
              const err = validateDestDatesNoOverlap(
                destForm.values.arrivalDate instanceof Date ? destForm.values.arrivalDate : parseDate(destForm.values.arrivalDate as any),
                destForm.values.departureDate instanceof Date ? destForm.values.departureDate : parseDate(destForm.values.departureDate as any),
              );
              return err ? <Text size="xs" c="red">{err}</Text> : null;
            })()}
            <Select
              label="Transport Mode"
              data={[
                { value: 'FLIGHT', label: '✈️ Flight' },
                { value: 'TRAIN', label: '🚆 Train' },
                { value: 'BUS', label: '🚌 Bus' },
                { value: 'CAR', label: '🚗 Car' },
                { value: 'FERRY', label: '⛴️ Ferry' },
                { value: 'OTHER', label: '🚐 Other' },
              ]}
              {...destForm.getInputProps('transportMode')}
            />
            <Button type="submit" variant="filled" color="brand"
              fullWidth loading={addingDest}
            >
              Add to Trip
            </Button>
          </Stack>
        </form>
      </Modal>

      {/* ── Add Day Modal (with inline activities) ── */}
      <Modal
        opened={!!addDayOpen}
        onClose={() => { setAddDayOpen(null); dayForm.reset(); setPendingActivities([]); }}
        title="Add Itinerary Day"
        radius="lg" centered size="lg"
        overlayProps={{ backgroundOpacity: 0.55, blur: 3 }}
      >
        {(() => {
          const range = addDayOpen ? getDestDateRange(addDayOpen) : { min: undefined, max: undefined };
          return (
            <form onSubmit={dayForm.onSubmit(() => { if (addDayOpen) handleAddDayWithActivities(addDayOpen); })}>
              <Stack gap="md">
                <Group grow>
                  <DatePickerInput
                    label="Date"
                    placeholder="Pick a date"
                    required
                    minDate={range.min}
                    maxDate={range.max}
                    {...dayForm.getInputProps('date')}
                  />
                </Group>
                <Textarea
                  label="Notes (optional)"
                  placeholder="Any plans or notes for this day..."
                  autosize minRows={2}
                  {...dayForm.getInputProps('notes')}
                />

                <Divider label="Activities (optional)" labelPosition="center" />

                {/* Pending activities list */}
                {pendingActivities.length > 0 && (
                  <Stack gap={4}>
                    {pendingActivities.map((pa, idx) => (
                      <Paper key={idx} p="xs" radius="md" className="glass">
                        <Group justify="space-between">
                          <Group gap="xs">
                            <IconClock size={12} />
                            {pa.startTime && (
                              <Text size="xs" fw={500}>{pa.startTime}{pa.endTime ? ` – ${pa.endTime}` : ''}</Text>
                            )}
                            <Text size="xs">{pa.activityName}</Text>
                          </Group>
                          <ActionIcon variant="subtle" color="red" size="xs"
                            onClick={() => setPendingActivities(pendingActivities.filter((_, i) => i !== idx))}
                          >
                            <IconX size={10} />
                          </ActionIcon>
                        </Group>
                      </Paper>
                    ))}
                  </Stack>
                )}

                {/* Add activity inline */}
                <Paper p="sm" radius="md" style={{ background: 'rgba(255,255,255,0.03)' }}>
                  <Stack gap="xs">
                    <Select
                      label="Activity"
                      placeholder="Search activities..."
                      data={activitySelectData}
                      searchable
                      value={pendingActivityForm.activityId}
                      onChange={(v) => setPendingActivityForm({ ...pendingActivityForm, activityId: v || '' })}
                      size="sm"
                    />
                    <Group grow>
                      <TextInput
                        label="Start"
                        placeholder="09:00"
                        size="sm"
                        value={pendingActivityForm.startTime}
                        onChange={(e) => setPendingActivityForm({ ...pendingActivityForm, startTime: e.currentTarget.value })}
                      />
                      <TextInput
                        label="End"
                        placeholder="12:00"
                        size="sm"
                        value={pendingActivityForm.endTime}
                        onChange={(e) => setPendingActivityForm({ ...pendingActivityForm, endTime: e.currentTarget.value })}
                      />
                    </Group>
                    <Button variant="light" color="brand" size="xs"
                      leftSection={<IconPlus size={12} />}
                      onClick={handleAddPendingActivity}
                      disabled={!pendingActivityForm.activityId}
                    >
                      Add Activity to Day
                    </Button>
                  </Stack>
                </Paper>

                <Button type="submit" variant="filled" color="brand"
                  fullWidth loading={addingDay}
                >
                  {pendingActivities.length > 0
                    ? `Create Day with ${pendingActivities.length} Activit${pendingActivities.length === 1 ? 'y' : 'ies'}`
                    : 'Create Day'
                  }
                </Button>
              </Stack>
            </form>
          );
        })()}
      </Modal>

      {/* ── Add Activity to Existing Day Modal ── */}
      <Modal
        opened={!!addActivityOpen}
        onClose={() => { setAddActivityOpen(null); activityForm.reset(); }}
        title="Add Activity"
        radius="lg" centered size="md"
        overlayProps={{ backgroundOpacity: 0.55, blur: 3 }}
      >
        <form onSubmit={activityForm.onSubmit(handleAddActivity)}>
          <Stack gap="md">
            <Select
              label="Activity"
              placeholder="Search activities..."
              data={activitySelectData}
              searchable required
              {...activityForm.getInputProps('activityId')}
            />
            <Group grow>
              <TextInput label="Start Time" placeholder="e.g. 09:00" {...activityForm.getInputProps('startTime')} />
              <TextInput label="End Time" placeholder="e.g. 12:00" {...activityForm.getInputProps('endTime')} />
            </Group>
            <Textarea label="Notes (optional)" placeholder="Any details..." autosize minRows={2}
              {...activityForm.getInputProps('notes')}
            />
            <Button type="submit" variant="filled" color="brand"
              fullWidth loading={addingActivity}
            >
              Add Activity
            </Button>
          </Stack>
        </form>
      </Modal>

      {/* ── Delete Confirmation Modal ── */}
      <Modal
        opened={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        title={`Delete ${deleteConfirm?.type || ''}`}
        radius="lg" centered size="sm"
        overlayProps={{ backgroundOpacity: 0.55, blur: 3 }}
      >
        <Stack gap="md">
          <Text size="sm">
            Are you sure you want to delete <strong>{deleteConfirm?.label}</strong>?
            {deleteConfirm?.type === 'trip' && ' This will remove all destinations and itineraries.'}
            {deleteConfirm?.type === 'destination' && ' This will also remove all itinerary days and activities.'}
          </Text>
          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
            <Button color="red" onClick={handleDelete}>Delete</Button>
          </Group>
        </Stack>
      </Modal>
    </Container>
  );
}

export default TripDetailPage;
