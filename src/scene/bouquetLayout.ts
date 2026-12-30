import * as THREE from 'three';

export interface RosePlacement {
  id: number;
  paletteIndex: number;
  headPos: [number, number, number];
  scale: number;
  tiltAngle: number; // extra slight roll/pitch
  spin: number;
  revealDelay: number;
  swayPhase: number;
  stemBottomOffset: [number, number];
}

export interface TulipPlacement {
  id: number;
  paletteIndex: number;
  headPos: [number, number, number];
  scale: number;
  spin: number;
  revealDelay: number;
  swayPhase: number;
  stemBottomOffset: [number, number];
  bowFactor: number;
}

export interface LeafPlacement {
  position: [number, number, number];
  rotation: [number, number, number];
  scale: number;
  kind: 'rose' | 'tulip';
  tint: string;
}

export interface EucalyptusSprig {
  curvePoints: THREE.Vector3[];
  leafPositions: {
    pos: THREE.Vector3;
    quat: THREE.Quaternion;
    scale: number;
  }[];
  swayPhase: number;
}

export interface FillerSpray {
  stemPoints: THREE.Vector3[];
  floretPos: THREE.Vector3;
  floretQuat: THREE.Quaternion;
  floretScale: number;
  colorVariant: number;
}

export interface DaisyPlacement {
  stemPoints: THREE.Vector3[];
  headPos: THREE.Vector3;
  headQuat: THREE.Quaternion;
  scale: number;
}

export interface BouquetLayout {
  ribbonY: number;
  roses: RosePlacement[];
  tulips: TulipPlacement[];
  leaves: LeafPlacement[];
  eucalyptusSprigs: EucalyptusSprig[];
  forgetMeNots: FillerSpray[];
  babysBreath: FillerSpray[];
  daisies: DaisyPlacement[];
  extraStems: THREE.Vector3[][];
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function quatFromUpDirection(dir: THREE.Vector3, spin = 0): THREE.Quaternion {
  const up = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());
  const spinQ = new THREE.Quaternion().setFromAxisAngle(dir.clone().normalize(), spin);
  return spinQ.multiply(q);
}

/**
 * Generates a deterministic, art-directed 360° couture bouquet composition
 * with clean radial balance, natural asymmetry, and zero floating stems.
 */
export function createBouquetLayout(): BouquetLayout {
  const rand = mulberry32(155007);
  const ribbonY = -0.58;
  const stemBottomY = -1.78;

  // 9 Hero Roses (palettes: 0=crimson, 1=coral, 2=cream, 3=plum)
  const roses: RosePlacement[] = [
    { id: 0, paletteIndex: 0, headPos: [0.02, 1.44, 0.14], scale: 1.24, tiltAngle: 0.08, spin: 0.4, revealDelay: 0.0, swayPhase: 0.2, stemBottomOffset: [0.0, 0.0] },
    { id: 1, paletteIndex: 2, headPos: [-0.62, 1.12, 0.56], scale: 1.12, tiltAngle: 0.12, spin: 1.8, revealDelay: 0.16, swayPhase: 1.4, stemBottomOffset: [0.16, -0.14] },
    { id: 2, paletteIndex: 1, headPos: [0.64, 1.08, 0.52], scale: 1.11, tiltAngle: 0.1, spin: 2.9, revealDelay: 0.24, swayPhase: 2.7, stemBottomOffset: [-0.15, -0.12] },
    { id: 3, paletteIndex: 3, headPos: [-0.96, 0.94, -0.14], scale: 1.06, tiltAngle: 0.15, spin: 0.9, revealDelay: 0.34, swayPhase: 3.9, stemBottomOffset: [0.22, 0.04] },
    { id: 4, paletteIndex: 2, headPos: [0.95, 0.98, -0.16], scale: 1.04, tiltAngle: 0.12, spin: 4.1, revealDelay: 0.38, swayPhase: 4.8, stemBottomOffset: [-0.21, 0.05] },
    { id: 5, paletteIndex: 1, headPos: [-0.48, 1.18, -0.74], scale: 1.08, tiltAngle: 0.1, spin: 3.4, revealDelay: 0.44, swayPhase: 5.5, stemBottomOffset: [0.12, 0.18] },
    { id: 6, paletteIndex: 0, headPos: [0.54, 1.16, -0.70], scale: 1.07, tiltAngle: 0.11, spin: 5.1, revealDelay: 0.48, swayPhase: 0.9, stemBottomOffset: [-0.14, 0.16] },
    { id: 7, paletteIndex: 3, headPos: [-0.04, 0.80, 0.88], scale: 0.95, tiltAngle: 0.16, spin: 2.2, revealDelay: 0.54, swayPhase: 2.1, stemBottomOffset: [0.02, -0.22] },
    { id: 8, paletteIndex: 2, headPos: [0.02, 1.32, -0.60], scale: 0.98, tiltAngle: 0.08, spin: 0.7, revealDelay: 0.58, swayPhase: 3.4, stemBottomOffset: [-0.03, 0.17] },
  ];

  // 8 Sculpted Tulips (palettes: 0=apricot, 1=sapphire #155EEF, 2=lavender, 3=butter, 4=magenta)
  const tulips: TulipPlacement[] = [
    { id: 0, paletteIndex: 0, headPos: [-0.56, 1.62, 0.08], scale: 1.05, spin: 0.8, revealDelay: 0.2, swayPhase: 0.6, stemBottomOffset: [0.14, -0.04], bowFactor: 0.22 },
    { id: 1, paletteIndex: 1, headPos: [0.52, 1.58, 0.18], scale: 1.1, spin: 2.1, revealDelay: 0.28, swayPhase: 1.9, stemBottomOffset: [-0.13, -0.06], bowFactor: 0.24 },
    { id: 2, paletteIndex: 2, headPos: [0.06, 1.72, -0.28], scale: 1.02, spin: 4.3, revealDelay: 0.36, swayPhase: 3.1, stemBottomOffset: [-0.02, 0.09], bowFactor: 0.18 },
    { id: 3, paletteIndex: 3, headPos: [0.92, 1.24, 0.34], scale: 0.96, spin: 1.2, revealDelay: 0.44, swayPhase: 4.2, stemBottomOffset: [-0.22, -0.09], bowFactor: 0.28 },
    { id: 4, paletteIndex: 4, headPos: [-0.88, 1.28, 0.28], scale: 0.98, spin: 3.5, revealDelay: 0.48, swayPhase: 5.1, stemBottomOffset: [0.21, -0.08], bowFactor: 0.27 },
    { id: 5, paletteIndex: 1, headPos: [-0.76, 1.44, -0.54], scale: 0.96, spin: 0.3, revealDelay: 0.56, swayPhase: 2.5, stemBottomOffset: [0.18, 0.14], bowFactor: 0.26 },
    { id: 6, paletteIndex: 3, headPos: [0.76, 1.38, -0.52], scale: 0.94, spin: 5.0, revealDelay: 0.62, swayPhase: 1.1, stemBottomOffset: [-0.18, 0.13], bowFactor: 0.25 },
    { id: 7, paletteIndex: 2, headPos: [0.40, 0.90, 0.84], scale: 0.9, spin: 2.7, revealDelay: 0.66, swayPhase: 3.8, stemBottomOffset: [-0.08, -0.21], bowFactor: 0.29 },
  ];

  // Rose collar leaves + sinuous tulip lance leaves
  const leaves: LeafPlacement[] = [];
  const leafTints = ['#234a31', '#2c5a3b', '#336646', '#1e3f2a'];
  for (let i = 0; i < 22; i++) {
    const theta = (i / 22) * Math.PI * 2 + (rand() - 0.5) * 0.18;
    const tier = i % 2;
    const radius = tier === 0 ? 0.88 + rand() * 0.18 : 0.66 + rand() * 0.16;
    const y = tier === 0 ? 0.42 + rand() * 0.24 : 0.68 + rand() * 0.26;
    leaves.push({
      position: [Math.sin(theta) * radius, y, Math.cos(theta) * radius],
      rotation: [0.42 + tier * 0.16 + rand() * 0.2, theta, (rand() - 0.5) * 0.35],
      scale: tier === 0 ? 0.95 + rand() * 0.35 : 0.78 + rand() * 0.25,
      kind: 'rose',
      tint: leafTints[Math.floor(rand() * leafTints.length)],
    });
  }

  const tulipLeafTints = ['#315f51', '#3b6e5e', '#285247'];
  for (let i = 0; i < 10; i++) {
    const theta = (i / 10) * Math.PI * 2 + 0.25 + (rand() - 0.5) * 0.2;
    const radius = 0.38 + rand() * 0.22;
    leaves.push({
      position: [Math.sin(theta) * radius, -0.15 + rand() * 0.15, Math.cos(theta) * radius],
      rotation: [0.36 + rand() * 0.18, theta, (rand() - 0.5) * 0.22],
      scale: 0.9 + rand() * 0.3,
      kind: 'tulip',
      tint: tulipLeafTints[Math.floor(rand() * tulipLeafTints.length)],
    });
  }

  // 6 graceful arching eucalyptus sprigs extending past the floral silhouette
  const eucalyptusSprigs: EucalyptusSprig[] = [];
  const eucAngles = [0.45, 1.38, 2.42, 3.35, 4.48, 5.42];
  for (let s = 0; s < eucAngles.length; s++) {
    const theta = eucAngles[s] + (rand() - 0.5) * 0.18;
    const reach = 1.48 + rand() * 0.28;
    const tipY = 1.56 + (s % 2) * 0.36 + rand() * 0.22;
    const p0 = new THREE.Vector3(Math.sin(theta) * 0.09, ribbonY - 0.45, Math.cos(theta) * 0.09);
    const p1 = new THREE.Vector3(Math.sin(theta) * 0.26, 0.2, Math.cos(theta) * 0.26);
    const p2 = new THREE.Vector3(Math.sin(theta) * (reach * 0.66), 1.05 + rand() * 0.16, Math.cos(theta) * (reach * 0.66));
    const p3 = new THREE.Vector3(Math.sin(theta) * reach, tipY, Math.cos(theta) * reach);
    const curve = new THREE.CatmullRomCurve3([p0, p1, p2, p3]);

    const leafPositions: EucalyptusSprig['leafPositions'] = [];
    const pairs = 7;
    for (let k = 1; k <= pairs; k++) {
      const t = 0.32 + (k / pairs) * 0.66;
      const pt = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const side = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();
      if (side.lengthSq() < 0.01) side.set(1, 0, 0);
      const leafScale = 1.15 - (k / pairs) * 0.55;
      for (const dir of [-1, 1]) {
        const leafDir = side
          .clone()
          .multiplyScalar(dir)
          .addScaledVector(tan, 0.35)
          .add(new THREE.Vector3(0, 0.25, 0))
          .normalize();
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), leafDir);
        leafPositions.push({
          pos: pt.clone().addScaledVector(side, dir * 0.02),
          quat,
          scale: leafScale * (0.9 + rand() * 0.22),
        });
      }
    }

    eucalyptusSprigs.push({
      curvePoints: [p0, p1, p2, p3],
      leafPositions,
      swayPhase: rand() * Math.PI * 2,
    });
  }

  // Sapphire Forget-Me-Nots (Myosotis) — branching sprays echoing #155EEF
  const forgetMeNots: FillerSpray[] = [];
  for (let i = 0; i < 12; i++) {
    const theta = (i / 12) * Math.PI * 2 + 0.16 + (rand() - 0.5) * 0.28;
    const baseR = 0.72 + rand() * 0.56;
    const baseY = 1.12 + rand() * 0.52;
    const clusterCenter = new THREE.Vector3(Math.sin(theta) * baseR, baseY, Math.cos(theta) * baseR);
    const stemBase = new THREE.Vector3(Math.sin(theta) * 0.1, ribbonY - 0.35, Math.cos(theta) * 0.1);
    const stemMid = new THREE.Vector3(Math.sin(theta) * (baseR * 0.42), 0.35 + rand() * 0.15, Math.cos(theta) * (baseR * 0.42));

    const floretsInSpray = 6 + Math.floor(rand() * 2);
    for (let f = 0; f < floretsInSpray; f++) {
      const offset = new THREE.Vector3(
        (rand() - 0.5) * 0.34,
        (rand() - 0.3) * 0.28,
        (rand() - 0.5) * 0.34
      );
      const pos = clusterCenter.clone().add(offset);
      const outDir = pos.clone().sub(new THREE.Vector3(0, 0.3, 0)).normalize();
      forgetMeNots.push({
        stemPoints: [
          stemBase,
          stemMid,
          clusterCenter.clone().lerp(pos, 0.45),
          pos,
        ],
        floretPos: pos,
        floretQuat: quatFromUpDirection(outDir, rand() * Math.PI * 2),
        floretScale: 0.78 + rand() * 0.42,
        colorVariant: rand(),
      });
    }
  }

  // Baby's Breath (Gypsophila) — airy ivory star clusters sparkling around edges
  const babysBreath: FillerSpray[] = [];
  for (let i = 0; i < 14; i++) {
    const theta = (i / 14) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const baseR = 0.85 + rand() * 0.55;
    const baseY = 0.96 + rand() * 0.78;
    const clusterCenter = new THREE.Vector3(Math.sin(theta) * baseR, baseY, Math.cos(theta) * baseR);
    const stemBase = new THREE.Vector3(Math.sin(theta) * 0.12, ribbonY - 0.28, Math.cos(theta) * 0.12);
    const stemMid = new THREE.Vector3(Math.sin(theta) * (baseR * 0.48), 0.32 + rand() * 0.18, Math.cos(theta) * (baseR * 0.48));

    const count = 7;
    for (let f = 0; f < count; f++) {
      const offset = new THREE.Vector3(
        (rand() - 0.5) * 0.42,
        (rand() - 0.35) * 0.34,
        (rand() - 0.5) * 0.42
      );
      const pos = clusterCenter.clone().add(offset);
      const outDir = pos.clone().sub(new THREE.Vector3(0, 0.25, 0)).normalize();
      babysBreath.push({
        stemPoints: [stemBase, stemMid, clusterCenter.clone().lerp(pos, 0.38), pos],
        floretPos: pos,
        floretQuat: quatFromUpDirection(outDir, rand() * Math.PI * 2),
        floretScale: 0.62 + rand() * 0.46,
        colorVariant: rand(),
      });
    }
  }

  // 16 Chamomile / Daisy accent blooms tucked gracefully around mid/lower perimeter
  const daisies: DaisyPlacement[] = [];
  for (let i = 0; i < 16; i++) {
    const theta = (i / 16) * Math.PI * 2 + 0.09 + (rand() - 0.5) * 0.16;
    const r = 1.02 + (i % 2) * 0.2 + rand() * 0.1;
    const y = 0.72 + (i % 3) * 0.14 + rand() * 0.12;
    const headPos = new THREE.Vector3(Math.sin(theta) * r, y, Math.cos(theta) * r);
    const outDir = headPos.clone().sub(new THREE.Vector3(0, 0.28, 0)).normalize();
    daisies.push({
      stemPoints: [
        new THREE.Vector3(Math.sin(theta) * 0.14, ribbonY - 0.35, Math.cos(theta) * 0.14),
        new THREE.Vector3(Math.sin(theta) * 0.45, 0.15, Math.cos(theta) * 0.45),
        headPos.clone(),
      ],
      headPos,
      headQuat: quatFromUpDirection(outDir, rand() * Math.PI * 2),
      scale: 0.85 + rand() * 0.35,
    });
  }

  // Exposed lower stems radiating slightly from the cinched ribbon waist
  const extraStems: THREE.Vector3[][] = [];
  for (let i = 0; i < 18; i++) {
    const theta = (i / 18) * Math.PI * 2 + (rand() - 0.5) * 0.16;
    const rTop = 0.07 + rand() * 0.1;
    const rBot = 0.22 + rand() * 0.19;
    const botY = stemBottomY + rand() * 0.22;
    const twist = 0.26;
    extraStems.push([
      new THREE.Vector3(Math.sin(theta) * rTop, ribbonY + 0.16, Math.cos(theta) * rTop),
      new THREE.Vector3(Math.sin(theta + twist * 0.4) * (rTop * 0.9), ribbonY - 0.25, Math.cos(theta + twist * 0.4) * (rTop * 0.9)),
      new THREE.Vector3(Math.sin(theta + twist) * rBot, botY, Math.cos(theta + twist) * rBot),
    ]);
  }

  return {
    ribbonY,
    roses,
    tulips,
    leaves,
    eucalyptusSprigs,
    forgetMeNots,
    babysBreath,
    daisies,
    extraStems,
  };
}
