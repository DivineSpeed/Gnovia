import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Modal, Group, Stack, Text, Badge, Image, Button, RingProgress, Center } from '@mantine/core';
import { useNavigate } from 'react-router-dom';

interface Destination {
  id: string;
  name: string;
  lat: number;
  lng: number;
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

interface DestinationMapProps {
  destinations: Destination[];
}

const riskColors: Record<string, string> = {
  LOW: '#40c057',
  MODERATE: '#fab005',
  HIGH: '#fd7e14',
  CRITICAL: '#fa5252',
};

function getScoreColor(score: number): string {
  if (score >= 80) return 'green';
  if (score >= 60) return 'teal';
  if (score >= 40) return 'yellow';
  return 'red';
}

export function DestinationMap({ destinations }: DestinationMapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const [selectedDest, setSelectedDest] = useState<Destination | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    map.current = new maplibregl.Map({
      container: mapContainer.current,
      style: {
        version: 8,
        name: 'Dark',
        sources: {
          'osm-tiles': {
            type: 'raster',
            tiles: [
              'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
              'https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
              'https://c.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
            ],
            tileSize: 256,
            attribution: '&copy; <a href="https://carto.com/attributions">CARTO</a>',
          },
        },
        layers: [
          {
            id: 'osm-tiles',
            type: 'raster',
            source: 'osm-tiles',
            minzoom: 0,
            maxzoom: 19,
          },
        ],
      },
      center: [20, 30],
      zoom: 2,
      attributionControl: false,
    });

    map.current.addControl(new maplibregl.NavigationControl(), 'top-right');
    map.current.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      'bottom-right',
    );

    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // Update markers when destinations change
  useEffect(() => {
    if (!map.current) return;

    // Remove old markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    destinations.forEach((dest) => {
      if (!dest.lat || !dest.lng) return;

      // Create custom marker element
      const el = document.createElement('div');
      el.style.width = '32px';
      el.style.height = '32px';
      el.style.borderRadius = '50%';
      el.style.border = '3px solid ' + (riskColors[dest.country.riskLevel || 'LOW'] || '#40c057');
      el.style.background = 'rgba(26, 27, 30, 0.9)';
      el.style.display = 'flex';
      el.style.alignItems = 'center';
      el.style.justifyContent = 'center';
      el.style.cursor = 'pointer';
      el.style.transition = 'transform 0.2s ease';
      el.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.4)';

      // Score text
      const score = dest.travelScore?.overall;
      if (score) {
        el.innerHTML = `<span style="color: white; font-size: 11px; font-weight: 700;">${score}</span>`;
      } else {
        el.innerHTML = `<span style="color: white; font-size: 14px;">📍</span>`;
      }

      el.addEventListener('mouseenter', () => {
        el.style.transform = 'scale(1.3)';
        el.style.zIndex = '10';
      });
      el.addEventListener('mouseleave', () => {
        el.style.transform = 'scale(1)';
        el.style.zIndex = '1';
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([dest.lng, dest.lat])
        .addTo(map.current!);

      el.addEventListener('click', () => {
        setSelectedDest(dest);
      });

      markersRef.current.push(marker);
    });
  }, [destinations]);

  return (
    <>
      <div
        ref={mapContainer}
        style={{
          width: '100%',
          height: '450px',
          borderRadius: 'var(--mantine-radius-lg)',
          overflow: 'hidden',
          border: '1px solid rgba(255, 255, 255, 0.06)',
        }}
      />

      {/* Destination Preview Modal */}
      <Modal
        opened={!!selectedDest}
        onClose={() => setSelectedDest(null)}
        title={selectedDest?.name}
        radius="lg"
        centered
        size="md"
        overlayProps={{ backgroundOpacity: 0.55, blur: 3 }}
      >
        {selectedDest && (
          <Stack gap="md">
            <Image
              src={selectedDest.imageUrl || `https://placehold.co/400x200/1a1b1e/20c997?text=${encodeURIComponent(selectedDest.name)}`}
              height={180}
              radius="md"
              alt={selectedDest.name}
            />

            <Group justify="space-between">
              <Group gap="sm">
                {selectedDest.country.flagUrl && (
                  <Image src={selectedDest.country.flagUrl} w={20} h={14} radius={2} />
                )}
                <Text fw={500}>{selectedDest.country.name}</Text>
                <Badge
                  size="sm"
                  variant="dot"
                  color={riskColors[selectedDest.country.riskLevel || 'LOW'] ? 'green' : 'gray'}
                >
                  {selectedDest.country.riskLevel}
                </Badge>
              </Group>

              {selectedDest.travelScore && (
                <RingProgress
                  size={48}
                  thickness={4}
                  roundCaps
                  sections={[{ value: selectedDest.travelScore.overall, color: getScoreColor(selectedDest.travelScore.overall) }]}
                  label={
                    <Center>
                      <Text size="xs" fw={700}>{selectedDest.travelScore.overall}</Text>
                    </Center>
                  }
                />
              )}
            </Group>

            <Group gap="xs">
              {selectedDest.climate && (
                <Badge size="sm" variant="light" color="brand">{selectedDest.climate}</Badge>
              )}
              {selectedDest.avgBudgetPerDay && (
                <Badge size="sm" variant="light" color="accent">${selectedDest.avgBudgetPerDay}/day</Badge>
              )}
            </Group>

            <Button
              variant="gradient"
              gradient={{ from: 'brand', to: 'ocean', deg: 135 }}
              fullWidth
              onClick={() => {
                setSelectedDest(null);
                navigate(`/destination/${selectedDest.id}`);
              }}
            >
              View Details
            </Button>
          </Stack>
        )}
      </Modal>
    </>
  );
}
