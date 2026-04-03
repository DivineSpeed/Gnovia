import { useEffect, useState } from 'react';
import { useQuery, useMutation } from '@apollo/client/react';
import { useAuth0 } from '@auth0/auth0-react';
import {
  Container,
  Title,
  Text,
  Group,
  Stack,
  Avatar,
  Badge,
  Button,
  Paper,
  SimpleGrid,
  Image,
  Select,
  TextInput,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useNavigate } from 'react-router-dom';
import {
  IconHeart,
  IconSettings,
  IconLogout,
  IconEdit,
  IconCheck,
  IconMapPin,
  IconPlane,
  IconCoin,
  IconCloud,
} from '@tabler/icons-react';
import { GET_ME } from '../graphql/queries';
import { UPDATE_PROFILE, UPDATE_PREFERENCES } from '../graphql/mutations';
import { DetailSkeleton } from '../components/ui/LoadingSkeleton';
import { ErrorState } from '../components/ui/ErrorState';
import { AvatarPicker } from '../components/AvatarPicker';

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

const BUDGET_OPTIONS = [
  { value: 'BUDGET', label: '💰 Budget ($0–50/day)' },
  { value: 'MODERATE', label: '💵 Moderate ($50–150/day)' },
  { value: 'LUXURY', label: '💎 Luxury ($150+/day)' },
];

const STYLE_LABELS: Record<string, { label: string; icon: string }> = {
  ADVENTURE: { label: 'Adventure', icon: '🏔️' },
  RELAX: { label: 'Relaxation', icon: '🏖️' },
  CULTURE: { label: 'Cultural', icon: '🏛️' },
  MIXED: { label: 'Mixed', icon: '🎭' },
};

const BUDGET_LABELS: Record<string, { label: string; icon: string }> = {
  BUDGET: { label: '$0–50/day', icon: '💰' },
  MODERATE: { label: '$50–150/day', icon: '💵' },
  LUXURY: { label: '$150+/day', icon: '💎' },
};

const CLIMATE_LABELS: Record<string, { label: string; icon: string }> = {
  TROPICAL: { label: 'Tropical', icon: '🌴' },
  DRY: { label: 'Dry', icon: '🏜️' },
  TEMPERATE: { label: 'Temperate', icon: '🌤️' },
  CONTINENTAL: { label: 'Continental', icon: '❄️' },
  POLAR: { label: 'Polar', icon: '🧊' },
};

function ProfilePage() {
  const { user, logout } = useAuth0();
  const navigate = useNavigate();
  const [editingProfile, setEditingProfile] = useState(false);
  const [editingPrefs, setEditingPrefs] = useState(false);
  const [avatarPickerOpen, setAvatarPickerOpen] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);

  const { data, loading, error, refetch } = useQuery(GET_ME);
  const [updateProfile, { loading: updatingProfile }] = useMutation(UPDATE_PROFILE);
  const [updatePreferences, { loading: updatingPrefs }] = useMutation(UPDATE_PREFERENCES);

  const me = (data as any)?.me;

  const profileForm = useForm({
    initialValues: { displayName: '' },
  });

  const prefsForm = useForm({
    initialValues: { travelStyle: '', budgetRange: '', preferredClimate: '' },
  });

  useEffect(() => {
    if (me && !editingProfile) {
      profileForm.setValues({ displayName: me.displayName || '' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.displayName, editingProfile]);

  useEffect(() => {
    if (me?.preferences && !editingPrefs) {
      prefsForm.setValues({
        travelStyle: me.preferences.travelStyle || '',
        budgetRange: me.preferences.budgetRange || '',
        preferredClimate: me.preferences.preferredClimate || '',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me?.preferences?.travelStyle, me?.preferences?.budgetRange, me?.preferences?.preferredClimate, editingPrefs]);

  const handleUpdateProfile = async (values: typeof profileForm.values) => {
    try {
      await updateProfile({ variables: { input: values } });
      setEditingProfile(false);
      refetch();
      notifications.show({ title: 'Profile Updated', message: 'Your profile has been saved.', color: 'brand' });
    } catch (err: any) {
      notifications.show({ title: 'Error', message: err.message, color: 'red' });
    }
  };

  const handleUpdatePrefs = async (values: typeof prefsForm.values) => {
    try {
      const input: Record<string, unknown> = {};
      if (values.travelStyle) input.travelStyle = values.travelStyle;
      if (values.budgetRange) input.budgetRange = values.budgetRange;
      if (values.preferredClimate) input.preferredClimate = values.preferredClimate;
      await updatePreferences({ variables: { input } });
      setEditingPrefs(false);
      refetch();
      notifications.show({ title: 'Preferences Saved', message: 'Your travel preferences have been updated.', color: 'brand' });
    } catch (err: any) {
      notifications.show({ title: 'Error', message: err.message, color: 'red' });
    }
  };

  if (loading) return <DetailSkeleton />;
  if (error) return <ErrorState message={error.message} onRetry={() => refetch()} />;

  const handleAvatarSelect = async (url: string) => {
    setSavingAvatar(true);
    try {
      await updateProfile({ variables: { input: { avatarUrl: url } } });
      setAvatarPickerOpen(false);
      refetch();
      notifications.show({ title: 'Avatar Updated', message: 'Looking good! 🎉', color: 'brand' });
    } catch (err: any) {
      notifications.show({ title: 'Error', message: err.message, color: 'red' });
    } finally {
      setSavingAvatar(false);
    }
  };

  const styleInfo = STYLE_LABELS[me?.preferences?.travelStyle] || null;
  const budgetInfo = BUDGET_LABELS[me?.preferences?.budgetRange] || null;
  const climateInfo = CLIMATE_LABELS[me?.preferences?.preferredClimate] || null;

  return (
    <Container size="md" py="xl">
      {/* ── Profile Header Card ── */}
      <Paper
        p="xl"
        radius="lg"
        mb="xl"
        style={{
          background: 'rgba(26, 26, 46, 0.6)',
          border: '1px solid rgba(255, 255, 255, 0.06)',
        }}
      >
        <Group gap="lg" align="flex-start">
          <Stack align="center" gap={4}>
            <Avatar
              src={me?.avatarUrl || user?.picture}
              alt={me?.displayName || user?.name}
              size={96}
              radius="xl"
              style={{
                border: '3px solid rgba(155, 89, 229, 0.3)',
                boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
                cursor: 'pointer',
              }}
              onClick={() => setAvatarPickerOpen(true)}
            />
            <Button
              variant="subtle"
              size="xs"
              color="brand"
              onClick={() => setAvatarPickerOpen(true)}
              styles={{ root: { padding: '2px 8px' } }}
            >
              Change
            </Button>
          </Stack>
          <Stack gap={4} style={{ flex: 1 }}>
            {editingProfile ? (
              <form onSubmit={profileForm.onSubmit(handleUpdateProfile)}>
                <Group gap="sm">
                  <TextInput
                    placeholder="Display name"
                    style={{ flex: 1 }}
                    {...profileForm.getInputProps('displayName')}
                  />
                  <Button type="submit" size="sm" color="brand" loading={updatingProfile} leftSection={<IconCheck size={14} />}>
                    Save
                  </Button>
                  <Button variant="subtle" size="sm" onClick={() => setEditingProfile(false)}>
                    Cancel
                  </Button>
                </Group>
              </form>
            ) : (
              <Group gap="sm">
                <Title order={2} fz={24}>{me?.displayName || user?.name || 'Traveler'}</Title>
                <Button variant="subtle" size="xs" color="dimmed" leftSection={<IconEdit size={14} />} onClick={() => setEditingProfile(true)}>
                  Edit
                </Button>
              </Group>
            )}
            <Text size="sm" c="dimmed">{me?.email || user?.email}</Text>
            <Group gap="xs" mt={4}>
              <Badge variant="light" color="brand" size="sm">{me?.role || 'USER'}</Badge>
              {me?.favorites?.length > 0 && (
                <Badge variant="light" color="rose" size="sm" leftSection={<IconHeart size={10} />}>
                  {me.favorites.length} favorite{me.favorites.length !== 1 ? 's' : ''}
                </Badge>
              )}
            </Group>
          </Stack>
          <Button
            variant="subtle"
            color="red"
            size="sm"
            leftSection={<IconLogout size={16} />}
            onClick={() => logout({ logoutParams: { returnTo: window.location.origin } })}
            style={{ alignSelf: 'flex-start' }}
          >
            Log out
          </Button>
        </Group>
      </Paper>

      {/* ── Travel Preferences ── */}
      <Paper
        p="xl"
        radius="lg"
        mb="xl"
        style={{
          background: 'rgba(26, 26, 46, 0.6)',
          border: '1px solid rgba(255, 255, 255, 0.06)',
        }}
      >
        <Group justify="space-between" mb="lg">
          <Group gap="xs">
            <IconSettings size={20} color="#b07ced" />
            <Title order={3} fz={18}>Travel Preferences</Title>
          </Group>
          {!editingPrefs && (
            <Button variant="subtle" size="xs" color="brand" leftSection={<IconEdit size={14} />} onClick={() => setEditingPrefs(true)}>
              Edit
            </Button>
          )}
        </Group>

        {editingPrefs ? (
          <form onSubmit={prefsForm.onSubmit(handleUpdatePrefs)}>
            <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md" mb="md">
              <Select label="Travel Style" data={TRAVEL_STYLE_OPTIONS} clearable {...prefsForm.getInputProps('travelStyle')} />
              <Select label="Budget Range" data={BUDGET_OPTIONS} clearable {...prefsForm.getInputProps('budgetRange')} />
              <Select label="Preferred Climate" data={CLIMATE_OPTIONS} clearable {...prefsForm.getInputProps('preferredClimate')} />
            </SimpleGrid>
            <Group>
              <Button type="submit" color="brand" loading={updatingPrefs} leftSection={<IconCheck size={14} />}>
                Save Preferences
              </Button>
              <Button variant="subtle" onClick={() => setEditingPrefs(false)}>Cancel</Button>
            </Group>
          </form>
        ) : (
          <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md">
            {/* Travel Style */}
            <Paper p="md" radius="md" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.04)' }}>
              <Group gap="xs" mb={6}>
                <IconPlane size={16} color="#b07ced" />
                <Text size="xs" c="dimmed" fw={500}>Travel Style</Text>
              </Group>
              {styleInfo ? (
                <Text fw={700} size="md">{styleInfo.icon} {styleInfo.label}</Text>
              ) : (
                <Text size="sm" c="dimmed" fs="italic">Not set</Text>
              )}
            </Paper>

            {/* Budget */}
            <Paper p="md" radius="md" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.04)' }}>
              <Group gap="xs" mb={6}>
                <IconCoin size={16} color="#ffc107" />
                <Text size="xs" c="dimmed" fw={500}>Budget Range</Text>
              </Group>
              {budgetInfo ? (
                <Text fw={700} size="md">{budgetInfo.icon} {budgetInfo.label}</Text>
              ) : (
                <Text size="sm" c="dimmed" fs="italic">Not set</Text>
              )}
            </Paper>

            {/* Climate */}
            <Paper p="md" radius="md" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.04)' }}>
              <Group gap="xs" mb={6}>
                <IconCloud size={16} color="#00b8ff" />
                <Text size="xs" c="dimmed" fw={500}>Preferred Climate</Text>
              </Group>
              {climateInfo ? (
                <Text fw={700} size="md">{climateInfo.icon} {climateInfo.label}</Text>
              ) : (
                <Text size="sm" c="dimmed" fs="italic">Not set</Text>
              )}
            </Paper>
          </SimpleGrid>
        )}
      </Paper>

      {/* ── Favorite Destinations ── */}
      <Paper
        p="xl"
        radius="lg"
        style={{
          background: 'rgba(26, 26, 46, 0.6)',
          border: '1px solid rgba(255, 255, 255, 0.06)',
        }}
      >
        <Group gap="xs" mb="lg">
          <IconHeart size={20} color="#f06595" />
          <Title order={3} fz={18}>Favorite Destinations</Title>
          {me?.favorites?.length > 0 && (
            <Badge variant="light" color="rose" size="sm" ml="auto">
              {me.favorites.length}
            </Badge>
          )}
        </Group>

        {me?.favorites?.length > 0 ? (
          <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }} spacing="md">
            {me.favorites.map((fav: any) => (
              <Paper
                key={fav.id}
                p="sm"
                radius="md"
                className="card-hover"
                onClick={() => navigate(`/destination/${fav.id}`)}
                style={{
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  cursor: 'pointer',
                }}
              >
                <Group gap="sm">
                  <Image
                    src={fav.imageUrl || `https://placehold.co/64x64/1a1a2e/9b59e5?text=${encodeURIComponent(fav.name)}`}
                    w={64}
                    h={64}
                    radius="md"
                    alt={fav.name}
                    style={{ objectFit: 'cover' }}
                  />
                  <Stack gap={2} style={{ flex: 1 }}>
                    <Text fw={600} size="sm" lineClamp={1}>{fav.name}</Text>
                    <Group gap={4}>
                      {fav.country?.flagUrl && (
                        <Image src={fav.country.flagUrl} w={14} h={10} radius={2} />
                      )}
                      <Text size="xs" c="dimmed">{fav.country?.name}</Text>
                    </Group>
                  </Stack>
                  <IconMapPin size={16} color="#b07ced" style={{ flexShrink: 0 }} />
                </Group>
              </Paper>
            ))}
          </SimpleGrid>
        ) : (
          <Stack align="center" gap="sm" py="xl">
            <IconHeart size={32} color="rgba(255,255,255,0.15)" />
            <Text size="sm" c="dimmed">No favorites yet</Text>
            <Button variant="light" color="brand" size="sm" onClick={() => navigate('/explore')}>
              Explore Destinations
            </Button>
          </Stack>
        )}
      </Paper>

      {/* ── Avatar Picker Modal ── */}
      <AvatarPicker
        opened={avatarPickerOpen}
        onClose={() => setAvatarPickerOpen(false)}
        onSelect={handleAvatarSelect}
        currentUrl={me?.avatarUrl || user?.picture}
        loading={savingAvatar}
      />
    </Container>
  );
}

export default ProfilePage;
