import { useRef, useEffect, useState } from 'react';
import GlobeGL from 'globe.gl';
import { Box, Paper, Text, Badge, Group, Stack } from '@mantine/core';

export interface MarkerData {
  lat: number;
  lng: number;
  name: string;
  country?: string;
  climate?: string;
  score?: number;
  budget?: string;
  highlight?: string;
}

interface GlobeProps {
  width?: number;
  height?: number;
  markers: MarkerData[];
}

function getScoreColor(score: number): string {
  if (score >= 80) return '#22c55e';
  if (score >= 60) return '#06b6d4';
  if (score >= 40) return '#eab308';
  return '#ef4444';
}

export function Globe({ width = 650, height = 650, markers }: GlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<any>(null);
  const [tooltip, setTooltip] = useState<MarkerData | null>(null);
  const tooltipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const data = markers;

  // Create pin with built-in hover events
  const createPin = (d: MarkerData) => {
    const wrapper = document.createElement('div');
    wrapper.style.cssText = 'display:flex;flex-direction:column;align-items:center;cursor:pointer;transition:transform 0.2s ease;pointer-events:auto;';

    const pin = document.createElement('div');
    pin.style.cssText = 'filter: drop-shadow(0 2px 4px rgba(155, 89, 229, 0.5));';
    pin.innerHTML = `
      <svg viewBox="0 0 24 32" width="20" height="26" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="pg${d.lat.toFixed(0)}${d.lng.toFixed(0)}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style="stop-color:#b07ced"/>
            <stop offset="100%" style="stop-color:#9b59e5"/>
          </linearGradient>
        </defs>
        <path d="M12 0C5.373 0 0 5.373 0 12c0 9 12 20 12 20s12-11 12-20C24 5.373 18.627 0 12 0z"
              fill="url(#pg${d.lat.toFixed(0)}${d.lng.toFixed(0)})"
              stroke="rgba(255,255,255,0.4)" stroke-width="0.8"/>
        <circle cx="12" cy="11" r="4" fill="white" opacity="0.9"/>
      </svg>
    `;

    const label = document.createElement('div');
    label.style.cssText = `
      margin-top:1px;padding:1px 5px;border-radius:3px;
      background:rgba(10,10,18,0.75);backdrop-filter:blur(4px);
      font-size:9px;font-weight:600;color:white;white-space:nowrap;
      font-family:Inter,sans-serif;
    `;
    label.textContent = d.name;

    wrapper.appendChild(pin);
    wrapper.appendChild(label);

    // Direct event listeners on each pin
    wrapper.addEventListener('mouseenter', () => {
      if (tooltipTimerRef.current) clearTimeout(tooltipTimerRef.current);
      setTooltip(d);
    });
    wrapper.addEventListener('mouseleave', () => {
      tooltipTimerRef.current = setTimeout(() => setTooltip(null), 200);
    });
    wrapper.addEventListener('click', (e) => {
      e.stopPropagation();
      setTooltip(d);
    });

    return wrapper;
  };

  useEffect(() => {
    if (!containerRef.current) return;

    containerRef.current.innerHTML = '';

    const globe = new GlobeGL(containerRef.current)
      .width(width)
      .height(height)
      .backgroundColor('rgba(0,0,0,0)')
      .globeImageUrl('//unpkg.com/three-globe/example/img/earth-night.jpg')
      .atmosphereColor('#9b59e5')
      .atmosphereAltitude(0.2)
      .htmlElementsData(data)
      .htmlLat('lat')
      .htmlLng('lng')
      .htmlElement((d: any) => createPin(d as MarkerData))
      .htmlAltitude(0.015)
      .onGlobeClick(() => setTooltip(null));

    globeRef.current = globe;

    const controls = globe.controls();
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.6;
    controls.enableZoom = false;

    globe.pointOfView({ lat: 20, lng: 10, altitude: 2.0 });

    return () => {
      if (tooltipTimerRef.current) clearTimeout(tooltipTimerRef.current);
      if (globeRef.current) {
        globeRef.current._destructor?.();
      }
    };
  }, [width, height, data.length]);

  return (
    <Box style={{ position: 'relative' }}>
      <div className="globe-glow" style={{
        left: '50%', top: '50%', transform: 'translate(-50%, -50%)',
        width: width * 0.7, height: height * 0.7,
      }} />
      <div
        ref={containerRef}
        style={{
          width,
          height,
          cursor: 'grab',
          position: 'relative',
          zIndex: 1,
        }}
      />

      {/* Tooltip */}
      {tooltip && (
        <Paper
          p="md"
          radius="lg"
          style={{
            position: 'absolute',
            top: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 10,
            background: 'rgba(18, 18, 31, 0.95)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(155, 89, 229, 0.3)',
            boxShadow: '0 12px 40px rgba(0,0,0,0.5), 0 0 20px rgba(155, 89, 229, 0.12)',
            minWidth: 250,
            maxWidth: 300,
            pointerEvents: 'none',
            animation: 'fadeInUp 0.25s ease',
          }}
        >
          <Stack gap={6}>
            <Group justify="space-between" align="flex-start">
              <Stack gap={2}>
                <Text fw={700} size="md" c="white">{tooltip.name}</Text>
                {tooltip.country && <Text size="xs" c="dimmed">{tooltip.country}</Text>}
              </Stack>
              {tooltip.score != null && (
                <Box
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: '50%',
                    background: 'rgba(10, 10, 18, 0.7)',
                    border: `2px solid ${getScoreColor(tooltip.score)}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: `0 0 10px ${getScoreColor(tooltip.score)}40`,
                    flexShrink: 0,
                  }}
                >
                  <Text size="sm" fw={800} c="white">{tooltip.score}</Text>
                </Box>
              )}
            </Group>
            {tooltip.highlight && (
              <Text size="xs" c="rgba(255,255,255,0.7)" lh={1.5} fs="italic">
                "{tooltip.highlight}"
              </Text>
            )}
            <Group gap={6}>
              {tooltip.climate && (
                <Badge size="xs" variant="light" color="brand" styles={{ root: { textTransform: 'none' } }}>
                  {tooltip.climate}
                </Badge>
              )}
              {tooltip.budget && (
                <Badge size="xs" variant="light" color="accent" styles={{ root: { textTransform: 'none' } }}>
                  {tooltip.budget}
                </Badge>
              )}
            </Group>
          </Stack>
        </Paper>
      )}
    </Box>
  );
}
