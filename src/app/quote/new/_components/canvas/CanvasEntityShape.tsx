'use client';

import { Circle, Group, Line, Path, Rect, Shape, Text } from 'react-konva';
import { suggestOperationForLayer } from '@/lib/laser/dxfParser';
import { LIGHTBURN_COLORS } from '@/lib/laser/machineConfig';
import type {
  LayerMapping,
  MarinePanelConfig,
  MaterialSpec,
  NormalizedEntity,
} from '@/lib/laser/types';

const BACKLIGHT_HEX: Record<'red' | 'blue' | 'white', { fill: string; glow: string }> = {
  red: { fill: '#FCA5A5', glow: '#EF4444' },
  blue: { fill: '#BAE6FD', glow: '#0EA5E9' },
  white: { fill: '#FFFFFF', glow: '#F8FAFC' },
};

interface CanvasEntityShapeProps {
  entity: NormalizedEntity;
  layerMapping: LayerMapping;
  material: MaterialSpec;
  isFlagged: boolean;
  isRealistic: boolean;
  isMarine: boolean;
  backlightColor?: MarinePanelConfig['backlightColor'];
  pxPerUnit: number;
  strokeWidthWorld: number;
}

export default function CanvasEntityShape({
  entity,
  layerMapping,
  material,
  isFlagged,
  isRealistic,
  isMarine,
  backlightColor,
  pxPerUnit,
  strokeWidthWorld,
}: CanvasEntityShapeProps) {
  const op = layerMapping[entity.layer] ?? suggestOperationForLayer(entity.layer);
  const backlight = backlightColor ? BACKLIGHT_HEX[backlightColor] : null;

  let stroke = isFlagged ? '#F59E0B' : LIGHTBURN_COLORS[op];
  let fill: string | undefined = undefined;
  const dash: number[] | undefined =
    op === 'ignore' ? [6 / pxPerUnit, 4 / pxPerUnit] : undefined;
  let shadowColor: string | undefined = undefined;
  let shadowBlur = 0;

  if (isRealistic) {
    if (op === 'ignore') return null;
    if (isMarine && entity.id === 'panel_perimeter') {
      fill = material.previewSurfaceHex;
      stroke = isFlagged ? '#F59E0B' : '#52525B';
    } else if (isMarine && (entity.layer === 'CUTOUTS' || entity.layer === 'MOUNTING_HOLES')) {
      fill = '#09090B';
      stroke = isFlagged ? '#F59E0B' : '#3F3F46';
    } else if (op === 'engrave') {
      fill = isMarine && backlight ? backlight.fill : material.previewEngraveHex;
      stroke = fill;
      if (isMarine && backlight) {
        shadowColor = backlight.glow;
        shadowBlur = 12;
      }
    } else if (op === 'cut') {
      stroke = isFlagged ? '#F59E0B' : '#71717A';
    } else {
      stroke = '#38BDF8';
    }
  } else if (op === 'engrave') {
    fill = isFlagged ? '#F59E0B' : LIGHTBURN_COLORS.engrave;
    stroke = fill;
  }

  const effStrokeW = isFlagged ? strokeWidthWorld * 1.9 : strokeWidthWorld;

  switch (entity.type) {
    case 'line':
      return (
        <Line
          points={[entity.x1, entity.y1, entity.x2, entity.y2]}
          stroke={stroke}
          strokeWidth={effStrokeW}
          dash={dash}
          listening={false}
        />
      );
    case 'polyline': {
      const flat: number[] = [];
      for (const p of entity.points) {
        flat.push(p.x, p.y);
      }
      return (
        <Line
          points={flat}
          closed={entity.closed}
          stroke={stroke}
          fill={entity.closed && op === 'engrave' ? fill : undefined}
          strokeWidth={effStrokeW}
          dash={dash}
          listening={false}
        />
      );
    }
    case 'circle':
      return (
        <Circle
          x={entity.cx}
          y={entity.cy}
          radius={entity.r}
          stroke={stroke}
          fill={fill}
          strokeWidth={effStrokeW}
          dash={dash}
          listening={false}
        />
      );
    case 'arc':
      return (
        <Shape
          stroke={stroke}
          strokeWidth={effStrokeW}
          dash={dash}
          listening={false}
          sceneFunc={(ctx, shape) => {
            ctx.beginPath();
            ctx.arc(
              entity.cx,
              entity.cy,
              entity.r,
              entity.startAngleRad,
              entity.endAngleRad,
              entity.ccw
            );
            ctx.strokeShape(shape);
          }}
        />
      );
    case 'rounded_rect':
      return (
        <Rect
          x={entity.x}
          y={entity.y}
          width={entity.width}
          height={entity.height}
          cornerRadius={entity.radius}
          stroke={stroke}
          fill={fill}
          strokeWidth={effStrokeW}
          dash={dash}
          listening={false}
        />
      );
    case 'text': {
      const approxW = Math.max(entity.fontSize * 2, entity.text.length * entity.fontSize * 0.68);
      const textX =
        entity.anchor === 'middle'
          ? entity.x - approxW / 2
          : entity.anchor === 'end'
            ? entity.x - approxW
            : entity.x;
      return (
        <Text
          x={textX}
          y={entity.y - entity.fontSize * 0.88}
          width={approxW}
          text={entity.text}
          fontSize={entity.fontSize}
          fontStyle="bold"
          fontFamily="Roboto, Inter, Arial, sans-serif"
          align={entity.anchor === 'middle' ? 'center' : entity.anchor === 'end' ? 'right' : 'left'}
          fill={fill ?? stroke}
          shadowColor={shadowColor}
          shadowBlur={shadowBlur}
          shadowOpacity={shadowBlur > 0 ? 0.95 : 0}
          listening={false}
        />
      );
    }
    case 'icon': {
      const iconScale = entity.size / entity.viewBoxSize;
      return (
        <Group
          x={entity.x - entity.size / 2}
          y={entity.y - entity.size / 2}
          scaleX={iconScale}
          scaleY={iconScale}
          listening={false}
        >
          {entity.svgPaths.map((d, idx) => (
            <Path
              key={`${entity.id}_p_${idx}`}
              data={d}
              fill={fill ?? stroke}
              shadowColor={shadowColor}
              shadowBlur={shadowBlur}
              shadowOpacity={shadowBlur > 0 ? 0.95 : 0}
            />
          ))}
        </Group>
      );
    }
  }
}
