import { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import gsap from 'gsap';
import * as THREE from 'three';
import type { BotanicalTextureSet } from './geometry/textures';
import {
  buildRoseGeometrySet,
  buildTulipGeometrySet,
  createTaperedStemGeometry,
  createRoseLeafGeometry,
  createTulipLeafGeometry,
  createEucalyptusLeafGeometry,
  createTinyFloretGeometry,
  createDaisyPetalsGeometry,
  mergeStaticGeometries,
} from './geometry/flowers';
import {
  ROSE_PALETTES,
  TULIP_PALETTES,
  createPetalMaterial,
  createTulipMaterial,
  createFoliageMaterial,
} from './geometry/materials';
import { createBouquetLayout } from './bouquetLayout';
import { BouquetWrap } from './BouquetWrap';

interface BouquetProps {
  textures: BotanicalTextureSet;
  replayNonce: number;
  isRotating: boolean;
  windEnabled: boolean;
  shadows: boolean;
  isDraggingRef: React.MutableRefObject<boolean>;
  pointerRef: React.MutableRefObject<{ x: number; y: number }>;
  onTimelineBuild: (tl: gsap.core.Timeline) => void;
}

interface FlowerHeadRefs {
  stemGroup: THREE.Group | null;
  headGroup: THREE.Group | null;
  inner: THREE.Mesh | null;
  mid?: THREE.Mesh | null;
  outer: THREE.Mesh | null;
}

function alignHeadQuaternion(stemDir: THREE.Vector3, spin: number, extraTilt: number): THREE.Quaternion {
  const up = new THREE.Vector3(0, 1, 0);
  const blended = stemDir.clone().lerp(up, 0.25).normalize();
  const baseQ = new THREE.Quaternion().setFromUnitVectors(up, blended);
  const spinQ = new THREE.Quaternion().setFromAxisAngle(blended, spin);
  const tiltQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), extraTilt);
  return spinQ.multiply(baseQ).multiply(tiltQ);
}

/**
 * Optimized bouquet renderer (~48 draw calls total via merged static stems
 * and instanced foliage/filler sprays) for smooth performance on low-end GPUs.
 */
export function Bouquet({
  textures,
  replayNonce,
  isRotating,
  windEnabled,
  shadows,
  isDraggingRef,
  pointerRef,
  onTimelineBuild,
}: BouquetProps) {
  const rootRef = useRef<THREE.Group>(null);
  const turntableRef = useRef<THREE.Group>(null);
  const fillerGroupRef = useRef<THREE.Group>(null);
  const leavesGroupRef = useRef<THREE.Group>(null);
  const eucGroupRef = useRef<THREE.Group>(null);
  const wrapOpenRef = useRef(0);
  const fillerRevealRef = useRef(0);
  const bloomStateRef = useRef({
    rootY: -1.3,
    rootScale: 0.72,
    leavesScale: 0.2,
  });

  const roseRefs = useRef<FlowerHeadRefs[]>([]);
  const tulipRefs = useRef<FlowerHeadRefs[]>([]);

  const roseLeafInstRef = useRef<THREE.InstancedMesh>(null);
  const tulipLeafInstRef = useRef<THREE.InstancedMesh>(null);
  const fmnInstRef = useRef<THREE.InstancedMesh>(null);
  const fmnCenterInstRef = useRef<THREE.InstancedMesh>(null);
  const bbInstRef = useRef<THREE.InstancedMesh>(null);
  const bbCenterInstRef = useRef<THREE.InstancedMesh>(null);
  const daisyPetalInstRef = useRef<THREE.InstancedMesh>(null);
  const daisyCenterInstRef = useRef<THREE.InstancedMesh>(null);
  const eucLeafInstRef = useRef<THREE.InstancedMesh>(null);

  const layout = useMemo(() => createBouquetLayout(), []);

  const roseLeaves = useMemo(() => layout.leaves.filter((l) => l.kind === 'rose'), [layout]);
  const tulipLeaves = useMemo(() => layout.leaves.filter((l) => l.kind === 'tulip'), [layout]);

  // Build shared procedural geometries, merged stem bundles & materials once
  const resources = useMemo(() => {
    const roseSets = ROSE_PALETTES.map((p) => buildRoseGeometrySet(p));
    const roseMats = ROSE_PALETTES.map((p) =>
      createPetalMaterial(textures, p.sheen, p.mid, 0.62, 0.88, p.name === 'cream' ? 0.08 : 0.13)
    );

    const tulipSets = TULIP_PALETTES.map((p) => buildTulipGeometrySet(p));
    const tulipMats = TULIP_PALETTES.map((p) => createTulipMaterial(textures, p));

    const stemMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#2c5539'),
      roughness: 0.66,
      metalness: 0.02,
    });
    const thinStemMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#3b6a48'),
      roughness: 0.68,
      metalness: 0.02,
    });
    const calyxMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      roughness: 0.56,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const tulipCenterMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      roughness: 0.5,
      emissive: new THREE.Color('#5a4212'),
      emissiveIntensity: 0.18,
    });

    const roseLeafGeo = createRoseLeafGeometry(0.56, 0.34);
    const tulipLeafGeo = createTulipLeafGeometry(1.48, 0.28);
    const eucLeafGeo = createEucalyptusLeafGeometry(0.14);

    // Instance color multiplies with pure white base + texture map
    const roseLeafMat = createFoliageMaterial(textures, '#ffffff', 0.46);
    const tulipLeafMat = createFoliageMaterial(textures, '#ffffff', 0.48);
    const eucLeafMat = createFoliageMaterial(textures, '#537b72', 0.62);

    // Individual curved stems for hero roses & tulips (animated per-stem)
    const roseData = layout.roses.map((r) => {
      const head = new THREE.Vector3(...r.headPos);
      const waist = new THREE.Vector3(r.headPos[0] * 0.16, layout.ribbonY, r.headPos[2] * 0.16);
      const bottom = new THREE.Vector3(
        r.headPos[0] * 0.16 + r.stemBottomOffset[0] * 0.9,
        -1.72,
        r.headPos[2] * 0.16 + r.stemBottomOffset[1] * 0.9
      );
      const mid = waist.clone().lerp(head, 0.56);
      mid.x += r.headPos[0] * 0.08;
      mid.z += r.headPos[2] * 0.08;
      const curve = new THREE.CatmullRomCurve3([bottom, waist, mid, head]);
      const geo = createTaperedStemGeometry(curve, 0.031, 0.026, 14, 6);
      const tangent = curve.getTangentAt(1);
      const headQuat = alignHeadQuaternion(tangent, r.spin, r.tiltAngle);
      return { placement: r, geo, headPos: head, headQuat };
    });

    const tulipData = layout.tulips.map((tp) => {
      const head = new THREE.Vector3(...tp.headPos);
      const waist = new THREE.Vector3(tp.headPos[0] * 0.14, layout.ribbonY, tp.headPos[2] * 0.14);
      const bottom = new THREE.Vector3(
        tp.headPos[0] * 0.14 + tp.stemBottomOffset[0] * 0.85,
        -1.74,
        tp.headPos[2] * 0.14 + tp.stemBottomOffset[1] * 0.85
      );
      const mid = waist.clone().lerp(head, 0.58);
      mid.x += tp.headPos[0] * tp.bowFactor;
      mid.z += tp.headPos[2] * tp.bowFactor;
      const curve = new THREE.CatmullRomCurve3([bottom, waist, mid, head]);
      const geo = createTaperedStemGeometry(curve, 0.027, 0.022, 16, 6);
      const tangent = curve.getTangentAt(1);
      const headQuat = alignHeadQuaternion(tangent, tp.spin, 0.06);
      return { placement: tp, geo, headPos: head, headQuat };
    });

    // Merge 6 eucalyptus stems into 1 draw call
    const eucStemRaw = layout.eucalyptusSprigs.map((s) =>
      createTaperedStemGeometry(new THREE.CatmullRomCurve3(s.curvePoints), 0.016, 0.008, 12, 5)
    );
    const mergedEucStemsGeo = mergeStaticGeometries(eucStemRaw);
    eucStemRaw.forEach((g) => g.dispose());

    // Merge 194 filler flower wire stems into 1 draw call
    const fillerStemRaw = [
      ...layout.forgetMeNots.map((s) =>
        createTaperedStemGeometry(new THREE.CatmullRomCurve3(s.stemPoints), 0.007, 0.004, 7, 4)
      ),
      ...layout.babysBreath.map((s) =>
        createTaperedStemGeometry(new THREE.CatmullRomCurve3(s.stemPoints), 0.0055, 0.0032, 6, 4)
      ),
      ...layout.daisies.map((d) =>
        createTaperedStemGeometry(new THREE.CatmullRomCurve3(d.stemPoints), 0.012, 0.009, 9, 4)
      ),
    ];
    const mergedFillerStemsGeo = mergeStaticGeometries(fillerStemRaw);
    fillerStemRaw.forEach((g) => g.dispose());

    // Merge 18 exposed lower stems into 1 draw call
    const extraStemRaw = layout.extraStems.map((pts) =>
      createTaperedStemGeometry(new THREE.CatmullRomCurve3(pts), 0.026, 0.022, 9, 5)
    );
    const mergedExtraStemsGeo = mergeStaticGeometries(extraStemRaw);
    extraStemRaw.forEach((g) => g.dispose());

    // Lightweight Standard materials for tiny instanced filler blossoms
    const fmnFloretGeo = createTinyFloretGeometry(5, 0.088, 0.072, 0.028);
    const fmnCenterGeo = new THREE.SphereGeometry(0.024, 6, 5);
    const fmnMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.45,
      emissive: new THREE.Color('#155eef'),
      emissiveIntensity: 0.36,
      side: THREE.DoubleSide,
    });
    const fmnCenterMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ffe066'),
      emissive: new THREE.Color('#ffb82e'),
      emissiveIntensity: 0.85,
      roughness: 0.55,
      toneMapped: false,
    });

    const bbFloretGeo = createTinyFloretGeometry(5, 0.068, 0.044, 0.03);
    const bbCenterGeo = new THREE.SphereGeometry(0.016, 5, 4);
    const bbMat = new THREE.MeshStandardMaterial({
      color: '#faf6ef',
      roughness: 0.52,
      emissive: new THREE.Color('#fff5e6'),
      emissiveIntensity: 0.25,
      side: THREE.DoubleSide,
    });
    const bbCenterMat = new THREE.MeshStandardMaterial({
      color: '#f2df9e',
      emissive: new THREE.Color('#e6c86a'),
      emissiveIntensity: 0.35,
      roughness: 0.7,
    });

    const daisyPetalGeo = createDaisyPetalsGeometry(12, 0.145, 0.042);
    const daisyCenterGeo = new THREE.SphereGeometry(0.056, 8, 6);
    daisyCenterGeo.scale(1, 0.52, 1);
    const daisyPetalMat = new THREE.MeshStandardMaterial({
      color: '#fbf7f0',
      roughness: 0.5,
      emissive: new THREE.Color('#fff0e0'),
      emissiveIntensity: 0.14,
      side: THREE.DoubleSide,
    });
    const daisyCenterMat = new THREE.MeshStandardMaterial({
      color: '#ebb534',
      emissive: new THREE.Color('#b87a0e'),
      emissiveIntensity: 0.25,
      roughness: 0.78,
    });

    return {
      roseSets,
      roseMats,
      tulipSets,
      tulipMats,
      stemMat,
      thinStemMat,
      calyxMat,
      tulipCenterMat,
      roseLeafGeo,
      tulipLeafGeo,
      eucLeafGeo,
      roseLeafMat,
      tulipLeafMat,
      eucLeafMat,
      roseData,
      tulipData,
      mergedEucStemsGeo,
      mergedFillerStemsGeo,
      mergedExtraStemsGeo,
      fmnFloretGeo,
      fmnCenterGeo,
      fmnMat,
      fmnCenterMat,
      bbFloretGeo,
      bbCenterGeo,
      bbMat,
      bbCenterMat,
      daisyPetalGeo,
      daisyCenterGeo,
      daisyPetalMat,
      daisyCenterMat,
    };
  }, [layout, textures]);

  // Populate instanced meshes once
  useEffect(() => {
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    if (roseLeafInstRef.current) {
      roseLeaves.forEach((leaf, i) => {
        dummy.position.set(...leaf.position);
        dummy.rotation.set(...leaf.rotation);
        dummy.scale.setScalar(leaf.scale);
        dummy.updateMatrix();
        roseLeafInstRef.current!.setMatrixAt(i, dummy.matrix);
        roseLeafInstRef.current!.setColorAt(i, color.set(leaf.tint));
      });
      roseLeafInstRef.current.instanceMatrix.needsUpdate = true;
      if (roseLeafInstRef.current.instanceColor) {
        roseLeafInstRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (tulipLeafInstRef.current) {
      tulipLeaves.forEach((leaf, i) => {
        dummy.position.set(...leaf.position);
        dummy.rotation.set(...leaf.rotation);
        dummy.scale.setScalar(leaf.scale);
        dummy.updateMatrix();
        tulipLeafInstRef.current!.setMatrixAt(i, dummy.matrix);
        tulipLeafInstRef.current!.setColorAt(i, color.set(leaf.tint));
      });
      tulipLeafInstRef.current.instanceMatrix.needsUpdate = true;
      if (tulipLeafInstRef.current.instanceColor) {
        tulipLeafInstRef.current.instanceColor.needsUpdate = true;
      }
    }

    if (fmnInstRef.current && fmnCenterInstRef.current) {
      layout.forgetMeNots.forEach((f, i) => {
        dummy.position.copy(f.floretPos);
        dummy.quaternion.copy(f.floretQuat);
        dummy.scale.setScalar(f.floretScale);
        dummy.updateMatrix();
        fmnInstRef.current!.setMatrixAt(i, dummy.matrix);
        fmnCenterInstRef.current!.setMatrixAt(i, dummy.matrix);
        color.set('#155eef').lerp(new THREE.Color('#70a8ff'), f.colorVariant * 0.72);
        fmnInstRef.current!.setColorAt(i, color);
      });
      fmnInstRef.current.instanceMatrix.needsUpdate = true;
      fmnCenterInstRef.current.instanceMatrix.needsUpdate = true;
      if (fmnInstRef.current.instanceColor) fmnInstRef.current.instanceColor.needsUpdate = true;
    }

    if (bbInstRef.current && bbCenterInstRef.current) {
      layout.babysBreath.forEach((b, i) => {
        dummy.position.copy(b.floretPos);
        dummy.quaternion.copy(b.floretQuat);
        dummy.scale.setScalar(b.floretScale);
        dummy.updateMatrix();
        bbInstRef.current!.setMatrixAt(i, dummy.matrix);
        bbCenterInstRef.current!.setMatrixAt(i, dummy.matrix);
      });
      bbInstRef.current.instanceMatrix.needsUpdate = true;
      bbCenterInstRef.current.instanceMatrix.needsUpdate = true;
    }

    if (daisyPetalInstRef.current && daisyCenterInstRef.current) {
      layout.daisies.forEach((d, i) => {
        dummy.position.copy(d.headPos);
        dummy.quaternion.copy(d.headQuat);
        dummy.scale.setScalar(d.scale);
        dummy.updateMatrix();
        daisyPetalInstRef.current!.setMatrixAt(i, dummy.matrix);
        daisyCenterInstRef.current!.setMatrixAt(i, dummy.matrix);
      });
      daisyPetalInstRef.current.instanceMatrix.needsUpdate = true;
      daisyCenterInstRef.current.instanceMatrix.needsUpdate = true;
    }

    if (eucLeafInstRef.current) {
      let idx = 0;
      for (const sprig of layout.eucalyptusSprigs) {
        for (const leaf of sprig.leafPositions) {
          dummy.position.copy(leaf.pos);
          dummy.quaternion.copy(leaf.quat);
          dummy.scale.setScalar(leaf.scale);
          dummy.updateMatrix();
          eucLeafInstRef.current.setMatrixAt(idx++, dummy.matrix);
        }
      }
      eucLeafInstRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [layout, roseLeaves, tulipLeaves]);

  const totalEucLeaves = useMemo(
    () => layout.eucalyptusSprigs.reduce((acc, s) => acc + s.leafPositions.length, 0),
    [layout]
  );

  // Dispose all GPU resources on unmount
  useEffect(() => {
    return () => {
      resources.roseSets.forEach((s) => s.dispose());
      resources.roseMats.forEach((m) => m.dispose());
      resources.tulipSets.forEach((s) => s.dispose());
      resources.tulipMats.forEach((m) => m.dispose());
      resources.stemMat.dispose();
      resources.thinStemMat.dispose();
      resources.calyxMat.dispose();
      resources.tulipCenterMat.dispose();
      resources.roseLeafGeo.dispose();
      resources.tulipLeafGeo.dispose();
      resources.eucLeafGeo.dispose();
      resources.roseLeafMat.dispose();
      resources.tulipLeafMat.dispose();
      resources.eucLeafMat.dispose();
      resources.roseData.forEach((d) => d.geo.dispose());
      resources.tulipData.forEach((d) => d.geo.dispose());
      resources.mergedEucStemsGeo.dispose();
      resources.mergedFillerStemsGeo.dispose();
      resources.mergedExtraStemsGeo.dispose();
      resources.fmnFloretGeo.dispose();
      resources.fmnCenterGeo.dispose();
      resources.fmnMat.dispose();
      resources.fmnCenterMat.dispose();
      resources.bbFloretGeo.dispose();
      resources.bbCenterGeo.dispose();
      resources.bbMat.dispose();
      resources.bbCenterMat.dispose();
      resources.daisyPetalGeo.dispose();
      resources.daisyCenterGeo.dispose();
      resources.daisyPetalMat.dispose();
      resources.daisyCenterMat.dispose();
    };
  }, [resources]);

  const ensureRoseRef = (index: number): FlowerHeadRefs => {
    if (!roseRefs.current[index]) {
      roseRefs.current[index] = {
        stemGroup: null,
        headGroup: null,
        inner: null,
        mid: null,
        outer: null,
      };
    }
    return roseRefs.current[index];
  };

  const ensureTulipRef = (index: number): FlowerHeadRefs => {
    if (!tulipRefs.current[index]) {
      tulipRefs.current[index] = {
        stemGroup: null,
        headGroup: null,
        inner: null,
        outer: null,
      };
    }
    return tulipRefs.current[index];
  };

  // GSAP staggered botanical reveal & blooming choreography
  useEffect(() => {
    const tl = gsap.timeline();

    bloomStateRef.current.rootY = -1.25;
    bloomStateRef.current.rootScale = 0.72;
    bloomStateRef.current.leavesScale = 0.01;
    wrapOpenRef.current = 0;
    fillerRevealRef.current = 0;

    if (rootRef.current) {
      rootRef.current.position.y = -1.25;
      rootRef.current.scale.setScalar(0.72);
    }

    tl.to(
      bloomStateRef.current,
      { rootY: 0, rootScale: 1, duration: 2.3, ease: 'power3.out' },
      0.4
    );

    tl.to(wrapOpenRef, { current: 1, duration: 2.15, ease: 'power2.out' }, 0.8);

    tl.to(
      bloomStateRef.current,
      { leavesScale: 1, duration: 1.45, ease: 'back.out(1.22)' },
      1.1
    );

    roseRefs.current.forEach((refs, i) => {
      const p = layout.roses[i];
      if (!refs?.headGroup || !refs.inner || !refs.mid || !refs.outer) return;

      refs.headGroup.scale.setScalar(0.001);
      refs.inner.scale.set(0.55, 0.85, 0.55);
      refs.mid.scale.set(0.42, 0.82, 0.42);
      refs.outer.scale.set(0.32, 0.76, 0.32);

      const start = 1.2 + p.revealDelay * 1.6;
      tl.to(
        refs.headGroup.scale,
        { x: p.scale, y: p.scale, z: p.scale, duration: 1.3, ease: 'back.out(1.18)' },
        start
      );
      tl.to(refs.outer.scale, { x: 1, y: 1, z: 1, duration: 1.5, ease: 'power3.out' }, start + 0.1);
      tl.to(refs.mid.scale, { x: 1, y: 1, z: 1, duration: 1.4, ease: 'power3.out' }, start + 0.24);
      tl.to(refs.inner.scale, { x: 1, y: 1, z: 1, duration: 1.25, ease: 'power2.out' }, start + 0.36);
    });

    tulipRefs.current.forEach((refs, i) => {
      const p = layout.tulips[i];
      if (!refs?.headGroup || !refs.inner || !refs.outer) return;

      refs.headGroup.scale.setScalar(0.001);
      refs.inner.scale.set(0.62, 0.9, 0.62);
      refs.outer.scale.set(0.52, 0.84, 0.52);

      const start = 1.45 + p.revealDelay * 1.45;
      tl.to(
        refs.headGroup.scale,
        { x: p.scale, y: p.scale, z: p.scale, duration: 1.3, ease: 'back.out(1.15)' },
        start
      );
      tl.to(refs.outer.scale, { x: 1, y: 1, z: 1, duration: 1.25, ease: 'power3.out' }, start + 0.14);
      tl.to(refs.inner.scale, { x: 1, y: 1, z: 1, duration: 1.15, ease: 'power2.out' }, start + 0.26);
    });

    tl.to(fillerRevealRef, { current: 1, duration: 1.4, ease: 'power2.out' }, 2.1);

    onTimelineBuild(tl);

    return () => {
      tl.kill();
    };
  }, [replayNonce, layout, onTimelineBuild]);

  // Continuous live breathing, breeze sway, turntable rotation, and damped pointer parallax
  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.getElapsedTime();

    if (rootRef.current) {
      rootRef.current.position.y = bloomStateRef.current.rootY + Math.sin(t * 0.78) * 0.052;
      rootRef.current.scale.setScalar(bloomStateRef.current.rootScale);

      const targetRotX = pointerRef.current.y * 0.09;
      const targetRotZ = -pointerRef.current.x * 0.09;
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetRotX, 0.045);
      rootRef.current.rotation.z = THREE.MathUtils.lerp(rootRef.current.rotation.z, targetRotZ, 0.045);
    }

    if (turntableRef.current && isRotating && !isDraggingRef.current) {
      turntableRef.current.rotation.y += dt * 0.115;
    }

    const breeze = windEnabled ? 1 : 0.18;

    if (leavesGroupRef.current) {
      const ls = Math.max(0.001, bloomStateRef.current.leavesScale);
      leavesGroupRef.current.scale.setScalar(ls);
      leavesGroupRef.current.rotation.z = Math.sin(t * 0.85) * 0.012 * breeze;
    }

    if (eucGroupRef.current) {
      const ls = Math.max(0.001, bloomStateRef.current.leavesScale);
      eucGroupRef.current.scale.setScalar(ls);
      eucGroupRef.current.rotation.x = Math.sin(t * 0.9 + 1.1) * 0.018 * breeze;
      eucGroupRef.current.rotation.z = Math.cos(t * 0.78) * 0.022 * breeze;
    }

    if (fillerGroupRef.current) {
      const fs = Math.max(0.001, fillerRevealRef.current);
      fillerGroupRef.current.scale.setScalar(fs);
      fillerGroupRef.current.rotation.z = Math.sin(t * 1.12 + 0.5) * 0.016 * breeze;
      fillerGroupRef.current.rotation.x = Math.cos(t * 0.95) * 0.014 * breeze;
    }

    for (let i = 0; i < layout.roses.length; i++) {
      const refs = roseRefs.current[i];
      if (!refs?.stemGroup) continue;
      const p = layout.roses[i];
      refs.stemGroup.rotation.x = Math.sin(t * 1.05 + p.swayPhase) * 0.022 * breeze;
      refs.stemGroup.rotation.z = Math.cos(t * 0.88 + p.swayPhase * 1.3) * 0.02 * breeze;
      if (refs.outer) {
        refs.outer.rotation.y = Math.sin(t * 0.65 + p.swayPhase) * 0.045 * breeze;
      }
    }

    for (let i = 0; i < layout.tulips.length; i++) {
      const refs = tulipRefs.current[i];
      if (!refs?.stemGroup) continue;
      const p = layout.tulips[i];
      refs.stemGroup.rotation.x = Math.sin(t * 1.18 + p.swayPhase) * 0.03 * breeze;
      refs.stemGroup.rotation.z = Math.cos(t * 0.94 + p.swayPhase * 0.9) * 0.026 * breeze;
      if (refs.outer) {
        refs.outer.rotation.y = Math.sin(t * 0.7 + p.swayPhase) * 0.035 * breeze;
      }
    }
  });

  return (
    <group ref={rootRef}>
      <group ref={turntableRef}>
        <BouquetWrap
          textures={textures}
          ribbonY={layout.ribbonY}
          wrapOpenRef={wrapOpenRef}
          windEnabled={windEnabled}
          shadows={shadows}
        />

        {/* Single merged draw call for all 18 exposed lower stems */}
        <mesh geometry={resources.mergedExtraStemsGeo} material={resources.stemMat} />

        {/* Hero Roses (3 individually animated petal whorls per rose) */}
        {resources.roseData.map(({ placement, geo, headPos, headQuat }, i) => {
          const rSet = resources.roseSets[placement.paletteIndex];
          const rMat = resources.roseMats[placement.paletteIndex];
          return (
            <group
              key={`rose-${placement.id}`}
              ref={(el) => {
                ensureRoseRef(i).stemGroup = el;
              }}
            >
              <mesh geometry={geo} material={resources.stemMat} />
              <group
                ref={(el) => {
                  ensureRoseRef(i).headGroup = el;
                }}
                position={headPos}
                quaternion={headQuat}
              >
                <mesh
                  ref={(el) => {
                    ensureRoseRef(i).inner = el;
                  }}
                  geometry={rSet.inner}
                  material={rMat}
                />
                <mesh
                  ref={(el) => {
                    ensureRoseRef(i).mid = el;
                  }}
                  geometry={rSet.mid}
                  material={rMat}
                />
                <mesh
                  ref={(el) => {
                    ensureRoseRef(i).outer = el;
                  }}
                  geometry={rSet.outer}
                  material={rMat}
                  castShadow={shadows}
                />
                <mesh geometry={rSet.calyx} material={resources.calyxMat} />
              </group>
            </group>
          );
        })}

        {/* Hero Tulips */}
        {resources.tulipData.map(({ placement, geo, headPos, headQuat }, i) => {
          const tSet = resources.tulipSets[placement.paletteIndex];
          const tMat = resources.tulipMats[placement.paletteIndex];
          return (
            <group
              key={`tulip-${placement.id}`}
              ref={(el) => {
                ensureTulipRef(i).stemGroup = el;
              }}
            >
              <mesh geometry={geo} material={resources.stemMat} />
              <group
                ref={(el) => {
                  ensureTulipRef(i).headGroup = el;
                }}
                position={headPos}
                quaternion={headQuat}
              >
                <mesh
                  ref={(el) => {
                    ensureTulipRef(i).inner = el;
                  }}
                  geometry={tSet.inner}
                  material={tMat}
                />
                <mesh
                  ref={(el) => {
                    ensureTulipRef(i).outer = el;
                  }}
                  geometry={tSet.outer}
                  material={tMat}
                />
                <mesh geometry={tSet.center} material={resources.tulipCenterMat} />
              </group>
            </group>
          );
        })}

        {/* Instanced Rose & Tulip leaves (2 draw calls total instead of 32!) */}
        <group ref={leavesGroupRef}>
          <instancedMesh
            ref={roseLeafInstRef}
            args={[resources.roseLeafGeo, resources.roseLeafMat, roseLeaves.length]}
          />
          <instancedMesh
            ref={tulipLeafInstRef}
            args={[resources.tulipLeafGeo, resources.tulipLeafMat, tulipLeaves.length]}
          />
        </group>

        {/* Arching silver-dollar eucalyptus sprigs (2 draw calls total!) */}
        <group ref={eucGroupRef}>
          <mesh geometry={resources.mergedEucStemsGeo} material={resources.thinStemMat} />
          <instancedMesh
            ref={eucLeafInstRef}
            args={[resources.eucLeafGeo, resources.eucLeafMat, totalEucLeaves]}
          />
        </group>

        {/* Decorative filler sprays (7 draw calls total instead of 200+!) */}
        <group ref={fillerGroupRef}>
          <mesh geometry={resources.mergedFillerStemsGeo} material={resources.thinStemMat} />

          <instancedMesh
            ref={fmnInstRef}
            args={[resources.fmnFloretGeo, resources.fmnMat, layout.forgetMeNots.length]}
          />
          <instancedMesh
            ref={fmnCenterInstRef}
            args={[resources.fmnCenterGeo, resources.fmnCenterMat, layout.forgetMeNots.length]}
          />

          <instancedMesh
            ref={bbInstRef}
            args={[resources.bbFloretGeo, resources.bbMat, layout.babysBreath.length]}
          />
          <instancedMesh
            ref={bbCenterInstRef}
            args={[resources.bbCenterGeo, resources.bbCenterMat, layout.babysBreath.length]}
          />

          <instancedMesh
            ref={daisyPetalInstRef}
            args={[resources.daisyPetalGeo, resources.daisyPetalMat, layout.daisies.length]}
          />
          <instancedMesh
            ref={daisyCenterInstRef}
            args={[resources.daisyCenterGeo, resources.daisyCenterMat, layout.daisies.length]}
          />
        </group>
      </group>
    </group>
  );
}
