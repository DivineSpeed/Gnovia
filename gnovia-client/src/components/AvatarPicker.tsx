import { useState, useMemo } from 'react';
import {
  Modal,
  SimpleGrid,
  Stack,
  Group,
  Text,
  Button,
  Avatar,
  Paper,
  Select,
  ActionIcon,
} from '@mantine/core';
import { IconRefresh, IconCheck } from '@tabler/icons-react';

interface AvatarPickerProps {
  opened: boolean;
  onClose: () => void;
  onSelect: (url: string) => void;
  currentUrl?: string;
  loading?: boolean;
}

const STYLES = [
  { value: 'adventurer', label: '🧑 Adventurer' },
  { value: 'avataaars', label: '😎 Avataaars' },
  { value: 'bottts', label: '🤖 Bottts' },
  { value: 'fun-emoji', label: '😄 Fun Emoji' },
  { value: 'lorelei', label: '👤 Lorelei' },
  { value: 'notionists', label: '✏️ Notionists' },
  { value: 'pixel-art', label: '🎮 Pixel Art' },
];

const RANDOM_SEEDS = [
  'Felix', 'Luna', 'Max', 'Zoe', 'Atlas', 'Nova', 'Leo', 'Aria',
  'Kai', 'Ivy', 'Orion', 'Maya', 'Sage', 'Ruby', 'Finn', 'Cleo',
  'Jasper', 'Willow', 'River', 'Storm', 'Echo', 'Blaze', 'Dawn', 'Frost',
];

function generateAvatarUrl(style: string, seed: string): string {
  return `https://api.dicebear.com/9.x/${style}/svg?seed=${encodeURIComponent(seed)}&size=128`;
}

export function AvatarPicker({ opened, onClose, onSelect, currentUrl, loading }: AvatarPickerProps) {
  const [selectedStyle, setSelectedStyle] = useState('adventurer');
  const [seedOffset, setSeedOffset] = useState(0);
  const [selectedUrl, setSelectedUrl] = useState<string | null>(null);

  const seeds = useMemo(
    () => RANDOM_SEEDS.slice(seedOffset, seedOffset + 12).concat(
      seedOffset + 12 > RANDOM_SEEDS.length
        ? RANDOM_SEEDS.slice(0, (seedOffset + 12) - RANDOM_SEEDS.length)
        : []
    ),
    [seedOffset]
  );

  const avatars = useMemo(
    () => seeds.map(seed => ({
      seed,
      url: generateAvatarUrl(selectedStyle, seed),
    })),
    [selectedStyle, seeds]
  );

  const handleShuffle = () => {
    setSeedOffset((prev) => (prev + 12) % RANDOM_SEEDS.length);
  };

  const handleConfirm = () => {
    if (selectedUrl) {
      onSelect(selectedUrl);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Group gap="xs">
          <Text fw={700} size="lg">Choose Your Avatar</Text>
        </Group>
      }
      radius="lg"
      centered
      size="lg"
      overlayProps={{ backgroundOpacity: 0.55, blur: 3 }}
    >
      <Stack gap="md">
        {/* Style selector + shuffle */}
        <Group gap="sm">
          <Select
            label="Avatar Style"
            data={STYLES}
            value={selectedStyle}
            onChange={(v) => {
              setSelectedStyle(v || 'adventurer');
              setSelectedUrl(null);
            }}
            style={{ flex: 1 }}
            styles={{ dropdown: { maxHeight: 200, overflowY: 'auto' } }}
          />
          <ActionIcon
            variant="light"
            color="brand"
            size="lg"
            onClick={handleShuffle}
            mt={24}
            title="Shuffle avatars"
          >
            <IconRefresh size={18} />
          </ActionIcon>
        </Group>

        {/* Avatar grid */}
        <SimpleGrid cols={{ base: 3, sm: 4, md: 6 }} spacing="sm">
          {avatars.map(({ seed, url }) => (
            <Paper
              key={`${selectedStyle}-${seed}`}
              p="xs"
              radius="md"
              onClick={() => setSelectedUrl(url)}
              style={{
                cursor: 'pointer',
                border: selectedUrl === url
                  ? '2px solid #9b59e5'
                  : '2px solid rgba(255, 255, 255, 0.06)',
                background: selectedUrl === url
                  ? 'rgba(155, 89, 229, 0.1)'
                  : 'rgba(255, 255, 255, 0.03)',
                transition: 'all 0.15s ease',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 4,
              }}
            >
              <Avatar src={url} size={56} radius="xl" />
              <Text size="xs" c="dimmed" ta="center" lineClamp={1}>{seed}</Text>
            </Paper>
          ))}
        </SimpleGrid>

        {/* Preview + Confirm */}
        <Group justify="space-between" pt="sm" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.06)' }}>
          <Group gap="sm">
            <Text size="sm" c="dimmed">Preview:</Text>
            <Avatar
              src={selectedUrl || currentUrl}
              size={48}
              radius="xl"
              style={{
                border: '2px solid rgba(155, 89, 229, 0.3)',
              }}
            />
          </Group>
          <Button
            color="brand"
            leftSection={<IconCheck size={16} />}
            onClick={handleConfirm}
            disabled={!selectedUrl}
            loading={loading}
          >
            Set Avatar
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
