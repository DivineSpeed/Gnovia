import { Card, Image, Text, Group, Badge, Stack, Box } from '@mantine/core';
import { useNavigate } from 'react-router-dom';

interface DestinationCardProps {
  id: string;
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  climate?: string | null;
  avgBudgetPerDay?: number | null;
  country: {
    name: string;
    flagUrl?: string | null;
    riskLevel?: string;
  };
  travelScore?: {
    overall: number;
  } | null;
}

const climateEmoji: Record<string, string> = {
  TROPICAL: '🌴',
  DRY: '🏜️',
  TEMPERATE: '🌤️',
  CONTINENTAL: '❄️',
  POLAR: '🧊',
};

function getScoreColor(score: number): string {
  if (score >= 80) return '#22c55e';
  if (score >= 60) return '#06b6d4';
  if (score >= 40) return '#eab308';
  return '#ef4444';
}

export function DestinationCard({
  id,
  name,
  description,
  imageUrl,
  climate,
  avgBudgetPerDay,
  country,
  travelScore,
}: DestinationCardProps) {
  const navigate = useNavigate();

  return (
    <Card
      padding={0}
      radius="lg"
      className="card-hover"
      onClick={() => navigate(`/destination/${id}`)}
      style={{
        overflow: 'hidden',
        background: 'rgba(26, 26, 46, 0.6)',
        border: '1px solid rgba(255, 255, 255, 0.06)',
        backdropFilter: 'blur(12px)',
      }}
    >
      {/* Image section with overlay */}
      <Box style={{ position: 'relative', overflow: 'hidden' }}>
        <Image
          src={imageUrl || `https://placehold.co/400x220/1a1a2e/9b59e5?text=${encodeURIComponent(name)}`}
          height={200}
          alt={name}
          fallbackSrc={`https://placehold.co/400x220/1a1a2e/9b59e5?text=${encodeURIComponent(name)}`}
          style={{ transition: 'transform 0.4s ease' }}
        />
        {/* Gradient overlay */}
        <Box
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(to top, rgba(10, 10, 18, 0.95) 0%, rgba(10, 10, 18, 0.2) 50%, transparent 100%)',
            pointerEvents: 'none',
          }}
        />

        {/* Score badge - top right */}
        {travelScore && (
          <Box
            style={{
              position: 'absolute',
              top: 12,
              right: 12,
              width: 44,
              height: 44,
              borderRadius: '50%',
              background: 'rgba(10, 10, 18, 0.7)',
              backdropFilter: 'blur(8px)',
              border: `2px solid ${getScoreColor(travelScore.overall)}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: `0 0 12px ${getScoreColor(travelScore.overall)}40`,
            }}
          >
            <Text size="sm" fw={800} c="white">{travelScore.overall}</Text>
          </Box>
        )}

        {/* Name + country overlay - bottom */}
        <Box style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '12px 16px' }}>
          <Text fw={700} size="lg" c="white" lineClamp={1} style={{ textShadow: '0 1px 4px rgba(0,0,0,0.5)' }}>
            {name}
          </Text>
          <Group gap={6} mt={2}>
            {country.flagUrl && (
              <Image src={country.flagUrl} w={16} h={12} radius={2} />
            )}
            <Text size="xs" c="rgba(255,255,255,0.7)">{country.name}</Text>
          </Group>
        </Box>
      </Box>

      {/* Content */}
      <Stack gap="sm" p="md" pt="sm">
        {description && (
          <Text size="sm" c="dimmed" lineClamp={2} lh={1.6}>
            {description}
          </Text>
        )}

        <Group gap={6}>
          {climate && (
            <Badge
              size="sm"
              variant="light"
              color="brand"
              styles={{ root: { textTransform: 'none' } }}
            >
              {climateEmoji[climate] || ''} {climate.charAt(0) + climate.slice(1).toLowerCase()}
            </Badge>
          )}
          {avgBudgetPerDay && (
            <Badge size="sm" variant="light" color="accent" styles={{ root: { textTransform: 'none' } }}>
              ${avgBudgetPerDay}/day
            </Badge>
          )}
          {country.riskLevel && (
            <Badge
              size="sm"
              variant="dot"
              color={
                country.riskLevel === 'LOW' ? 'green' :
                country.riskLevel === 'MODERATE' ? 'yellow' :
                country.riskLevel === 'HIGH' ? 'orange' : 'red'
              }
              styles={{ root: { textTransform: 'none' } }}
            >
              {country.riskLevel.charAt(0) + country.riskLevel.slice(1).toLowerCase()} risk
            </Badge>
          )}
        </Group>
      </Stack>
    </Card>
  );
}
