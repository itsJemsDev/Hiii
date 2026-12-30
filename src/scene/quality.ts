export type QualityTier = 'low' | 'mid' | 'high';

export interface QualityConfig {
  tier: QualityTier;
  isMobile: boolean;
  dpr: [number, number];
  maxDpr: number;
  minDpr: number;
  shadows: boolean;
  shadowSize: number;
  bloomEnabled: boolean;
  bloomScale: number;
  envResolution: number;
  particleCounts: {
    pollen: number;
    sparks: number;
    bokeh: number;
  };
}

/**
 * Picks a balanced real-time rendering budget based on device hints
 * so low-end laptops and phones maintain smooth frame rates.
 */
export function detectQualityConfig(): QualityConfig {
  if (typeof window === 'undefined') {
    return {
      tier: 'mid',
      isMobile: false,
      dpr: [1, 1.5],
      maxDpr: 1.5,
      minDpr: 0.75,
      shadows: true,
      shadowSize: 512,
      bloomEnabled: true,
      bloomScale: 0.5,
      envResolution: 128,
      particleCounts: { pollen: 96, sparks: 64, bokeh: 32 },
    };
  }

  const ua = navigator.userAgent || '';
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const isSmallScreen = Math.min(window.innerWidth, window.innerHeight) < 768;
  const isMobile = coarsePointer || isSmallScreen || /Android|iPhone|iPad|iPod|Mobile/i.test(ua);

  const cores = navigator.hardwareConcurrency ?? 4;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 4;

  const isLow = isMobile ? cores <= 4 || mem <= 4 : cores <= 2 || mem <= 2;
  const isHigh = !isMobile && cores >= 8 && mem >= 8;

  if (isLow) {
    return {
      tier: 'low',
      isMobile,
      dpr: [0.85, 1.15],
      maxDpr: 1.15,
      minDpr: 0.7,
      shadows: false,
      shadowSize: 512,
      bloomEnabled: true,
      bloomScale: 0.35,
      envResolution: 64,
      particleCounts: { pollen: 56, sparks: 36, bokeh: 18 },
    };
  }

  if (isHigh) {
    return {
      tier: 'high',
      isMobile: false,
      dpr: [1, 1.5],
      maxDpr: 1.5,
      minDpr: 0.85,
      shadows: true,
      shadowSize: 512,
      bloomEnabled: true,
      bloomScale: 0.5,
      envResolution: 128,
      particleCounts: { pollen: 112, sparks: 72, bokeh: 36 },
    };
  }

  return {
    tier: 'mid',
    isMobile,
    dpr: [1, 1.35],
    maxDpr: 1.35,
    minDpr: 0.75,
    shadows: !isMobile,
    shadowSize: 512,
    bloomEnabled: true,
    bloomScale: 0.45,
    envResolution: 128,
    particleCounts: { pollen: 84, sparks: 52, bokeh: 26 },
  };
}

/**
 * Computes a responsive distance multiplier so narrow portrait phones frame
 * the entire bouquet comfortably without side cropping or HUD overlap.
 */
export function getResponsiveCameraScale(width: number, height: number): number {
  const aspect = width / Math.max(1, height);
  if (aspect >= 1.15) return 1.0;
  if (aspect >= 0.85) return 1.18;
  if (aspect >= 0.65) return 1.34;
  return 1.52;
}
