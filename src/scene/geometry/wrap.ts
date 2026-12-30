import * as THREE from 'three';

interface PleatedConeOptions {
  yBottom: number;
  yTop: number;
  rBottom: number;
  rTop: number;
  radialSegs?: number;
  heightSegs?: number;
  pleatFreq: number;
  pleatAmp: number;
  flareCurve: number;
  rimWaveFreq: number;
  rimWaveAmp: number;
  frontDip?: number;
  phase?: number;
  backWingLift?: number;
  baseColor: THREE.Color;
  topColor: THREE.Color;
  edgeHighlight?: THREE.Color;
}

/**
 * Generates an organic pleated floral wrapping paper cone with asymmetrical flared wings,
 * soft front dip, folded ridge pleats, and smooth vertex gradient coloring.
 */
export function createPleatedWrapGeometry(opts: PleatedConeOptions): THREE.BufferGeometry {
  const radialSegs = opts.radialSegs ?? 72;
  const heightSegs = opts.heightSegs ?? 22;
  const phase = opts.phase ?? 0;
  const frontDip = opts.frontDip ?? 0;
  const backWingLift = opts.backWingLift ?? 0;

  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const tmp = new THREE.Color();

  for (let iy = 0; iy <= heightSegs; iy++) {
    const v = iy / heightSegs; // 0 = cinched waist, 1 = flared top collar
    const easedFlare = Math.pow(v, opts.flareCurve);
    const baseR = THREE.MathUtils.lerp(opts.rBottom, opts.rTop, easedFlare);

    for (let ix = 0; ix <= radialSegs; ix++) {
      const u = ix / radialSegs;
      const theta = u * Math.PI * 2;

      // Crisp folded floral paper pleats, pinched tightly at waist and flaring gracefully near top rim
      const pleatEnv = 0.08 + 0.92 * Math.pow(v, 1.05);
      const sharpPleat =
        Math.sin(theta * opts.pleatFreq + phase) * 0.65 +
        Math.sin(theta * (opts.pleatFreq * 2 - 1) - phase * 0.7) * 0.25 +
        Math.cos(theta * 3 + phase * 1.4) * 0.35;

      const r = baseR + sharpPleat * opts.pleatAmp * pleatEnv;

      // Taller back wing frame + lower sculpted front dip facing the hero camera (+Z)
      const backFactor = Math.max(0, -Math.cos(theta)); // 1 at -Z (back)
      const frontFactor = Math.max(0, Math.cos(theta)); // 1 at +Z (front)
      const sideWings = Math.pow(Math.abs(Math.sin(theta)), 1.6);

      const topOffset =
        Math.sin(theta * opts.rimWaveFreq + phase) * opts.rimWaveAmp +
        Math.pow(backFactor, 1.4) * backWingLift +
        sideWings * backWingLift * 0.32 -
        Math.pow(frontFactor, 1.8) * frontDip;

      const y = THREE.MathUtils.lerp(opts.yBottom, opts.yTop + topOffset, v);
      const x = Math.sin(theta) * r;
      const z = Math.cos(theta) * r;

      positions.push(x, y, z);
      uvs.push(u, v);

      tmp.lerpColors(opts.baseColor, opts.topColor, Math.pow(v, 0.85));
      // Subtle ambient occlusion inside fold troughs
      const foldAO = 0.88 + 0.14 * (0.5 + 0.5 * Math.sin(theta * opts.pleatFreq + phase));
      tmp.multiplyScalar(foldAO);

      if (opts.edgeHighlight && v > 0.88) {
        const edgeT = (v - 0.88) / 0.12;
        tmp.lerp(opts.edgeHighlight, edgeT * 0.55);
      }

      colors.push(tmp.r, tmp.g, tmp.b);
    }
  }

  for (let iy = 0; iy < heightSegs; iy++) {
    for (let ix = 0; ix < radialSegs; ix++) {
      const a = iy * (radialSegs + 1) + ix;
      const b = a + 1;
      const c = a + (radialSegs + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates a sculpted flat silk ribbon strip following any 3D CatmullRomCurve3,
 * keeping its broad face aligned smoothly outward with optional swallowtail end notch.
 */
export function createRibbonStripGeometry(
  curve: THREE.CatmullRomCurve3,
  width: number,
  thickness = 0.012,
  tubularSegs = 40,
  swallowtailNotch = 0,
  twistAmount = 0
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Cross-section profile: flat ribbon with beveled rounded edges (6 points around perimeter)
  const hw = width * 0.5;
  const ht = thickness * 0.5;
  const profile: [number, number][] = [
    [-hw, -ht * 0.6],
    [0, -ht],
    [hw, -ht * 0.6],
    [hw, ht * 0.6],
    [0, ht],
    [-hw, ht * 0.6],
  ];
  const pLen = profile.length;

  const quat = new THREE.Quaternion();
  const dir = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const center = curve.getPointAt(t);
    const tangent = frames.tangents[i];
    const normal = frames.normals[i];
    const binormal = frames.binormals[i];

    // Gentle sculptural ribbon twist
    quat.setFromAxisAngle(tangent, t * twistAmount);
    const nRot = normal.clone().applyQuaternion(quat);
    const bRot = binormal.clone().applyQuaternion(quat);

    // Optional delicate taper near the pinched center knot
    const pinch = 1 - Math.exp(-t * 14) * 0.12;

    for (let j = 0; j <= pLen; j++) {
      const [px, py] = profile[j % pLen];
      // Swallowtail notch pulls the middle of the tail tip back up gracefully
      let notchShift = 0;
      if (swallowtailNotch > 0 && t > 0.86) {
        const edgeMask = 1 - Math.abs(px) / hw;
        const tipMask = (t - 0.86) / 0.14;
        notchShift = -swallowtailNotch * edgeMask * tipMask;
      }

      dir.set(0, 0, 0)
        .addScaledVector(bRot, px * pinch)
        .addScaledVector(nRot, py)
        .addScaledVector(tangent, notchShift);

      positions.push(center.x + dir.x, center.y + dir.y, center.z + dir.z);
      uvs.push(j / pLen, t);
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < pLen; j++) {
      const a = i * (pLen + 1) + j;
      const b = a + 1;
      const c = a + (pLen + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates an asymmetrical layered origami-style paper wing sheet to wrap behind the bouquet collar.
 */
export function createBackWingSheetGeometry(
  width: number,
  height: number,
  curveDepth: number,
  tiltAngle = 0
): THREE.BufferGeometry {
  const uSegs = 20;
  const vSegs = 16;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const w = THREE.MathUtils.lerp(width * 0.24, width, Math.pow(v, 0.72));
    const y = v * height;

    for (let iu = 0; iu <= uSegs; iu++) {
      const uNorm = iu / uSegs;
      const u = uNorm * 2 - 1;
      const x = u * w * 0.5;
      // Soft diagonal folded corner lift
      const fold = Math.sin(u * Math.PI * 1.5) * 0.045 * v;
      const arcZ = -Math.pow(u, 2) * curveDepth * (0.28 + 0.72 * v) - v * 0.36;
      const cornerLift = Math.max(0, 1 - Math.abs(u - 0.15)) * 0.12 * v;
      positions.push(
        x + v * Math.sin(tiltAngle) * 0.35,
        y + cornerLift + Math.abs(u) * 0.09 * v,
        arcZ + fold
      );
      uvs.push(uNorm, v);
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = a + 1;
      const c = a + (uSegs + 1);
      const d = c + 1;
      indices.push(a, b, d, a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
