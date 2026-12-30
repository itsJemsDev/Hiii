import * as THREE from 'three';
import type { BotanicalTextureSet } from './textures';
import type { RosePalette, TulipPalette } from '../../types/bouquet';

export const ROSE_PALETTES: RosePalette[] = [
  {
    name: 'crimson',
    base: '#4e0819',
    mid: '#b81d42',
    edge: '#ee6380',
    sheen: '#ff96ae',
  },
  {
    name: 'coral',
    base: '#9c2d45',
    mid: '#e06c7a',
    edge: '#fcd0c7',
    sheen: '#ffe1d6',
  },
  {
    name: 'cream',
    base: '#c9997c',
    mid: '#f0dfd1',
    edge: '#fffaf5',
    sheen: '#fff1e3',
  },
  {
    name: 'plum',
    base: '#400e30',
    mid: '#8e2860',
    edge: '#dc74a8',
    sheen: '#ffaed6',
  },
];

export const TULIP_PALETTES: TulipPalette[] = [
  {
    name: 'apricot',
    base: '#a8341c',
    mid: '#ee734c',
    edge: '#ffdbb3',
    sheen: '#ffe3bd',
    stamen: '#f4c542',
  },
  {
    name: 'sapphire',
    base: '#081f59',
    mid: '#155eef',
    edge: '#82b4ff',
    sheen: '#a6cbff',
    stamen: '#ffd25a',
  },
  {
    name: 'lavender',
    base: '#3b2468',
    mid: '#7f5cc6',
    edge: '#dfd0ff',
    sheen: '#e9dcff',
    stamen: '#f2c752',
  },
  {
    name: 'butter',
    base: '#a8600f',
    mid: '#f0b238',
    edge: '#fff2be',
    sheen: '#fff6cc',
    stamen: '#e08b22',
  },
  {
    name: 'magenta',
    base: '#6f1141',
    mid: '#cf3c82',
    edge: '#faa8cd',
    sheen: '#ffc9e2',
    stamen: '#ffd45e',
  },
];

/**
 * Hero rose petals keep physical velvet sheen for close-up artistry.
 */
export function createPetalMaterial(
  textures: BotanicalTextureSet,
  sheenColor: string,
  emissiveTint: string,
  roughness = 0.64,
  sheen = 0.85,
  emissiveIntensity = 0.1
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    vertexColors: true,
    map: textures.petalMap,
    bumpMap: textures.petalBump,
    bumpScale: 0.011,
    roughnessMap: textures.petalRoughness,
    roughness,
    metalness: 0.0,
    sheen,
    sheenRoughness: 0.48,
    sheenColor: new THREE.Color(sheenColor),
    emissive: new THREE.Color(emissiveTint),
    emissiveIntensity,
    side: THREE.DoubleSide,
  });
}

/**
 * Satin tulip material tuned with sheen only (avoiding costly extra clearcoat pass).
 */
export function createTulipMaterial(
  textures: BotanicalTextureSet,
  palette: TulipPalette
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    vertexColors: true,
    map: textures.petalMap,
    bumpMap: textures.petalBump,
    bumpScale: 0.008,
    roughnessMap: textures.petalRoughness,
    roughness: 0.42,
    metalness: 0.04,
    sheen: 0.78,
    sheenRoughness: 0.34,
    sheenColor: new THREE.Color(palette.sheen),
    emissive: new THREE.Color(palette.mid),
    emissiveIntensity: palette.name === 'sapphire' ? 0.18 : 0.1,
    side: THREE.DoubleSide,
  });
}

/**
 * Lightweight PBR foliage material using MeshStandardMaterial for low GPU cost.
 */
export function createFoliageMaterial(
  textures: BotanicalTextureSet,
  baseColor: string,
  roughness = 0.48
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(baseColor),
    map: textures.leafMap,
    bumpMap: textures.leafBump,
    bumpScale: 0.014,
    roughness,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });
}
