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
  Image,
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
import { GET_DESTINATIONS, GET_COUNTRIES } from '../../graphql/queries';
import {
  CREATE_DESTINATION,
  UPDATE_DESTINATION,
  DELETE_DESTINATION,
} from '../../graphql/mutations';

const CLIMATE_OPTIONS = [
  { value: 'TROPICAL', label: '🌴 Tropical' },
  { value: 'DRY', label: '🏜️ Dry' },
  { value: 'TEMPERATE', label: '🌤️ Temperate' },
  { value: 'CONTINENTAL', label: '❄️ Continental' },
  { value: 'POLAR', label: '🧊 Polar' },
];

interface DestFormValues {
  name: string;
  countryId: string;
  lat: number | undefined;
  lng: number | undefined;
  description: string;
  imageUrl: string;
  climate: string;
  avgBudgetPerDay: number | undefined;
  bestSeason: string;
}

const EMPTY_FORM: DestFormValues = {
  name: '',
  countryId: '',
  lat: undefined,
  lng: undefined,
  description: '',
  imageUrl: '',
  climate: '',
  avgBudgetPerDay: undefined,
  bestSeason: '',
};

export function DestinationsAdmin() {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data, loading, refetch } = useQuery(GET_DESTINATIONS, {
    variables: {
      filter: search ? { search } : undefined,
      pagination: { first: 100 },
    },
  });

  const { data: countriesData } = useQuery(GET_COUNTRIES, {
    variables: { pagination: { first: 200 } },
  });

  const [createDest, { loading: creating }] = useMutation(CREATE_DESTINATION);
  const [updateDest, { loading: updating }] = useMutation(UPDATE_DESTINATION);
  const [deleteDest, { loading: deleting }] = useMutation(DELETE_DESTINATION);

  const destinations = (data as any)?.destinations?.edges?.map((e: any) => e.node) || [];
  const countries = (countriesData as any)?.countries?.edges?.map((e: any) => e.node) || [];
  const countryOptions = countries.map((c: any) => ({ value: c.id, label: `${c.flagUrl ? '' : ''}${c.name} (${c.code})` }));

  const form = useForm<DestFormValues>({
    initialValues: EMPTY_FORM,
    validate: {
      name: (v) => (!v ? 'Name is required' : null),
      countryId: (v) => (!v ? 'Country is required' : null),
      lat: (v) => (v == null ? 'Latitude is required' : null),
      lng: (v) => (v == null ? 'Longitude is required' : null),
    },
  });

  const openCreate = () => {
    setEditingId(null);
    form.setValues(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (dest: any) => {
    setEditingId(dest.id);
    form.setValues({
      name: dest.name || '',
      countryId: dest.country?.id || '',
      lat: dest.lat,
      lng: dest.lng,
      description: dest.description || '',
      imageUrl: dest.imageUrl || '',
      climate: dest.climate || '',
      avgBudgetPerDay: dest.avgBudgetPerDay,
      bestSeason: dest.bestSeason || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (values: DestFormValues) => {
    const input: Record<string, unknown> = {
      name: values.name,
      countryId: values.countryId,
      lat: values.lat,
      lng: values.lng,
    };
    if (values.description) input.description = values.description;
    if (values.imageUrl) input.imageUrl = values.imageUrl;
    if (values.climate) input.climate = values.climate;
    if (values.avgBudgetPerDay != null) input.avgBudgetPerDay = values.avgBudgetPerDay;
    if (values.bestSeason) input.bestSeason = values.bestSeason;

    try {
      if (editingId) {
        await updateDest({ variables: { id: editingId, input } });
        notifications.show({ title: 'Updated', message: `"${values.name}" updated.`, color: 'brand' });
      } else {
        await createDest({ variables: { input } });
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
      await deleteDest({ variables: { id: deleteId } });
      setDeleteId(null);
      refetch();
      notifications.show({ title: 'Deleted', message: 'Destination removed.', color: 'red' });
    } catch (err: any) {
      notifications.show({ title: 'Error', message: err.message, color: 'red' });
    }
  };

  return (
    <>
      {/* Toolbar */}
      <Group justify="space-between" mb="md">
        <TextInput
          placeholder="Search destinations..."
          leftSection={<IconSearch size={16} />}
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
          style={{ flex: 1, maxWidth: 360 }}
          radius="md"
        />
        <Button
          color="brand"
          leftSection={<IconPlus size={16} />}
          onClick={openCreate}
        >
          Add Destination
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
                <Table.Th>Destination</Table.Th>
                <Table.Th>Country</Table.Th>
                <Table.Th>Climate</Table.Th>
                <Table.Th>Budget/day</Table.Th>
                <Table.Th>Season</Table.Th>
                <Table.Th w={80}>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {loading ? (
                <Table.Tr>
                  <Table.Td colSpan={6}>
                    <Text ta="center" c="dimmed" py="xl">Loading...</Text>
                  </Table.Td>
                </Table.Tr>
              ) : destinations.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={6}>
                    <Text ta="center" c="dimmed" py="xl">No destinations found</Text>
                  </Table.Td>
                </Table.Tr>
              ) : (
                destinations.map((dest: any) => (
                  <Table.Tr key={dest.id}>
                    <Table.Td>
                      <Group gap="sm">
                        <Image
                          src={dest.imageUrl || `https://placehold.co/36x36/1a1a2e/9b59e5?text=${dest.name?.[0]}`}
                          w={36}
                          h={36}
                          radius="md"
                          alt={dest.name}
                        />
                        <Text fw={600} size="sm">{dest.name}</Text>
                      </Group>
                    </Table.Td>
                    <Table.Td>
                      <Group gap={6}>
                        {dest.country?.flagUrl && <Image src={dest.country.flagUrl} w={16} h={12} radius={2} />}
                        <Text size="sm">{dest.country?.name}</Text>
                      </Group>
                    </Table.Td>
                    <Table.Td>
                      {dest.climate ? (
                        <Badge size="sm" variant="light" color="brand" styles={{ root: { textTransform: 'none' } }}>
                          {dest.climate}
                        </Badge>
                      ) : (
                        <Text size="sm" c="dimmed">—</Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      {dest.avgBudgetPerDay ? (
                        <Text size="sm">${dest.avgBudgetPerDay}</Text>
                      ) : (
                        <Text size="sm" c="dimmed">—</Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm">{dest.bestSeason || '—'}</Text>
                    </Table.Td>
                    <Table.Td>
                      <Group gap={4}>
                        <ActionIcon variant="subtle" color="brand" size="sm" onClick={() => openEdit(dest)}>
                          <IconEdit size={14} />
                        </ActionIcon>
                        <ActionIcon variant="subtle" color="red" size="sm" onClick={() => setDeleteId(dest.id)}>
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
        title={editingId ? 'Edit Destination' : 'Add Destination'}
        radius="lg"
        centered
        size="lg"
        overlayProps={{ backgroundOpacity: 0.55, blur: 3 }}
      >
        <form onSubmit={form.onSubmit(handleSubmit)}>
          <Stack gap="md">
            <TextInput label="Name" required placeholder="e.g. Paris" {...form.getInputProps('name')} />
            <Select
              label="Country"
              required
              placeholder="Select country"
              data={countryOptions}
              searchable
              {...form.getInputProps('countryId')}
            />
            <Group grow>
              <NumberInput label="Latitude" required placeholder="48.8566" decimalScale={6} {...form.getInputProps('lat')} />
              <NumberInput label="Longitude" required placeholder="2.3522" decimalScale={6} {...form.getInputProps('lng')} />
            </Group>
            <Textarea label="Description" placeholder="A brief description..." autosize minRows={2} maxRows={4} {...form.getInputProps('description')} />
            <TextInput label="Image URL" placeholder="https://..." {...form.getInputProps('imageUrl')} />
            <Group grow>
              <Select label="Climate" data={CLIMATE_OPTIONS} clearable {...form.getInputProps('climate')} />
              <NumberInput label="Avg Budget/Day ($)" min={0} decimalScale={2} {...form.getInputProps('avgBudgetPerDay')} />
            </Group>
            <TextInput label="Best Season" placeholder="e.g. Spring, Summer" {...form.getInputProps('bestSeason')} />
            <Button type="submit" color="brand" fullWidth loading={creating || updating} mt="sm">
              {editingId ? 'Save Changes' : 'Create Destination'}
            </Button>
          </Stack>
        </form>
      </Modal>

      {/* Delete Modal */}
      <Modal
        opened={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Delete Destination"
        radius="lg"
        centered
        size="sm"
        overlayProps={{ backgroundOpacity: 0.55, blur: 3 }}
      >
        <Stack gap="md">
          <Text size="sm">Are you sure? This will permanently remove this destination and all its associated data.</Text>
          <Group justify="flex-end">
            <Button variant="subtle" onClick={() => setDeleteId(null)}>Cancel</Button>
            <Button color="red" onClick={handleDelete} loading={deleting}>Delete</Button>
          </Group>
        </Stack>
      </Modal>
    </>
  );
}
