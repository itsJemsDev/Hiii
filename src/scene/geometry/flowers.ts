import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { RosePalette, TulipPalette } from '../../types/bouquet';

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function normalizeForMerge(raw: THREE.BufferGeometry): THREE.BufferGeometry {
  const geo = raw.index ? raw.toNonIndexed() : raw.clone();
  if (!geo.getAttribute('normal')) {
    geo.computeVertexNormals();
  }
  if (!geo.getAttribute('uv')) {
    const count = geo.getAttribute('position').count;
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
  }
  if (!geo.getAttribute('color')) {
    const count = geo.getAttribute('position').count;
    const colors = new Float32Array(count * 3);
    colors.fill(1);
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  }
  // Keep only standard attributes so mergeGeometries never fails on extras
  for (const key of Object.keys(geo.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv' && key !== 'color') {
      geo.deleteAttribute(key);
    }
  }
  return geo;
}

export function mergeStaticGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = geos.map((raw) => {
    const geo = raw.index ? raw.toNonIndexed() : raw.clone();
    if (!geo.getAttribute('normal')) {
      geo.computeVertexNormals();
    }
    if (!geo.getAttribute('uv')) {
      const count = geo.getAttribute('position').count;
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
    }
    for (const key of Object.keys(geo.attributes)) {
      if (key !== 'position' && key !== 'normal' && key !== 'uv') {
        geo.deleteAttribute(key);
      }
    }
    return geo;
  });
  const merged = mergeGeometries(normalized, false);
  for (const g of normalized) g.dispose();
  if (!merged) {
    throw new Error('Failed to merge static geometries.');
  }
  merged.computeBoundingSphere();
  return merged;
}

function safeMerge(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = geos.map(normalizeForMerge);
  const merged = mergeGeometries(normalized, false);
  for (const g of normalized) g.dispose();
  if (!merged) {
    throw new Error('Failed to merge procedural botanical geometries.');
  }
  merged.computeBoundingSphere();
  return merged;
}

interface RosePetalOptions {
  width: number;
  length: number;
  cup: number;
  reflex: number;
  tipPoint: number;
  edgeWave: number;
  waveFreq: number;
  seed: number;
  baseColor: THREE.Color;
  midColor: THREE.Color;
  edgeColor: THREE.Color;
  uSegs?: number;
  vSegs?: number;
}

/**
 * Generates a single sculptural rose petal with obovate heart contour, concave cup,
 * reflexed upper velvet lip, subtle tip point, and smooth base->mid->edge vertex color gradient.
 */
function createRosePetalGeometry(opts: RosePetalOptions): THREE.BufferGeometry {
  const uSegs = opts.uSegs ?? 8;
  const vSegs = opts.vSegs ?? 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const tmpColor = new THREE.Color();

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs; // 0 = base, 1 = tip
    // Obovate rose petal silhouette: narrow rounded claw broadening gracefully toward upper third
    const widthProfile =
      Math.pow(Math.sin(Math.pow(v, 0.72) * Math.PI * 0.94), 0.78) * (0.2 + 0.88 * Math.min(1, v * 1.45));
    const halfW = opts.width * 0.5 * Math.max(0.11, widthProfile);

    // Base upward rise + gentle outward curve + dramatic top reflex curl
    const reflexStart = Math.max(0, (v - 0.52) / 0.48);
    const baseZ = Math.sin(v * Math.PI * 0.62) * opts.cup * 0.28 + Math.pow(reflexStart, 2.05) * opts.reflex;
    const baseY =
      v * opts.length - Math.pow(reflexStart, 2.4) * opts.reflex * 0.42;

    for (let iu = 0; iu <= uSegs; iu++) {
      const uNorm = iu / uSegs;
      const u = uNorm * 2 - 1; // -1..1 across petal width

      const x = u * halfW;

      // Subtle central heart arch + tiny pointed reflexed cusp at the middle of outer petals
      const centerDip = -Math.pow(Math.abs(u), 2.1) * opts.length * 0.1 * Math.pow(v, 2);
      const cusp = Math.exp(-u * u * 16) * opts.tipPoint * Math.pow(v, 3.2);

      // Transverse cradling cup (deepest near mid-height)
      const cupMask = Math.sin(v * Math.PI * 0.92);
      const cupZ = -(1 - u * u) * opts.cup * cupMask * 0.48;

      // Upper margin curls back outward cleanly near edges
      const rimCurl = Math.pow(Math.abs(u), 1.8) * Math.pow(reflexStart, 1.4) * opts.reflex * 0.68;

      // Organic delicate velvet ruffle along outer rim
      const wave =
        Math.sin(u * Math.PI * opts.waveFreq + opts.seed) *
        opts.edgeWave *
        Math.pow(v, 1.7) *
        (0.35 + 0.65 * Math.abs(u));

      const y = baseY + centerDip + cusp * 0.35;
      const z = baseZ + cupZ + rimCurl + wave + cusp * 0.95;

      positions.push(x, y, z);
      uvs.push(uNorm, v);

      // Smooth three-stop botanical pigment shift from throat to delicate outer edge
      if (v < 0.42) {
        tmpColor.lerpColors(opts.baseColor, opts.midColor, v / 0.42);
      } else {
        tmpColor.lerpColors(opts.midColor, opts.edgeColor, Math.pow((v - 0.42) / 0.58, 0.85));
      }
      // Subtle edge brightening along top sides for velvety backlight catch
      const edgeLift = 1 + Math.pow(Math.abs(u), 2) * v * 0.08;
      colors.push(
        Math.min(1, tmpColor.r * edgeLift),
        Math.min(1, tmpColor.g * edgeLift),
        Math.min(1, tmpColor.b * edgeLift)
      );
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = a + 1;
      const c = a + (uSegs + 1);
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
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

function createSepalGeometry(): THREE.BufferGeometry {
  const uSegs = 4;
  const vSegs = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const baseCol = new THREE.Color('#1f4329');
  const tipCol = new THREE.Color('#477847');
  const tmp = new THREE.Color();

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const width = 0.09 * Math.sin(Math.pow(1 - v, 0.7) * Math.PI * 0.5) * (1 + Math.sin(v * Math.PI) * 0.45);
    const y = v * 0.34;
    const z = Math.sin(v * Math.PI * 0.72) * 0.09 + Math.pow(v, 2.2) * 0.14;

    for (let iu = 0; iu <= uSegs; iu++) {
      const uNorm = iu / uSegs;
      const u = uNorm * 2 - 1;
      positions.push(u * width, y, z - (1 - u * u) * 0.015 * (1 - v));
      uvs.push(uNorm, v);
      tmp.lerpColors(baseCol, tipCol, v);
      colors.push(tmp.r, tmp.g, tmp.b);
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
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface RoseGeometrySet {
  inner: THREE.BufferGeometry;
  mid: THREE.BufferGeometry;
  outer: THREE.BufferGeometry;
  calyx: THREE.BufferGeometry;
  dispose: () => void;
}

/**
 * Builds a complete multi-whorl sculptural rose divided into inner/mid/outer layers
 * so GSAP can organically bloom each whorl open with only 4 draw calls per rose.
 */
export function buildRoseGeometrySet(palette: RosePalette): RoseGeometrySet {
  const baseColor = new THREE.Color(palette.base);
  const midColor = new THREE.Color(palette.mid);
  const edgeColor = new THREE.Color(palette.edge);

  const innerParts: THREE.BufferGeometry[] = [];
  const midParts: THREE.BufferGeometry[] = [];
  const outerParts: THREE.BufferGeometry[] = [];

  const dummy = new THREE.Object3D();

  // Inner tightly coiled spiral bud (9 petals including tiny heart petals)
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const petal = createRosePetalGeometry({
      width: 0.14 + t * 0.16,
      length: 0.24 + t * 0.13,
      cup: 0.18 + t * 0.08,
      reflex: 0.03 + t * 0.09,
      tipPoint: 0.01 + t * 0.02,
      edgeWave: 0.012 + t * 0.014,
      waveFreq: 1.5,
      seed: i * 1.7,
      baseColor,
      midColor,
      edgeColor,
      uSegs: 5,
      vSegs: 7,
    });

    const angle = i * GOLDEN_ANGLE;
    const radius = 0.016 + t * 0.072;
    const tilt = 0.12 + t * 0.34;
    dummy.position.set(Math.sin(angle) * radius, 0.035 + (1 - t) * 0.03, Math.cos(angle) * radius);
    dummy.rotation.set(tilt, angle, 0.14 * (i % 2 === 0 ? 1 : -1) * (1 - t * 0.4), 'YXZ');
    dummy.updateMatrix();
    petal.applyMatrix4(dummy.matrix);
    innerParts.push(petal);
  }

  // Middle lush cupped whorl (9 petals)
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const idx = i + 9;
    const petal = createRosePetalGeometry({
      width: 0.3 + t * 0.09,
      length: 0.36 + t * 0.07,
      cup: 0.22 - t * 0.04,
      reflex: 0.13 + t * 0.09,
      tipPoint: 0.038 + t * 0.016,
      edgeWave: 0.024 + (i % 3) * 0.008,
      waveFreq: 2.0,
      seed: idx * 2.13,
      baseColor,
      midColor,
      edgeColor,
      uSegs: 6,
      vSegs: 8,
    });

    const angle = idx * GOLDEN_ANGLE;
    const radius = 0.088 + t * 0.056;
    const tilt = 0.5 + t * 0.28;
    dummy.position.set(Math.sin(angle) * radius, 0.02 - t * 0.02, Math.cos(angle) * radius);
    dummy.rotation.set(tilt, angle, Math.sin(idx * 1.9) * 0.07, 'YXZ');
    dummy.updateMatrix();
    petal.applyMatrix4(dummy.matrix);
    midParts.push(petal);
  }

  // Outer reflexed velvet petals (10 petals)
  for (let i = 0; i < 10; i++) {
    const t = i / 9;
    const idx = i + 18;
    const petal = createRosePetalGeometry({
      width: 0.39 + t * 0.07,
      length: 0.43 + t * 0.06,
      cup: 0.15 - t * 0.04,
      reflex: 0.24 + t * 0.11,
      tipPoint: 0.055 + (i % 2) * 0.015,
      edgeWave: 0.034 + (i % 3) * 0.009,
      waveFreq: 2.2,
      seed: idx * 1.41,
      baseColor,
      midColor,
      edgeColor,
      uSegs: 6,
      vSegs: 8,
    });

    const angle = idx * GOLDEN_ANGLE;
    const radius = 0.145 + t * 0.052;
    const tilt = 0.84 + t * 0.32;
    dummy.position.set(Math.sin(angle) * radius, -0.015 - t * 0.032, Math.cos(angle) * radius);
    dummy.rotation.set(tilt, angle, Math.sin(idx * 2.4) * 0.09, 'YXZ');
    dummy.updateMatrix();
    petal.applyMatrix4(dummy.matrix);
    outerParts.push(petal);
  }

  // Sculpted green calyx receptacle + 5 arching sepals
  const calyxParts: THREE.BufferGeometry[] = [];
  const urnPoints = [
    new THREE.Vector2(0.034, -0.22),
    new THREE.Vector2(0.042, -0.14),
    new THREE.Vector2(0.098, -0.07),
    new THREE.Vector2(0.118, -0.015),
    new THREE.Vector2(0.092, 0.03),
    new THREE.Vector2(0.001, 0.03),
  ];
  const urn = new THREE.LatheGeometry(urnPoints, 12);
  const urnCount = urn.getAttribute('position').count;
  const urnCols = new Float32Array(urnCount * 3);
  const cDark = new THREE.Color('#1d3e27');
  const cLight = new THREE.Color('#3c683d');
  const cTmp = new THREE.Color();
  const posAttr = urn.getAttribute('position');
  for (let i = 0; i < urnCount; i++) {
    const h = THREE.MathUtils.clamp((posAttr.getY(i) + 0.22) / 0.25, 0, 1);
    cTmp.lerpColors(cDark, cLight, h);
    urnCols[i * 3] = cTmp.r;
    urnCols[i * 3 + 1] = cTmp.g;
    urnCols[i * 3 + 2] = cTmp.b;
  }
  urn.setAttribute('color', new THREE.BufferAttribute(urnCols, 3));
  calyxParts.push(urn);

  for (let i = 0; i < 5; i++) {
    const sepal = createSepalGeometry();
    const ang = (i / 5) * Math.PI * 2 + 0.28;
    dummy.position.set(Math.sin(ang) * 0.1, -0.04, Math.cos(ang) * 0.1);
    dummy.rotation.set(1.36 + (i % 2) * 0.08, ang, 0, 'YXZ');
    dummy.updateMatrix();
    sepal.applyMatrix4(dummy.matrix);
    calyxParts.push(sepal);
  }

  const inner = safeMerge(innerParts);
  const mid = safeMerge(midParts);
  const outer = safeMerge(outerParts);
  const calyx = safeMerge(calyxParts);
  for (const g of [...innerParts, ...midParts, ...outerParts, ...calyxParts]) g.dispose();

  return {
    inner,
    mid,
    outer,
    calyx,
    dispose: () => {
      inner.dispose();
      mid.dispose();
      outer.dispose();
      calyx.dispose();
    },
  };
}

/**
 * Generates a deeply cupped, thick satin tulip petal with a graceful S-curve belly
 * and gentle central keel ridge.
 */
function createTulipPetalGeometry(
  width: number,
  length: number,
  cup: number,
  flare: number,
  baseColor: THREE.Color,
  midColor: THREE.Color,
  edgeColor: THREE.Color
): THREE.BufferGeometry {
  const uSegs = 6;
  const vSegs = 9;
  const positions: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  const tmp = new THREE.Color();

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    // Plump oval lower belly tapering softly to a rounded-pointed tulip apex
    const wProfile = Math.sin(Math.pow(v, 0.78) * Math.PI) * (0.85 + 0.22 * Math.sin(v * Math.PI * 0.85));
    const halfW = width * 0.5 * Math.max(0.06, wProfile);

    // Classic goblet tulip S-curve profile
    const bellyOut = Math.sin(v * Math.PI * 0.88) * cup;
    const tipHook = -Math.pow(Math.max(0, v - 0.62) / 0.38, 1.85) * cup * 0.38 + Math.pow(v, 2.6) * flare;
    const y = v * length;

    for (let iu = 0; iu <= uSegs; iu++) {
      const uNorm = iu / uSegs;
      const u = uNorm * 2 - 1;
      const x = u * halfW;

      // Deep spoon cavity + delicate central keel spine
      const spoonDepth = (1 - u * u) * cup * Math.sin(v * Math.PI * 0.92) * 0.72;
      const keel = Math.exp(-u * u * 22) * 0.016 * Math.sin(v * Math.PI);
      const z = bellyOut * 0.42 + spoonDepth + keel + tipHook;

      positions.push(x, y, z);
      uvs.push(uNorm, v);

      if (v < 0.34) {
        tmp.lerpColors(baseColor, midColor, v / 0.34);
      } else {
        tmp.lerpColors(midColor, edgeColor, Math.pow((v - 0.34) / 0.66, 0.92));
      }
      colors.push(tmp.r, tmp.g, tmp.b);
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = a + 1;
      const c = a + (uSegs + 1);
      const d = c + 1;
      indices.push(a, d, b, a, c, d);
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

export interface TulipGeometrySet {
  inner: THREE.BufferGeometry;
  outer: THREE.BufferGeometry;
  center: THREE.BufferGeometry;
  dispose: () => void;
}

export function buildTulipGeometrySet(palette: TulipPalette): TulipGeometrySet {
  const baseColor = new THREE.Color(palette.base);
  const midColor = new THREE.Color(palette.mid);
  const edgeColor = new THREE.Color(palette.edge);

  const innerParts: THREE.BufferGeometry[] = [];
  const outerParts: THREE.BufferGeometry[] = [];
  const dummy = new THREE.Object3D();

  for (let i = 0; i < 3; i++) {
    const pIn = createTulipPetalGeometry(0.35, 0.64, 0.16, 0.04, baseColor, midColor, edgeColor);
    const ang = (i / 3) * Math.PI * 2;
    dummy.position.set(Math.sin(ang) * 0.055, 0, Math.cos(ang) * 0.055);
    dummy.rotation.set(0.18, ang, 0, 'YXZ');
    dummy.updateMatrix();
    pIn.applyMatrix4(dummy.matrix);
    innerParts.push(pIn);

    const pOut = createTulipPetalGeometry(0.41, 0.67, 0.19, 0.12, baseColor, midColor, edgeColor);
    const angOut = ang + Math.PI / 3;
    dummy.position.set(Math.sin(angOut) * 0.082, -0.015, Math.cos(angOut) * 0.082);
    dummy.rotation.set(0.32, angOut, 0, 'YXZ');
    dummy.updateMatrix();
    pOut.applyMatrix4(dummy.matrix);
    outerParts.push(pOut);
  }

  // Sculpted pistil + 6 delicate golden/dark stamens nestled inside the tulip cup
  const centerParts: THREE.BufferGeometry[] = [];
  const pistil = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.03, 0),
      new THREE.Vector2(0.042, 0.1),
      new THREE.Vector2(0.028, 0.24),
      new THREE.Vector2(0.05, 0.28),
      new THREE.Vector2(0.001, 0.29),
    ],
    10
  );
  const pCol = new THREE.Color('#7ca355');
  const pCount = pistil.getAttribute('position').count;
  const pCols = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pCols[i * 3] = pCol.r;
    pCols[i * 3 + 1] = pCol.g;
    pCols[i * 3 + 2] = pCol.b;
  }
  pistil.setAttribute('color', new THREE.BufferAttribute(pCols, 3));
  centerParts.push(pistil);

  const stamenColor = new THREE.Color(palette.stamen);
  const antherDark = new THREE.Color('#3b2a1a');
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const filCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.sin(ang) * 0.042, 0.02, Math.cos(ang) * 0.042),
      new THREE.Vector3(Math.sin(ang) * 0.072, 0.15, Math.cos(ang) * 0.072),
      new THREE.Vector3(Math.sin(ang) * 0.062, 0.25, Math.cos(ang) * 0.062),
    ]);
    const fil = new THREE.TubeGeometry(filCurve, 6, 0.008, 6, false);
    const fCount = fil.getAttribute('position').count;
    const fCols = new Float32Array(fCount * 3);
    for (let k = 0; k < fCount; k++) {
      fCols[k * 3] = stamenColor.r;
      fCols[k * 3 + 1] = stamenColor.g;
      fCols[k * 3 + 2] = stamenColor.b;
    }
    fil.setAttribute('color', new THREE.BufferAttribute(fCols, 3));
    centerParts.push(fil);

    const anther = new THREE.CapsuleGeometry(0.016, 0.065, 4, 8);
    anther.translate(Math.sin(ang) * 0.062, 0.275, Math.cos(ang) * 0.062);
    const aCount = anther.getAttribute('position').count;
    const aCols = new Float32Array(aCount * 3);
    const ac = i % 2 === 0 ? stamenColor : antherDark.clone().lerp(stamenColor, 0.65);
    for (let k = 0; k < aCount; k++) {
      aCols[k * 3] = ac.r;
      aCols[k * 3 + 1] = ac.g;
      aCols[k * 3 + 2] = ac.b;
    }
    anther.setAttribute('color', new THREE.BufferAttribute(aCols, 3));
    centerParts.push(anther);
  }

  // Green tulip cup collar base for clean stem connection
  const collar = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.036, -0.14),
      new THREE.Vector2(0.048, -0.05),
      new THREE.Vector2(0.115, 0.01),
      new THREE.Vector2(0.001, 0.02),
    ],
    12
  );
  const colColor = new THREE.Color('#325c42');
  const ccCount = collar.getAttribute('position').count;
  const ccCols = new Float32Array(ccCount * 3);
  for (let i = 0; i < ccCount; i++) {
    ccCols[i * 3] = colColor.r;
    ccCols[i * 3 + 1] = colColor.g;
    ccCols[i * 3 + 2] = colColor.b;
  }
  collar.setAttribute('color', new THREE.BufferAttribute(ccCols, 3));
  centerParts.push(collar);

  const inner = safeMerge(innerParts);
  const outer = safeMerge(outerParts);
  const center = safeMerge(centerParts);
  for (const g of [...innerParts, ...outerParts, ...centerParts]) g.dispose();

  return {
    inner,
    outer,
    center,
    dispose: () => {
      inner.dispose();
      outer.dispose();
      center.dispose();
    },
  };
}

/**
 * Generates a variable-radius organic curved stem along a CatmullRomCurve3.
 */
export function createTaperedStemGeometry(
  curve: THREE.CatmullRomCurve3,
  radiusBottom: number,
  radiusTop: number,
  tubularSegments = 18,
  radialSegments = 7
): THREE.BufferGeometry {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    const p = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const r = THREE.MathUtils.lerp(radiusBottom, radiusTop, t);

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);

      normal.x = cos * N.x + sin * B.x;
      normal.y = cos * N.y + sin * B.y;
      normal.z = cos * N.z + sin * B.z;
      normal.normalize();

      vertex.x = p.x + r * normal.x;
      vertex.y = p.y + r * normal.y;
      vertex.z = p.z + r * normal.z;

      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(normal.x, normal.y, normal.z);
      uvs.push(j / radialSegments, t);
    }
  }

  for (let j = 1; j <= tubularSegments; j++) {
    for (let i = 1; i <= radialSegments; i++) {
      const a = (radialSegments + 1) * (j - 1) + (i - 1);
      const b = (radialSegments + 1) * j + (i - 1);
      const c = (radialSegments + 1) * j + i;
      const d = (radialSegments + 1) * (j - 1) + i;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

/**
 * Generates an arched ovate rose leaf with slight V-fold trough and serrated-wave edge.
 */
export function createRoseLeafGeometry(length = 0.56, width = 0.34): THREE.BufferGeometry {
  const uSegs = 8;
  const vSegs = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const baseProfile = Math.sin(Math.pow(v, 0.68) * Math.PI);
    const serration = 1 + Math.sin(v * Math.PI * 10) * 0.065 * Math.sin(v * Math.PI);
    const halfW = width * 0.5 * baseProfile * serration;
    const archY = Math.sin(v * Math.PI * 0.78) * length * 0.16 - Math.pow(v, 2.2) * length * 0.24;
    const forwardZ = v * length;

    for (let iu = 0; iu <= uSegs; iu++) {
      const uNorm = iu / uSegs;
      const u = uNorm * 2 - 1;
      const x = u * halfW;
      const vFold = Math.abs(u) * 0.045 * baseProfile;
      const marginRipple = Math.sin(v * Math.PI * 4) * Math.pow(Math.abs(u), 2) * 0.012;
      positions.push(x, archY + vFold + marginRipple, forwardZ);
      uvs.push(uNorm, v);
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = a + 1;
      const c = a + (uSegs + 1);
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
 * Generates a long arching concave tulip lance leaf.
 */
export function createTulipLeafGeometry(length = 1.48, width = 0.28): THREE.BufferGeometry {
  const uSegs = 6;
  const vSegs = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const profile = Math.pow(Math.sin(Math.pow(v, 0.58) * Math.PI), 0.72);
    const halfW = width * 0.5 * Math.max(0.02, profile);
    const y = v * length;
    const zCurve = Math.sin(v * Math.PI * 0.75) * 0.14 + Math.pow(v, 2.15) * 0.42;

    for (let iu = 0; iu <= uSegs; iu++) {
      const uNorm = iu / uSegs;
      const u = uNorm * 2 - 1;
      const x = u * halfW;
      const trough = -Math.pow(1 - Math.abs(u), 1.4) * 0.055 * profile;
      const wave = Math.sin(v * Math.PI * 3.0) * 0.018 * Math.abs(u) * v;
      positions.push(x, y, zCurve + trough + wave);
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

/**
 * Generates a rounded silver-dollar eucalyptus leaf with gentle cupping.
 */
export function createEucalyptusLeafGeometry(radius = 0.145): THREE.BufferGeometry {
  const uSegs = 6;
  const vSegs = 6;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const z = (v - 0.5) * radius * 2.05;
    const halfW = radius * Math.sqrt(Math.max(0.001, 1 - Math.pow(v * 2 - 1, 2)));
    for (let iu = 0; iu <= uSegs; iu++) {
      const uNorm = iu / uSegs;
      const u = uNorm * 2 - 1;
      const x = u * halfW;
      const cup = (u * u + (v * 2 - 1) * (v * 2 - 1)) * radius * 0.28;
      positions.push(x, cup, z + radius * 0.9);
      uvs.push(uNorm, v);
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = a + 1;
      const c = a + (uSegs + 1);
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
 * Builds an instancing-ready 5-petal cupped decorative floret (for sapphire forget-me-nots and baby's breath).
 */
export function createTinyFloretGeometry(
  petalCount = 5,
  petalLength = 0.088,
  petalWidth = 0.068,
  cupAmount = 0.032
): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const dummy = new THREE.Object3D();

  for (let p = 0; p < petalCount; p++) {
    const uSegs = 4;
    const vSegs = 4;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      const halfW = petalWidth * 0.5 * Math.sin(Math.pow(v, 0.62) * Math.PI * 0.96);
      const r = 0.012 + v * petalLength;
      const y = Math.sin(v * Math.PI * 0.72) * cupAmount;
      for (let iu = 0; iu <= uSegs; iu++) {
        const uNorm = iu / uSegs;
        const u = uNorm * 2 - 1;
        positions.push(u * halfW, y - (1 - u * u) * cupAmount * 0.25 * v, r);
        uvs.push(uNorm, v);
      }
    }

    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * (uSegs + 1) + iu;
        const b = a + 1;
        const c = a + (uSegs + 1);
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    pg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    pg.setIndex(indices);
    pg.computeVertexNormals();

    dummy.position.set(0, 0, 0);
    dummy.rotation.set(-0.24, (p / petalCount) * Math.PI * 2, 0, 'YXZ');
    dummy.updateMatrix();
    pg.applyMatrix4(dummy.matrix);
    parts.push(pg);
  }

  const merged = safeMerge(parts);
  for (const p of parts) p.dispose();
  return merged;
}

/**
 * Builds an instancing-ready 12-petal radial chamomile / daisy blossom ring.
 */
export function createDaisyPetalsGeometry(
  petalCount = 12,
  petalLength = 0.145,
  petalWidth = 0.044
): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const dummy = new THREE.Object3D();

  for (let p = 0; p < petalCount; p++) {
    const uSegs = 2;
    const vSegs = 5;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;
      const halfW = petalWidth * 0.5 * Math.sin(Math.pow(v, 0.65) * Math.PI);
      const r = 0.036 + v * petalLength;
      const y = Math.sin(v * Math.PI * 0.85) * 0.018 - Math.pow(v, 2.2) * 0.024;
      for (let iu = 0; iu <= uSegs; iu++) {
        const uNorm = iu / uSegs;
        const u = uNorm * 2 - 1;
        positions.push(u * halfW, y, r);
        uvs.push(uNorm, v);
      }
    }

    for (let iv = 0; iv < vSegs; iv++) {
      for (let iu = 0; iu < uSegs; iu++) {
        const a = iv * (uSegs + 1) + iu;
        const b = a + 1;
        const c = a + (uSegs + 1);
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    pg.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    pg.setIndex(indices);
    pg.computeVertexNormals();

    dummy.position.set(0, 0, 0);
    dummy.rotation.set(0.08 + (p % 2) * 0.06, (p / petalCount) * Math.PI * 2, 0, 'YXZ');
    dummy.updateMatrix();
    pg.applyMatrix4(dummy.matrix);
    parts.push(pg);
  }

  const merged = safeMerge(parts);
  for (const p of parts) p.dispose();
  return merged;
}
