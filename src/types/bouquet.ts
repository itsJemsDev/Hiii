export type CameraPresetId = 'hero' | 'crown' | 'macro' | 'ribbon';

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'hero',
    label: 'Overview',
    position: [0.5, 2.35, 6.25],
    target: [0, 0.32, 0],
    fov: 38,
  },
  {
    id: 'crown',
    label: 'Crown',
    position: [-1.15, 4.95, 2.95],
    target: [0, 0.85, 0],
    fov: 36,
  },
  {
    id: 'macro',
    label: 'Roses',
    position: [1.55, 2.15, 2.45],
    target: [0.12, 1.12, 0.2],
    fov: 34,
  },
  {
    id: 'ribbon',
    label: 'Ribbon',
    position: [-1.85, -0.35, 4.15],
    target: [0, -0.55, 0.1],
    fov: 38,
  },
];

export interface RosePalette {
  name: string;
  base: string;
  mid: string;
  edge: string;
  sheen: string;
}

export interface TulipPalette {
  name: string;
  base: string;
  mid: string;
  edge: string;
  sheen: string;
  stamen: string;
}
