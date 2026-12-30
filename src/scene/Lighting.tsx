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
  const frontBeautyRef = useRef<THREE.PointLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);

  useFrame(() => {
    const l = revealRef.current.light;
    const px = pointerRef.current.x;
    const py = pointerRef.current.y;

    if (hemiRef.current) {
      hemiRef.current.intensity = 0.92 * l;
    }
    if (keyLightRef.current) {
      keyLightRef.current.intensity = 66 * l;
      keyLightRef.current.position.x = THREE.MathUtils.lerp(
        keyLightRef.current.position.x,
        4.2 + px * 0.85,
        0.05
      );
      keyLightRef.current.position.y = THREE.MathUtils.lerp(
        keyLightRef.current.position.y,
        6.0 + py * 0.4,
        0.05
      );
    }
    if (rimLightRef.current) {
      rimLightRef.current.intensity = 2.4 * l;
      rimLightRef.current.position.x = THREE.MathUtils.lerp(
        rimLightRef.current.position.x,
        -4.0 - px * 0.75,
        0.05
      );
    }
    if (fillLightRef.current) {
      fillLightRef.current.intensity = 10.5 * l;
    }
    if (frontBeautyRef.current) {
      frontBeautyRef.current.intensity = 14.0 * l;
    }
  });

  return (
    <>
      <hemisphereLight ref={hemiRef} color="#f5c6dd" groundColor="#472034" intensity={0} />

      {/* Warm champagne key light shaping petals and upper collar */}
      <spotLight
        ref={keyLightRef}
        position={[4.2, 6.0, 4.9]}
        angle={0.56}
        penumbra={0.92}
        decay={1.7}
        distance={20}
        color="#fff0dc"
        intensity={0}
        castShadow={shadows}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.03}
        shadow-radius={3}
      />

      {/* Soft rose-pink rim backlight defining outer paper & petal silhouettes */}
      <directionalLight
        ref={rimLightRef}
        position={[-4.0, 3.6, -4.4]}
        color="#ff8ec4"
        intensity={0}
      />

      {/* Side blush fill lifting deep folds evenly without flattening */}
      <pointLight
        ref={fillLightRef}
        position={[-3.6, 0.4, 3.2]}
        color="#ffd0e4"
        distance={12}
        decay={1.8}
        intensity={0}
      />

      {/* Soft front-lower beauty light illuminating the pink wrap pleats & satin ribbon bow */}
      <pointLight
        ref={frontBeautyRef}
        position={[0.7, -0.45, 4.9]}
        color="#ffe8f3"
        distance={12}
        decay={1.6}
        intensity={0}
      />

      {/* Soft procedural studio lightformers */}
      <Environment resolution={envResolution} frames={1} environmentIntensity={0.48}>
        <Lightformer
          form="ring"
          intensity={1.8}
          position={[0, 6, 1]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={8}
          color="#fff4e6"
        />
        <Lightformer
          form="rect"
          intensity={2.2}
          position={[5, 3, 4]}
          rotation={[0, -Math.PI / 4, 0]}
          scale={[4, 6, 1]}
          color="#ffe8d4"
        />
        <Lightformer
          form="rect"
          intensity={2.4}
          position={[-5, 2, -3]}
          rotation={[0, Math.PI / 3, 0]}
          scale={[4, 7, 1]}
          color="#ff8cc2"
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          position={[0, -1, 5]}
          rotation={[0, Math.PI, 0]}
          scale={[6, 4, 1]}
          color="#ffd6e8"
        />
      </Environment>
    </>
  );
}
