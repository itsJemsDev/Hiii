import { useEffect, useMemo, useRef, useCallback } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import gsap from 'gsap';
import * as THREE from 'three';
import { createBotanicalTextures } from './geometry/textures';
import { CAMERA_PRESETS, type CameraPresetId } from '../types/bouquet';
import { getResponsiveCameraScale, type QualityConfig } from './quality';
import { Backdrop } from './Backdrop';
import { Lighting } from './Lighting';
import { Particles } from './Particles';
import { Bouquet } from './Bouquet';
import { Effects } from './Effects';

interface BouquetSceneProps {
  activePreset: CameraPresetId;
  presetNonce: number;
  replayNonce: number;
  isRotating: boolean;
  windEnabled: boolean;
  quality: QualityConfig;
  onIntroComplete: () => void;
}

export function BouquetScene({
  activePreset,
  presetNonce,
  replayNonce,
  isRotating,
  windEnabled,
  quality,
  onIntroComplete,
}: BouquetSceneProps) {
  const { camera, size } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const isDraggingRef = useRef(false);
  const pointerRef = useRef({ x: 0, y: 0 });
  const cameraTweenRef = useRef<gsap.core.Tween | null>(null);
  const targetTweenRef = useRef<gsap.core.Tween | null>(null);
  const fovTweenRef = useRef<gsap.core.Tween | null>(null);
  const introTlRef = useRef<gsap.core.Timeline | null>(null);
  const hasPlayedIntroRef = useRef(false);

  const envRevealRef = useRef({
    atmosphere: 0,
    light: 0,
    particles: 0,
  });

  const textures = useMemo(() => createBotanicalTextures(), []);

  useEffect(() => {
    return () => {
      textures.dispose();
    };
  }, [textures]);

  // Scale preset distance cleanly on portrait / mobile viewports
  const computeScaledPreset = useCallback(
    (presetId: CameraPresetId) => {
      const preset = CAMERA_PRESETS.find((p) => p.id === presetId) ?? CAMERA_PRESETS[0];
      const scale = getResponsiveCameraScale(size.width, size.height);
      const target = new THREE.Vector3(...preset.target);
      const pos = new THREE.Vector3(...preset.position);
      const offset = pos.clone().sub(target).multiplyScalar(scale);
      const finalPos = target.clone().add(offset);
      return {
        position: [finalPos.x, finalPos.y, finalPos.z] as [number, number, number],
        target: preset.target,
        fov: scale > 1.25 ? preset.fov + 4 : preset.fov,
      };
    },
    [size.width, size.height]
  );

  // Smooth pointer tracking (skips on coarse touch-only drags so touch stays snappy)
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = -(e.clientY / window.innerHeight) * 2 + 1;
      pointerRef.current.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerRef.current.y = THREE.MathUtils.clamp(ny, -1, 1);
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', onPointerMove);
  }, []);

  const cancelCameraTweens = useCallback(() => {
    cameraTweenRef.current?.kill();
    targetTweenRef.current?.kill();
    fovTweenRef.current?.kill();
    cameraTweenRef.current = null;
    targetTweenRef.current = null;
    fovTweenRef.current = null;
  }, []);

  const animateCameraToPreset = useCallback(
    (presetId: CameraPresetId, duration = 1.45, ease = 'power3.inOut') => {
      const scaled = computeScaledPreset(presetId);
      cancelCameraTweens();

      cameraTweenRef.current = gsap.to(camera.position, {
        x: scaled.position[0],
        y: scaled.position[1],
        z: scaled.position[2],
        duration,
        ease,
      });

      if (controlsRef.current) {
        targetTweenRef.current = gsap.to(controlsRef.current.target, {
          x: scaled.target[0],
          y: scaled.target[1],
          z: scaled.target[2],
          duration,
          ease,
          onUpdate: () => controlsRef.current?.update(),
        });
      }

      if (camera instanceof THREE.PerspectiveCamera) {
        fovTweenRef.current = gsap.to(camera, {
          fov: scaled.fov,
          duration,
          ease,
          onUpdate: () => camera.updateProjectionMatrix(),
        });
      }
    },
    [camera, cancelCameraTweens, computeScaledPreset]
  );

  // Master empty-dark -> luminous bouquet reveal sequence
  const handleBouquetTimeline = useCallback(
    (bouquetTl: gsap.core.Timeline) => {
      introTlRef.current?.kill();
      cancelCameraTweens();

      envRevealRef.current.atmosphere = 0;
      envRevealRef.current.light = 0;
      envRevealRef.current.particles = 0;

      const scale = getResponsiveCameraScale(window.innerWidth, window.innerHeight);
      camera.position.set(1.6 * scale, 3.55 * scale, 8.6 * scale);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, -0.15, 0);
        controlsRef.current.update();
      }

      const master = gsap.timeline({
        onComplete: () => {
          hasPlayedIntroRef.current = true;
          onIntroComplete();
        },
      });

      master.to(envRevealRef.current, { atmosphere: 1, duration: 1.9, ease: 'power2.out' }, 0.0);
      master.to(envRevealRef.current, { particles: 1, duration: 2.0, ease: 'power2.out' }, 0.2);
      master.to(envRevealRef.current, { light: 1, duration: 2.3, ease: 'power2.inOut' }, 0.35);

      const hero = CAMERA_PRESETS[0];
      const heroTarget = new THREE.Vector3(...hero.target);
      const heroOffset = new THREE.Vector3(...hero.position).sub(heroTarget).multiplyScalar(scale);
      const heroPos = heroTarget.clone().add(heroOffset);

      master.to(
        camera.position,
        {
          x: heroPos.x,
          y: heroPos.y,
          z: heroPos.z,
          duration: 3.6,
          ease: 'power3.inOut',
        },
        0.25
      );

      if (controlsRef.current) {
        master.to(
          controlsRef.current.target,
          {
            x: hero.target[0],
            y: hero.target[1],
            z: hero.target[2],
            duration: 3.4,
            ease: 'power3.inOut',
            onUpdate: () => controlsRef.current?.update(),
          },
          0.25
        );
      }

      master.add(bouquetTl, 0);
      master.call(() => onIntroComplete(), [], 2.3);

      introTlRef.current = master;
    },
    [camera, cancelCameraTweens, onIntroComplete]
  );

  useEffect(() => {
    if (presetNonce === 0 && !hasPlayedIntroRef.current) return;
    introTlRef.current?.progress(1);
    animateCameraToPreset(activePreset, 1.45, 'power3.inOut');
  }, [activePreset, presetNonce, animateCameraToPreset]);

  useFrame(({ clock }) => {
    if (!controlsRef.current) return;
    if (!isDraggingRef.current && !cameraTweenRef.current) {
      const t = clock.getElapsedTime();
      const base = CAMERA_PRESETS.find((p) => p.id === activePreset)?.target ?? [0, 0.32, 0];
      controlsRef.current.target.x = THREE.MathUtils.lerp(
        controlsRef.current.target.x,
        base[0] + Math.sin(t * 0.28) * 0.035,
        0.015
      );
      controlsRef.current.target.y = THREE.MathUtils.lerp(
        controlsRef.current.target.y,
        base[1] + Math.cos(t * 0.22) * 0.02,
        0.015
      );
    }
    controlsRef.current.update();
  });

  useEffect(() => {
    return () => {
      introTlRef.current?.kill();
      cancelCameraTweens();
    };
  }, [cancelCameraTweens]);

  return (
    <>
      <color attach="background" args={['#070306']} />
      <fogExp2 attach="fog" args={['#0b0408', 0.048]} />

      <Backdrop revealRef={envRevealRef} />
      <Lighting
        revealRef={envRevealRef}
        pointerRef={pointerRef}
        shadows={quality.shadows}
        shadowSize={quality.shadowSize}
        envResolution={quality.envResolution}
      />

      <Bouquet
        textures={textures}
        replayNonce={replayNonce}
        isRotating={isRotating}
        windEnabled={windEnabled}
        shadows={quality.shadows}
        isDraggingRef={isDraggingRef}
        pointerRef={pointerRef}
        onTimelineBuild={handleBouquetTimeline}
      />

      <Particles revealRef={envRevealRef} counts={quality.particleCounts} />

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.055}
        enablePan={false}
        minDistance={2.2}
        maxDistance={12.5}
        minPolarAngle={0.18}
        maxPolarAngle={Math.PI * 0.68}
        onStart={() => {
          isDraggingRef.current = true;
          cancelCameraTweens();
        }}
        onEnd={() => {
          isDraggingRef.current = false;
        }}
      />

      <Effects bloomScale={quality.bloomScale} />
    </>
  );
}
