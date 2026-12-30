import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';

interface LightingProps {
  revealRef: React.MutableRefObject<{ light: number }>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  shadows: boolean;
  shadowSize: number;
  envResolution: number;
}

export function Lighting({
  revealRef,
  pointerRef,
  shadows,
  shadowSize,
  envResolution,
}: LightingProps) {
  const keyLightRef = useRef<THREE.SpotLight>(null);
  const rimLightRef = useRef<THREE.DirectionalLight>(null);
  const fillLightRef = useRef<THREE.PointLight>(null);
  const accentLightRef = useRef<THREE.PointLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);

  useFrame(() => {
    const l = revealRef.current.light;
    const px = pointerRef.current.x;
    const py = pointerRef.current.y;

    if (hemiRef.current) {
      hemiRef.current.intensity = 0.56 * l;
    }
    if (keyLightRef.current) {
      keyLightRef.current.intensity = 64 * l;
      keyLightRef.current.position.x = THREE.MathUtils.lerp(
        keyLightRef.current.position.x,
        4.4 + px * 0.85,
        0.05
      );
      keyLightRef.current.position.y = THREE.MathUtils.lerp(
        keyLightRef.current.position.y,
        6.2 + py * 0.4,
        0.05
      );
    }
    if (rimLightRef.current) {
      rimLightRef.current.intensity = 2.75 * l;
      rimLightRef.current.position.x = THREE.MathUtils.lerp(
        rimLightRef.current.position.x,
        -4.2 - px * 0.75,
        0.05
      );
    }
    if (fillLightRef.current) {
      fillLightRef.current.intensity = 7.8 * l;
    }
    if (accentLightRef.current) {
      accentLightRef.current.intensity = 6.2 * l;
    }
  });

  return (
    <>
      <hemisphereLight ref={hemiRef} color="#6d8be0" groundColor="#140c14" intensity={0} />

      {/* Warm golden-champagne cinematic key light */}
      <spotLight
        ref={keyLightRef}
        position={[4.4, 6.2, 4.8]}
        angle={0.48}
        penumbra={0.88}
        decay={1.85}
        distance={18}
        color="#ffedd4"
        intensity={0}
        castShadow={shadows}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
        shadow-radius={3}
      />

      {/* Cool sapphire-cobalt rim backlight inspired by #155EEF */}
      <directionalLight
        ref={rimLightRef}
        position={[-4.2, 3.8, -4.6]}
        color="#5690ff"
        intensity={0}
      />

      {/* Delicate blush-rose fill lifting deep velvet crevices */}
      <pointLight
        ref={fillLightRef}
        position={[-3.2, 1.2, 3.4]}
        color="#f8b9c6"
        distance={10}
        decay={2}
        intensity={0}
      />

      {/* Lower sapphire ribbon rim kiss */}
      <pointLight
        ref={accentLightRef}
        position={[2.4, -0.8, -2.6]}
        color="#2a72ff"
        distance={8}
        decay={2}
        intensity={0}
      />

      {/* Compact procedural studio lightformers — zero external HDRI fetch */}
      <Environment resolution={envResolution} frames={1} environmentIntensity={0.45}>
        <Lightformer
          form="ring"
          intensity={1.9}
          position={[0, 6, 1]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={8}
          color="#fff1de"
        />
        <Lightformer
          form="rect"
          intensity={2.6}
          position={[5, 3, 4]}
          rotation={[0, -Math.PI / 4, 0]}
          scale={[4, 6, 1]}
          color="#ffe7c8"
        />
        <Lightformer
          form="rect"
          intensity={3.0}
          position={[-5, 2, -3]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[4, 7, 1]}
          color="#4d8bff"
        />
        <Lightformer
          form="circle"
          intensity={1.1}
          position={[-3, -2, 3]}
          scale={4}
          color="#ffb8c8"
        />
      </Environment>
    </>
  );
}
