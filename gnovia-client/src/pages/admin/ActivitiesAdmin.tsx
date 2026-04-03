import { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client/react';
import {
  Table,
  Group,
  Text,
  Button,
  Modal,
  TextInput,
  NumberInput,
  Select,
  Textarea,
  Stack,
  ActionIcon,
  Badge,
  Paper,
  Box,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import {
  IconPlus,
  IconEdit,
  IconTrash,
  IconSearch,
} from '@tabler/icons-react';
import { GET_DESTINATIONS } from '../../graphql/queries';
import {
  CREATE_ACTIVITY,
  UPDATE_ACTIVITY,
  DELETE_ACTIVITY,
} from '../../graphql/mutations';

const TYPE_OPTIONS = [
  { value: 'OUTDOOR', label: '🏞️ Outdoor' },
  { value: 'INDOOR', label: '🏠 Indoor' },
  { value: 'BOTH', label: '🔄 Both' },
];

// Query activities with destination info
import { gql } from '@apollo/client';

const GET_ADMIN_ACTIVITIES = gql`
  query GetAdminActivities($filter: ActivityFilter, $pagination: PaginationInput) {
    activities(filter: $filter, pagination: $pagination) {
      edges {
        node {
          id
          name
          type
          duration
          estimatedCost
          rating
          description
          destination { id name }
        }
      }
      pageInfo {
        totalCount
      }
    }
  }
`;

interface ActivityFormValues {
  name: string;
  destinationId: string;
  type: string;
  duration: number | undefined;
  estimatedCost: number | undefined;
  rating: number | undefined;
  description: string;
}

const EMPTY_FORM: ActivityFormValues = {
  name: '',
  destinationId: '',
  type: 'OUTDOOR',
  duration: undefined,
  estimatedCost: undefined,
  rating: undefined,
  description: '',
};

export function ActivitiesAdmin() {
  const [search, setSearch] = useState('');
  const [destFilter, setDestFilter] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const filter: Record<string, unknown> = {};
  if (search) filter.search = search;
  if (destFilter) filter.destinationId = destFilter;

  const { data, loading, refetch } = useQuery(GET_ADMIN_ACTIVITIES, {
    variables: {
      filter: Object.keys(filter).length > 0 ? filter : undefined,
      pagination: { first: 100 },
    },
  });

  const { data: destData } = useQuery(GET_DESTINATIONS, {
    variables: { pagination: { first: 200 } },
  });

  const [createAct, { loading: creating }] = useMutation(CREATE_ACTIVITY);
  const [updateAct, { loading: updating }] = useMutation(UPDATE_ACTIVITY);
  const [deleteAct, { loading: deleting }] = useMutation(DELETE_ACTIVITY);

  const activities = (data as any)?.activities?.edges?.map((e: any) => e.node) || [];
  const destinations = (destData as any)?.destinations?.edges?.map((e: any) => e.node) || [];
  const destOptions = destinations.map((d: any) => ({ value: d.id, label: d.name }));

  const form = useForm<ActivityFormValues>({
    initialValues: EMPTY_FORM,
    validate: {
      name: (v) => (!v ? 'Name is required' : null),
      destinationId: (v) => (!v ? 'Destination is required' : null),
      type: (v) => (!v ? 'Type is required' : null),
    },
  });

  const openCreate = () => {
    setEditingId(null);
    form.setValues(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (act: any) => {
    setEditingId(act.id);
    form.setValues({
      name: act.name || '',
      destinationId: act.destination?.id || '',
      type: act.type || 'OUTDOOR',
      duration: act.duration,
      estimatedCost: act.estimatedCost,
      rating: act.rating,
      description: act.description || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (values: ActivityFormValues) => {
    const input: Record<string, unknown> = {
      name: values.name,
      destinationId: values.destinationId,
      type: values.type,
    };
    if (values.duration != null) input.duration = values.duration;
    if (values.estimatedCost != null) input.estimatedCost = values.estimatedCost;
    if (values.rating != null) input.rating = values.rating;
    if (values.description) input.description = values.description;

    try {
      if (editingId) {
        await updateAct({ variables: { id: editingId, input } });
        notifications.show({ title: 'Updated', message: `"${values.name}" updated.`, color: 'brand' });
      } else {
        await createAct({ variables: { input } });
        notifications.show({ title: 'Created', message: `"${values.name}" added.`, color: 'brand' });
      }
      setModalOpen(false);
      form.reset();
      refetch();
    } catch (err: any) {
      notifications.show({ title: 'Error', message: err.message, color: 'red' });
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteAct({ variables: { id: deleteId } });
      setDeleteId(null);
      refetch();
      notifications.show({ title: 'Deleted', message: 'Activity removed.', color: 'red' });
    } catch (err: any) {
      notifications.show({ title: 'Error', message: err.message, color: 'red' });
    }
  };

  const formatDuration = (mins: number | null) => {
    if (!mins) return '—';
    if (mins < 60) return `${mins}min`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
  };

  return (
    <>
      {/* Toolbar */}
      <Group justify="space-between" mb="md">
        <Group gap="sm" style={{ flex: 1, maxWidth: 500 }}>
          <TextInput
            placeholder="Search activities..."
            leftSection={<IconSearch size={16} />}
            value={search}
            onChange={(e) => setSearch(e.currentTarget.value)}
            style={{ flex: 1 }}
            radius="md"
          />
          <Select
            placeholder="Filter by destination"
            data={destOptions}
            value={destFilter}
            onChange={setDestFilter}
            clearable
            searchable
            style={{ width: 220 }}
            radius="md"
          />
        </Group>
        <Button
          color="brand"
          leftSection={<IconPlus size={16} />}
          onClick={openCreate}
        >
          Add Activity
        </Button>
      </Group>

      {/* Table */}
      <Paper
        radius="lg"
        style={{
          overflow: 'hidden',
          background: 'rgba(26, 26, 46, 0.6)',
          border: '1px solid rgba(255, 255, 255, 0.06)',
        }}
      >
        <Box style={{ overflowX: 'auto' }}>
          <Table highlightOnHover verticalSpacing="sm" horizontalSpacing="md">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Activity</Table.Th>
                <Table.Th>Destination</Table.Th>
                <Table.Th>Type</Table.Th>
                <Table.Th>Duration</Table.Th>
                <Table.Th>Cost</Table.Th>
                <Table.Th>Rating</Table.Th>
                <Table.Th w={80}>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {loading ? (
                <Table.Tr>
                  <Table.Td colSpan={7}>
                    <Text ta="center" c="dimmed" py="xl">Loading...</Text>
                  </Table.Td>
                </Table.Tr>
              ) : activities.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={7}>
                    <Text ta="center" c="dimmed" py="xl">No activities found</Text>
                  </Table.Td>
                </Table.Tr>
              ) : (
                activities.map((act: any) => (
                  <Table.Tr key={act.id}>
                    <Table.Td>
                      <Text fw={600} size="sm">{act.name}</Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm">{act.destination?.name || '—'}</Text>
                    </Table.Td>
                    <Table.Td>
                      <Badge
                        size="sm"
                        variant="light"
                        color={act.type === 'OUTDOOR' ? 'green' : act.type === 'INDOOR' ? 'blue' : 'brand'}
                        styles={{ root: { textTransform: 'none' } }}
                      >
                        {act.type}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm">{formatDuration(act.duration)}</Text>
                    </Table.Td>
                    <Table.Td>
                      {act.estimatedCost != null ? (
                        <Text size="sm">${act.estimatedCost}</Text>
                      ) : (
                        <Text size="sm" c="dimmed">—</Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      {act.rating != null ? (
                        <Text size="sm">⭐ {act.rating}</Text>
                      ) : (
                        <Text size="sm" c="dimmed">—</Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      <Group gap={4}>
                        <ActionIcon variant="subtle" color="brand" size="sm" onClick={() => openEdit(act)}>
                          <IconEdit size={14} />
                        </ActionIcon>
                        <ActionIcon variant="subtle" color="red" size="sm" onClick={() => setDeleteId(act.id)}>
                          <IconTrash size={14} />
                        </ActionIcon>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                ))
              )}
            </Table.Tbody>
          </Table>
        </Box>
      </Paper>

      {/* Create/Edit Modal */}
      <Modal
        opened={modalOpen}
        onClose={() => { setModalOpen(false); form.reset(); }}
        title={editingId ? 'Edit Activity' : 'Add Activity'}
        radius="lg"
        centered
        size="md"
        overlayProps={{ backgroundOpacity: 0.55, blur: 3 }}
      >
        <form onSubmit={form.onSubmit(handleSubmit)}>
          <Stack gap="md">
            <TextInput label="Name" required placeholder="e.g. Eiffel Tower Visit" {...form.getInputProps('name')} />
            <Select
              label="Destination"
              required
              placeholder="Select destination"
              data={destOptions}
              searchable
              {...form.getInputProps('destinationId')}
            />
            <Select label="Type" required data={TYPE_OPTIONS} {...form.getInputProps('type')} />
            <Group grow>
              <NumberInput label="Duration (minutes)" min={0} placeholder="120" {...form.getInputProps('duration')} />
              <NumberInput label="Estimated Cost ($)" min={0} decimalScale={2} placeholder="25.00" {...form.getInputProps('estimatedCost')} />
            </Group>
            <NumberInput label="Rating" min={0} max={5} decimalScale={1} step={0.1} placeholder="4.5" {...form.getInputProps('rating')} />
            <Textarea label="Description" placeholder="What makes this activity special..." autosize minRows={2} maxRows={4} {...form.getInputProps('description')} />
            <Button type="submit" color="brand" fullWidth loading={creating || updating} mt="sm">
              {editingId ? 'Save Changes' : 'Create Activity'}
            </Button>
          </Stack>
        </form>
      </Modal>

      {/* Delete Modal */}
      <Modal
        opened={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Delete Activity"
        radius="lg"
        centered
        size="sm"
        overlayProps={{ backgroundOpacity: 0.55, blur: 3 }}
      >
        <Stack gap="md">
          <Text size="sm">Are you sure? This will permanently remove this activity.</Text>
          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button color="red" onClick={handleDelete} loading={deleting}>Delete</Button>
          </Group>
        </Stack>
      </Modal>
    </>
  );
}
