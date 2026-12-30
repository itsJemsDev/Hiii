import { useMemo, useRef, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { BotanicalTextureSet } from './geometry/textures';
import {
  createPleatedWrapGeometry,
  createRibbonStripGeometry,
  createBackWingSheetGeometry,
} from './geometry/wrap';

interface BouquetWrapProps {
  textures: BotanicalTextureSet;
  ribbonY: number;
  wrapOpenRef: React.MutableRefObject<number>;
  windEnabled: boolean;
  shadows: boolean;
}

/**
 * Multi-layered florist bouquet wrap optimized with MeshStandardMaterial on paper
 * layers and a single hero MeshPhysicalMaterial for the #155EEF satin ribbon.
 */
export function BouquetWrap({
  textures,
  ribbonY,
  wrapOpenRef,
  windEnabled,
  shadows,
}: BouquetWrapProps) {
  const outerCollarRef = useRef<THREE.Mesh>(null);
  const innerTissueRef = useRef<THREE.Mesh>(null);
  const wingLeftRef = useRef<THREE.Mesh>(null);
  const wingRightRef = useRef<THREE.Mesh>(null);
  const tailLeftRef = useRef<THREE.Mesh>(null);
  const tailRightRef = useRef<THREE.Mesh>(null);

  const assets = useMemo(() => {
    const outerCollarGeo = createPleatedWrapGeometry({
      yBottom: ribbonY - 0.14,
      yTop: 0.72,
      rBottom: 0.23,
      rTop: 1.24,
      radialSegs: 48,
      heightSegs: 14,
      pleatFreq: 11,
      pleatAmp: 0.088,
      flareCurve: 0.86,
      rimWaveFreq: 5,
      rimWaveAmp: 0.095,
      frontDip: 0.36,
      backWingLift: 0.44,
      phase: 0.3,
      baseColor: new THREE.Color('#131926'),
      topColor: new THREE.Color('#24304a'),
      edgeHighlight: new THREE.Color('#5a7cc4'),
    });

    const outerAccentGeo = createPleatedWrapGeometry({
      yBottom: ribbonY - 0.1,
      yTop: 0.62,
      rBottom: 0.245,
      rTop: 1.32,
      radialSegs: 42,
      heightSegs: 12,
      pleatFreq: 7,
      pleatAmp: 0.1,
      flareCurve: 0.92,
      rimWaveFreq: 3,
      rimWaveAmp: 0.12,
      frontDip: 0.46,
      backWingLift: 0.56,
      phase: 1.4,
      baseColor: new THREE.Color('#0f141e'),
      topColor: new THREE.Color('#1b2438'),
      edgeHighlight: new THREE.Color('#2d5ec2'),
    });

    const innerTissueGeo = createPleatedWrapGeometry({
      yBottom: ribbonY - 0.06,
      yTop: 0.88,
      rBottom: 0.2,
      rTop: 1.12,
      radialSegs: 48,
      heightSegs: 12,
      pleatFreq: 17,
      pleatAmp: 0.064,
      flareCurve: 0.8,
      rimWaveFreq: 8,
      rimWaveAmp: 0.065,
      frontDip: 0.26,
      backWingLift: 0.28,
      phase: 0.9,
      baseColor: new THREE.Color('#c8bfb5'),
      topColor: new THREE.Color('#f4efe8'),
      edgeHighlight: new THREE.Color('#fffaf3'),
    });

    const skirtGeo = createPleatedWrapGeometry({
      yBottom: -1.32,
      yTop: ribbonY + 0.04,
      rBottom: 0.49,
      rTop: 0.23,
      radialSegs: 36,
      heightSegs: 10,
      pleatFreq: 10,
      pleatAmp: 0.036,
      flareCurve: 1.0,
      rimWaveFreq: 4,
      rimWaveAmp: 0.024,
      phase: 0.6,
      baseColor: new THREE.Color('#111622'),
      topColor: new THREE.Color('#1f293e'),
    });

    const wingLeftGeo = createBackWingSheetGeometry(1.45, 2.05, 0.34, -0.22);
    const wingRightGeo = createBackWingSheetGeometry(1.42, 1.98, 0.32, 0.24);

    // Waist satin ribbon band
    const bandPoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) {
      const ang = (i / 20) * Math.PI * 2;
      const r = 0.248 + Math.sin(ang * 2) * 0.008;
      bandPoints.push(
        new THREE.Vector3(Math.sin(ang) * r, ribbonY + Math.sin(ang * 3) * 0.008, Math.cos(ang) * r)
      );
    }
    const waistBandCurve = new THREE.CatmullRomCurve3(bandPoints, true);
    const waistBandGeo = new THREE.TubeGeometry(waistBandCurve, 32, 0.056, 8, true);
    waistBandGeo.scale(1, 1.65, 1);
    waistBandGeo.translate(0, ribbonY * (1 - 1.65), 0);

    // Center knot pillow loop
    const knotCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.045, ribbonY + 0.06, 0.255),
      new THREE.Vector3(-0.06, ribbonY + 0.01, 0.32),
      new THREE.Vector3(0, ribbonY - 0.055, 0.338),
      new THREE.Vector3(0.06, ribbonY + 0.01, 0.32),
      new THREE.Vector3(0.045, ribbonY + 0.06, 0.255),
    ]);
    const knotGeo = createRibbonStripGeometry(knotCurve, 0.088, 0.022, 18, 0, 0.1);

    // Left and right sculpted bow loops
    const loopLeftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, ribbonY + 0.02, 0.285),
      new THREE.Vector3(-0.24, ribbonY + 0.16, 0.38),
      new THREE.Vector3(-0.46, ribbonY + 0.09, 0.31),
      new THREE.Vector3(-0.44, ribbonY - 0.12, 0.25),
      new THREE.Vector3(-0.18, ribbonY - 0.09, 0.31),
      new THREE.Vector3(-0.02, ribbonY - 0.02, 0.28),
    ]);
    const loopLeftGeo = createRibbonStripGeometry(loopLeftCurve, 0.145, 0.014, 26, 0, 0.35);

    const loopRightCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, ribbonY + 0.02, 0.285),
      new THREE.Vector3(0.26, ribbonY + 0.15, 0.37),
      new THREE.Vector3(0.47, ribbonY + 0.07, 0.3),
      new THREE.Vector3(0.43, ribbonY - 0.14, 0.24),
      new THREE.Vector3(0.17, ribbonY - 0.1, 0.31),
      new THREE.Vector3(0.02, ribbonY - 0.02, 0.28),
    ]);
    const loopRightGeo = createRibbonStripGeometry(loopRightCurve, 0.145, 0.014, 26, 0, -0.35);

    // Draped swallowtail ribbon tails
    const tailLeftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.12, -0.26, 0.1),
      new THREE.Vector3(-0.25, -0.62, 0.16),
      new THREE.Vector3(-0.19, -0.96, 0.22),
      new THREE.Vector3(-0.31, -1.24, 0.18),
    ]);
    const tailLeftGeo = createRibbonStripGeometry(tailLeftCurve, 0.118, 0.011, 24, 0.095, 0.55);

    const tailRightCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.14, -0.24, 0.11),
      new THREE.Vector3(0.28, -0.58, 0.18),
      new THREE.Vector3(0.35, -0.92, 0.14),
      new THREE.Vector3(0.26, -1.16, 0.2),
    ]);
    const tailRightGeo = createRibbonStripGeometry(tailRightCurve, 0.118, 0.011, 24, 0.095, -0.5);

    // Lightweight Standard materials for paper layers
    const outerPaperMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      bumpMap: textures.paperBump,
      bumpScale: 0.014,
      roughnessMap: textures.paperRoughness,
      roughness: 0.84,
      metalness: 0.06,
      side: THREE.DoubleSide,
    });

    const wingPaperMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#202a42'),
      bumpMap: textures.paperBump,
      bumpScale: 0.014,
      roughnessMap: textures.paperRoughness,
      roughness: 0.82,
      metalness: 0.08,
      side: THREE.DoubleSide,
    });

    const innerTissueMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      bumpMap: textures.paperBump,
      bumpScale: 0.008,
      roughness: 0.78,
      metalness: 0.0,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });

    // Hero satin ribbon preserves Physical sheen
    const ribbonMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#155eef'),
      bumpMap: textures.ribbonBump,
      bumpScale: 0.006,
      roughness: 0.28,
      metalness: 0.14,
      sheen: 0.92,
      sheenRoughness: 0.25,
      sheenColor: new THREE.Color('#9ec2ff'),
      emissive: new THREE.Color('#09296b'),
      emissiveIntensity: 0.34,
      side: THREE.DoubleSide,
    });

    return {
      outerCollarGeo,
      outerAccentGeo,
      innerTissueGeo,
      skirtGeo,
      wingLeftGeo,
      wingRightGeo,
      waistBandGeo,
      knotGeo,
      loopLeftGeo,
      loopRightGeo,
      tailLeftGeo,
      tailRightGeo,
      outerPaperMat,
      wingPaperMat,
      innerTissueMat,
      ribbonMat,
    };
  }, [textures, ribbonY]);

  useEffect(() => {
    return () => {
      assets.outerCollarGeo.dispose();
      assets.outerAccentGeo.dispose();
      assets.innerTissueGeo.dispose();
      assets.skirtGeo.dispose();
      assets.wingLeftGeo.dispose();
      assets.wingRightGeo.dispose();
      assets.waistBandGeo.dispose();
      assets.knotGeo.dispose();
      assets.loopLeftGeo.dispose();
      assets.loopRightGeo.dispose();
      assets.tailLeftGeo.dispose();
      assets.tailRightGeo.dispose();
      assets.outerPaperMat.dispose();
      assets.wingPaperMat.dispose();
      assets.innerTissueMat.dispose();
      assets.ribbonMat.dispose();
    };
  }, [assets]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const open = wrapOpenRef.current;
    const spread = 0.78 + open * 0.22;

    if (outerCollarRef.current) {
      outerCollarRef.current.scale.set(spread, 0.92 + open * 0.08, spread);
    }
    if (innerTissueRef.current) {
      innerTissueRef.current.scale.set(0.8 + open * 0.2, 0.94 + open * 0.06, 0.8 + open * 0.2);
    }
    if (wingLeftRef.current) {
      wingLeftRef.current.rotation.z = 0.14 + open * 0.1;
    }
    if (wingRightRef.current) {
      wingRightRef.current.rotation.z = -0.16 - open * 0.1;
    }

    const breeze = windEnabled ? 1 : 0.2;
    if (tailLeftRef.current) {
      tailLeftRef.current.rotation.z = Math.sin(t * 1.15) * 0.05 * breeze;
      tailLeftRef.current.rotation.x = Math.cos(t * 0.92 + 0.6) * 0.045 * breeze;
    }
    if (tailRightRef.current) {
      tailRightRef.current.rotation.z = Math.sin(t * 1.05 + 1.4) * 0.055 * breeze;
      tailRightRef.current.rotation.x = Math.cos(t * 0.85 + 2.1) * 0.04 * breeze;
    }
  });

  return (
    <group>
      <mesh
        ref={outerCollarRef}
        geometry={assets.outerCollarGeo}
        material={assets.outerPaperMat}
        castShadow={shadows}
      />
      <mesh geometry={assets.outerAccentGeo} material={assets.outerPaperMat} />

      <mesh
        ref={wingLeftRef}
        geometry={assets.wingLeftGeo}
        material={assets.wingPaperMat}
        position={[-0.42, ribbonY + 0.05, -0.34]}
        rotation={[-0.14, -0.38, 0.24]}
      />
      <mesh
        ref={wingRightRef}
        geometry={assets.wingRightGeo}
        material={assets.wingPaperMat}
        position={[0.42, ribbonY + 0.05, -0.36]}
        rotation={[-0.18, 0.34, -0.26]}
      />

      <mesh ref={innerTissueRef} geometry={assets.innerTissueGeo} material={assets.innerTissueMat} />
      <mesh geometry={assets.skirtGeo} material={assets.outerPaperMat} />

      <mesh geometry={assets.waistBandGeo} material={assets.ribbonMat} />
      <mesh geometry={assets.knotGeo} material={assets.ribbonMat} />
      <mesh geometry={assets.loopLeftGeo} material={assets.ribbonMat} />
      <mesh geometry={assets.loopRightGeo} material={assets.ribbonMat} />

      <mesh
        ref={tailLeftRef}
        geometry={assets.tailLeftGeo}
        material={assets.ribbonMat}
        position={[-0.04, ribbonY - 0.02, 0.31]}
      />
      <mesh
        ref={tailRightRef}
        geometry={assets.tailRightGeo}
        material={assets.ribbonMat}
        position={[0.04, ribbonY - 0.02, 0.31]}
      />
    </group>
  );
}
