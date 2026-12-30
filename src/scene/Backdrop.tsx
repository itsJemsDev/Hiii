import { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface BackdropProps {
  revealRef: React.MutableRefObject<{ atmosphere: number }>;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uReveal;
  uniform float uTime;
  varying vec3 vWorldPos;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec3 dir = normalize(vWorldPos);
    float centerGlow = pow(max(0.0, 1.0 - abs(dir.y - 0.08) * 1.45), 2.4);
    float horizonHaze = exp(-abs(dir.y + 0.14) * 4.5);

    vec3 voidColor = vec3(0.011, 0.013, 0.022);
    vec3 indigoAura = vec3(0.032, 0.068, 0.165);
    vec3 sapphireWhisper = vec3(0.04, 0.14, 0.36);

    float pulse = 0.94 + 0.06 * sin(uTime * 0.4);
    vec3 col = mix(voidColor, indigoAura, centerGlow * 0.58 * uReveal * pulse);
    col += sapphireWhisper * horizonHaze * 0.16 * uReveal;

    // Gentle dithering prevents 8-bit gradient banding on dark screens
    col += (hash(gl_FragCoord.xy) - 0.5) * 0.006;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const RAY_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const RAY_FRAGMENT = /* glsl */ `
  uniform float uReveal;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewDir;

  void main() {
    float edgeFade = pow(abs(dot(vNormal, vViewDir)), 1.75);
    float verticalFade = smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
    float shimmer = 0.85 + 0.15 * sin(uTime * 0.65 + vUv.x * 12.0);
    float alpha = edgeFade * verticalFade * 0.045 * uReveal * shimmer;
    vec3 col = mix(vec3(0.18, 0.42, 0.96), vec3(1.0, 0.90, 0.78), vUv.y);
    gl_FragColor = vec4(col, alpha);
  }
`;

export function Backdrop({ revealRef }: BackdropProps) {
  const skyUniforms = useMemo(
    () => ({
      uReveal: { value: 0 },
      uTime: { value: 0 },
    }),
    []
  );

  const rayUniforms = useMemo(
    () => ({
      uReveal: { value: 0 },
      uTime: { value: 0 },
    }),
    []
  );

  const skyMatRef = useRef<THREE.ShaderMaterial>(null);
  const rayMatRef = useRef<THREE.ShaderMaterial>(null);

  // Subtle floor radial mist ring under the bouquet
  const floorTex = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
    g.addColorStop(0.0, 'rgba(21, 94, 239, 0.16)');
    g.addColorStop(0.32, 'rgba(22, 40, 82, 0.10)');
    g.addColorStop(0.7, 'rgba(8, 12, 24, 0.03)');
    g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      floorTex.dispose();
    };
  }, [floorTex]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const r = revealRef.current.atmosphere;
    if (skyMatRef.current) {
      skyMatRef.current.uniforms.uTime.value = t;
      skyMatRef.current.uniforms.uReveal.value = r;
    }
    if (rayMatRef.current) {
      rayMatRef.current.uniforms.uTime.value = t;
      rayMatRef.current.uniforms.uReveal.value = r;
    }
  });

  return (
    <group>
      {/* Seamless nocturnal atmospheric dome */}
      <mesh scale={34} renderOrder={-10}>
        <sphereGeometry args={[1, 20, 14]} />
        <shaderMaterial
          ref={skyMatRef}
          uniforms={skyUniforms}
          vertexShader={VERTEX_SHADER}
          fragmentShader={FRAGMENT_SHADER}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Whisper-soft overhead cinematic light shaft */}
      <mesh position={[1.4, 2.2, -0.4]} rotation={[0.12, 0, 0.34]}>
        <cylinderGeometry args={[1.15, 3.3, 9.5, 16, 1, true]} />
        <shaderMaterial
          ref={rayMatRef}
          uniforms={rayUniforms}
          vertexShader={RAY_VERTEX}
          fragmentShader={RAY_FRAGMENT}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Faint reflective sapphire aura pool beneath the floating bouquet */}
      <mesh position={[0, -2.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[8.5, 8.5]} />
        <meshBasicMaterial
          map={floorTex}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </mesh>
    </group>
  );
}
