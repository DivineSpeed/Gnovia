import { useState } from 'react';
import {
  Modal,
  SimpleGrid,
  Stack,
  Group,
  Text,
  Button,
  Image,
  Paper,
} from '@mantine/core';
import { IconCheck, IconPhoto } from '@tabler/icons-react';

interface CoverPickerProps {
  opened: boolean;
  onClose: () => void;
  onSelect: (url: string) => void;
  loading?: boolean;
}

const COVER_OPTIONS = [
  { url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&h=300&fit=crop', label: 'Beach' },
  { url: 'https://images.unsplash.com/photo-1469474968028-56623f02e42e?w=600&h=300&fit=crop', label: 'Mountains' },
  { url: 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=600&h=300&fit=crop', label: 'Lake' },
  { url: 'https://images.unsplash.com/photo-1483347756197-71ef80e95f73?w=600&h=300&fit=crop', label: 'Northern Lights' },
  { url: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=600&h=300&fit=crop', label: 'Forest' },
  { url: 'https://images.unsplash.com/photo-1473580044384-7ba9967e16a0?w=600&h=300&fit=crop', label: 'Desert' },
  { url: 'https://images.unsplash.com/photo-1418985991508-e47386d96a71?w=600&h=300&fit=crop', label: 'Snow' },
  { url: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?w=600&h=300&fit=crop', label: 'Sunset Valley' },
  { url: 'https://images.unsplash.com/photo-1561571994-3c61c554181a?w=600&h=300&fit=crop', label: 'Tropical' },
  { url: 'https://images.unsplash.com/photo-1505228395891-9a51e7e86bf6?w=600&h=300&fit=crop', label: 'Ocean' },
  { url: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=600&h=300&fit=crop', label: 'Countryside' },
  { url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=600&h=300&fit=crop', label: 'Alpine' },
];

export function CoverPicker({ opened, onClose, onSelect, loading }: CoverPickerProps) {
  const [selectedUrl, setSelectedUrl] = useState<string | null>(null);

  const handleConfirm = () => {
    if (selectedUrl) {
      onSelect(selectedUrl);
      setSelectedUrl(null);
    }
  };

  return (
    <Modal
      opened={opened}
      onClose={() => { onClose(); setSelectedUrl(null); }}
      title={
        <Group gap="xs">
          <IconPhoto size={20} color="#b07ced" />
          <Text fw={700} size="lg">Choose Cover Image</Text>
        </Group>
      }
      radius="lg"
      centered
      size="xl"
      overlayProps={{ backgroundOpacity: 0.55, blur: 3 }}
    >
      <Stack gap="md">
        <SimpleGrid cols={{ base: 2, sm: 3, md: 4 }} spacing="sm">
          {COVER_OPTIONS.map((cover) => (
            <Paper
              key={cover.url}
              p={0}
              radius="md"
              onClick={() => setSelectedUrl(cover.url)}
              style={{
                cursor: 'pointer',
                overflow: 'hidden',
                border: selectedUrl === cover.url
                  ? '2px solid #9b59e5'
                  : '2px solid rgba(255, 255, 255, 0.06)',
                transition: 'all 0.15s ease',
                position: 'relative',
              }}
            >
              <Image
                src={cover.url}
                height={100}
                alt={cover.label}
                style={{
                  opacity: selectedUrl === cover.url ? 1 : 0.7,
                  transition: 'opacity 0.15s ease',
                }}
              />
              <Text
                size="xs"
                fw={600}
                c="white"
                style={{
                  position: 'absolute',
                  bottom: 4,
                  left: 8,
                  textShadow: '0 1px 4px rgba(0,0,0,0.8)',
                }}
              >
                {cover.label}
              </Text>
              {selectedUrl === cover.url && (
                <IconCheck
                  size={20}
                  color="#9b59e5"
                  style={{
                    position: 'absolute',
                    top: 6,
                    right: 6,
                    background: 'rgba(255,255,255,0.9)',
                    borderRadius: '50%',
                    padding: 2,
                  }}
                />
              )}
            </Paper>
          ))}
        </SimpleGrid>

        {/* Confirm */}
        <Group justify="flex-end" pt="sm" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
          <Button
            color="brand"
            leftSection={<IconCheck size={16} />}
            onClick={handleConfirm}
            disabled={!selectedUrl}
            loading={loading}
          >
            Set Cover
          </Button>
        </Group>
      </Stack>
    </Modal>
  );
}
