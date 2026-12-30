import { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface ParticlesProps {
  revealRef: React.MutableRefObject<{ particles: number }>;
  counts: {
    pollen: number;
    sparks: number;
    bokeh: number;
  };
}

function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const VERTEX_SHADER = /* glsl */ `
  attribute float aRadius;
  attribute float aAngle;
  attribute float aHeight;
  attribute float aSpeed;
  attribute float aPhase;
  attribute float aSize;
  attribute vec3 aColor;

  uniform float uTime;
  uniform float uRiseSpeed;
  uniform float uSwayAmp;
  uniform float uMinY;
  uniform float uHeightSpan;
  uniform float uPixelRatio;
  uniform float uTwinkle;

  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    float ang = aAngle + uTime * aSpeed * 0.42 + sin(uTime * 0.35 + aPhase) * 0.18;
    float r = aRadius + sin(uTime * 0.55 + aPhase * 1.3) * uSwayAmp;
    float rawY = aHeight + uTime * aSpeed * uRiseSpeed + cos(uTime * 0.65 + aPhase) * 0.14;
    float y = uMinY + mod(mod(rawY - uMinY, uHeightSpan) + uHeightSpan, uHeightSpan);

    vec3 pos = vec3(cos(ang) * r, y, sin(ang) * r);
    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float dist = max(1.2, -mvPos.z);
    gl_PointSize = clamp(aSize * uPixelRatio * (340.0 / dist), 1.5, 96.0);

    vColor = aColor;
    vTwinkle = mix(1.0, 0.68 + 0.32 * sin(uTime * 2.2 + aPhase * 3.1), uTwinkle);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;
  varying vec3 vColor;
  varying float vTwinkle;

  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float d = length(uv);
    if (d > 0.5) discard;

    float core = smoothstep(0.5, 0.0, d);
    float glow = pow(core, 2.35);
    float alpha = glow * uOpacity * vTwinkle;
    gl_FragColor = vec4(vColor, alpha);
  }
`;

function createLayerGeometry(
  count: number,
  seed: number,
  minR: number,
  maxR: number,
  minY: number,
  maxY: number,
  minSpeed: number,
  maxSpeed: number,
  minSize: number,
  maxSize: number,
  palette: string[]
): THREE.BufferGeometry {
  const rand = seeded(seed);
  const positions = new Float32Array(count * 3);
  const radii = new Float32Array(count);
  const angles = new Float32Array(count);
  const heights = new Float32Array(count);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);
  const sizes = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const r = minR + Math.pow(rand(), 0.72) * (maxR - minR);
    const ang = rand() * Math.PI * 2;
    const y = minY + rand() * (maxY - minY);

    positions[i * 3] = Math.cos(ang) * r;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = Math.sin(ang) * r;

    radii[i] = r;
    angles[i] = ang;
    heights[i] = y;
    speeds[i] = minSpeed + rand() * (maxSpeed - minSpeed);
    phases[i] = rand() * Math.PI * 2;
    sizes[i] = minSize + rand() * (maxSize - minSize);

    c.set(palette[Math.floor(rand() * palette.length)]);
    const boost = 0.9 + rand() * 0.65;
    colors[i * 3] = c.r * boost;
    colors[i * 3 + 1] = c.g * boost;
    colors[i * 3 + 2] = c.b * boost;
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('aRadius', new THREE.BufferAttribute(radii, 1));
  g.setAttribute('aAngle', new THREE.BufferAttribute(angles, 1));
  g.setAttribute('aHeight', new THREE.BufferAttribute(heights, 1));
  g.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
  g.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  g.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  g.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  return g;
}

/**
 * Fully GPU-animated three-tier particle system: zero per-frame CPU loops
 * and zero geometry buffer re-uploads for smooth FPS on low-end devices.
 */
export function Particles({ revealRef, counts }: ParticlesProps) {
  const pollenMatRef = useRef<THREE.ShaderMaterial>(null);
  const sparksMatRef = useRef<THREE.ShaderMaterial>(null);
  const bokehMatRef = useRef<THREE.ShaderMaterial>(null);

  const pixelRatio = typeof window === 'undefined' ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);

  const geometries = useMemo(() => {
    return {
      pollen: createLayerGeometry(
        counts.pollen,
        1103,
        1.0,
        3.2,
        -1.5,
        2.9,
        0.14,
        0.34,
        0.14,
        0.22,
        ['#ffe5b8', '#ffd48a', '#ffc3cf', '#fff5e2']
      ),
      sparks: createLayerGeometry(
        counts.sparks,
        2909,
        0.85,
        2.75,
        -1.2,
        2.6,
        0.28,
        0.62,
        0.09,
        0.15,
        ['#ff6eb4', '#ec4899', '#ffa8d2', '#ffd4ea']
      ),
      bokeh: createLayerGeometry(
        counts.bokeh,
        7717,
        2.8,
        7.0,
        -2.5,
        4.2,
        0.04,
        0.11,
        0.65,
        1.15,
        ['#ec4899', '#e25e9e', '#f7b6c4', '#ffe1be']
      ),
    };
  }, [counts.pollen, counts.sparks, counts.bokeh]);

  const uniforms = useMemo(
    () => ({
      pollen: {
        uTime: { value: 0 },
        uRiseSpeed: { value: 0.38 },
        uSwayAmp: { value: 0.22 },
        uMinY: { value: -1.6 },
        uHeightSpan: { value: 4.6 },
        uPixelRatio: { value: pixelRatio },
        uTwinkle: { value: 0.45 },
        uOpacity: { value: 0 },
      },
      sparks: {
        uTime: { value: 0 },
        uRiseSpeed: { value: 0.62 },
        uSwayAmp: { value: 0.32 },
        uMinY: { value: -1.3 },
        uHeightSpan: { value: 4.1 },
        uPixelRatio: { value: pixelRatio },
        uTwinkle: { value: 0.9 },
        uOpacity: { value: 0 },
      },
      bokeh: {
        uTime: { value: 0 },
        uRiseSpeed: { value: 0.12 },
        uSwayAmp: { value: 0.35 },
        uMinY: { value: -2.5 },
        uHeightSpan: { value: 6.8 },
        uPixelRatio: { value: pixelRatio },
        uTwinkle: { value: 0.2 },
        uOpacity: { value: 0 },
      },
    }),
    [pixelRatio]
  );

  useEffect(() => {
    return () => {
      geometries.pollen.dispose();
      geometries.sparks.dispose();
      geometries.bokeh.dispose();
    };
  }, [geometries]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const r = revealRef.current.particles;

    if (pollenMatRef.current) {
      pollenMatRef.current.uniforms.uTime.value = t;
      pollenMatRef.current.uniforms.uOpacity.value = 0.88 * r;
    }
    if (sparksMatRef.current) {
      sparksMatRef.current.uniforms.uTime.value = t;
      sparksMatRef.current.uniforms.uOpacity.value = 0.84 * r;
    }
    if (bokehMatRef.current) {
      bokehMatRef.current.uniforms.uTime.value = t;
      bokehMatRef.current.uniforms.uOpacity.value = 0.2 * r;
    }
  });

  return (
    <group>
      <points geometry={geometries.pollen} frustumCulled={false}>
        <shaderMaterial
          ref={pollenMatRef}
          uniforms={uniforms.pollen}
          vertexShader={VERTEX_SHADER}
          fragmentShader={FRAGMENT_SHADER}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </points>

      <points geometry={geometries.sparks} frustumCulled={false}>
        <shaderMaterial
          ref={sparksMatRef}
          uniforms={uniforms.sparks}
          vertexShader={VERTEX_SHADER}
          fragmentShader={FRAGMENT_SHADER}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </points>

      <points geometry={geometries.bokeh} frustumCulled={false}>
        <shaderMaterial
          ref={bokehMatRef}
          uniforms={uniforms.bokeh}
          vertexShader={VERTEX_SHADER}
          fragmentShader={FRAGMENT_SHADER}
          transparent
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
}
