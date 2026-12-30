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
 * Multi-layered blush-pink florist wrap with tightly cinched waist so the
 * rose-pink satin ribbon band, knot, sculpted bow loops, and swallowtail tails
 * sit cleanly in front of the paper with zero clipping.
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
    // Tightly pinched waist (rBottom = 0.19..0.215) so the ribbon at r = 0.265 wraps cleanly outside!
    const outerCollarGeo = createPleatedWrapGeometry({
      yBottom: ribbonY - 0.04,
      yTop: 0.72,
      rBottom: 0.205,
      rTop: 1.24,
      radialSegs: 48,
      heightSegs: 14,
      pleatFreq: 11,
      pleatAmp: 0.088,
      flareCurve: 0.92,
      rimWaveFreq: 5,
      rimWaveAmp: 0.095,
      frontDip: 0.34,
      backWingLift: 0.44,
      phase: 0.3,
      baseColor: new THREE.Color('#80385e'),
      topColor: new THREE.Color('#d976a6'),
      edgeHighlight: new THREE.Color('#ffd0e7'),
    });

    const outerAccentGeo = createPleatedWrapGeometry({
      yBottom: ribbonY - 0.02,
      yTop: 0.62,
      rBottom: 0.218,
      rTop: 1.32,
      radialSegs: 42,
      heightSegs: 12,
      pleatFreq: 7,
      pleatAmp: 0.096,
      flareCurve: 0.96,
      rimWaveFreq: 3,
      rimWaveAmp: 0.115,
      frontDip: 0.44,
      backWingLift: 0.56,
      phase: 1.4,
      baseColor: new THREE.Color('#5f2846'),
      topColor: new THREE.Color('#b04d80'),
      edgeHighlight: new THREE.Color('#f7a8cf'),
    });

    const innerTissueGeo = createPleatedWrapGeometry({
      yBottom: ribbonY,
      yTop: 0.88,
      rBottom: 0.185,
      rTop: 1.12,
      radialSegs: 48,
      heightSegs: 12,
      pleatFreq: 17,
      pleatAmp: 0.062,
      flareCurve: 0.84,
      rimWaveFreq: 8,
      rimWaveAmp: 0.065,
      frontDip: 0.26,
      backWingLift: 0.28,
      phase: 0.9,
      baseColor: new THREE.Color('#e8ccd9'),
      topColor: new THREE.Color('#fff2f8'),
      edgeHighlight: new THREE.Color('#ffffff'),
    });

    const skirtGeo = createPleatedWrapGeometry({
      yBottom: -1.32,
      yTop: ribbonY + 0.01,
      rBottom: 0.48,
      rTop: 0.202,
      radialSegs: 36,
      heightSegs: 10,
      pleatFreq: 10,
      pleatAmp: 0.036,
      flareCurve: 1.0,
      rimWaveFreq: 4,
      rimWaveAmp: 0.02,
      phase: 0.6,
      baseColor: new THREE.Color('#57243f'),
      topColor: new THREE.Color('#9c4a75'),
    });

    const wingLeftGeo = createBackWingSheetGeometry(1.45, 2.05, 0.34, -0.22);
    const wingRightGeo = createBackWingSheetGeometry(1.42, 1.98, 0.32, 0.24);

    // Wide crisp flat satin waist band sitting clearly OUTSIDE the cinched paper collar
    const bandPoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 28; i++) {
      const ang = (i / 28) * Math.PI * 2;
      const r = 0.258;
      bandPoints.push(new THREE.Vector3(Math.sin(ang) * r, ribbonY, Math.cos(ang) * r));
    }
    const waistBandCurve = new THREE.CatmullRomCurve3(bandPoints, true);
    const waistBandGeo = new THREE.TubeGeometry(waistBandCurve, 40, 0.046, 10, true);
    waistBandGeo.scale(1, 2.1, 1);
    waistBandGeo.translate(0, ribbonY * (1 - 2.1), 0);

    // Sculpted rounded center satin knot sitting right on the front waist band
    const knotGeo = new THREE.CapsuleGeometry(0.055, 0.052, 8, 12);
    knotGeo.scale(1.12, 1.0, 0.85);
    knotGeo.translate(0, ribbonY, 0.295);

    // Plump symmetric tear-drop bow loops curving outward from the knot
    const loopLeftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, ribbonY + 0.01, 0.3),
      new THREE.Vector3(-0.18, ribbonY + 0.14, 0.36),
      new THREE.Vector3(-0.42, ribbonY + 0.12, 0.34),
      new THREE.Vector3(-0.46, ribbonY - 0.04, 0.29),
      new THREE.Vector3(-0.28, ribbonY - 0.12, 0.29),
      new THREE.Vector3(-0.03, ribbonY - 0.015, 0.295),
    ]);
    const loopLeftGeo = createRibbonStripGeometry(loopLeftCurve, 0.135, 0.018, 32, 0, 0.22);

    const loopRightCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, ribbonY + 0.01, 0.3),
      new THREE.Vector3(0.18, ribbonY + 0.14, 0.36),
      new THREE.Vector3(0.42, ribbonY + 0.12, 0.34),
      new THREE.Vector3(0.46, ribbonY - 0.04, 0.29),
      new THREE.Vector3(0.28, ribbonY - 0.12, 0.29),
      new THREE.Vector3(0.03, ribbonY - 0.015, 0.295),
    ]);
    const loopRightGeo = createRibbonStripGeometry(loopRightCurve, 0.135, 0.018, 32, 0, -0.22);

    // Draped swallowtail ribbon tails curving naturally down in front of the skirt
    const tailLeftCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(-0.12, -0.22, 0.09),
      new THREE.Vector3(-0.22, -0.52, 0.18),
      new THREE.Vector3(-0.18, -0.84, 0.25),
      new THREE.Vector3(-0.28, -1.12, 0.24),
    ]);
    const tailLeftGeo = createRibbonStripGeometry(tailLeftCurve, 0.118, 0.014, 28, 0.09, 0.35);

    const tailRightCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.13, -0.21, 0.095),
      new THREE.Vector3(0.24, -0.5, 0.185),
      new THREE.Vector3(0.29, -0.82, 0.23),
      new THREE.Vector3(0.21, -1.08, 0.25),
    ]);
    const tailRightGeo = createRibbonStripGeometry(tailRightCurve, 0.118, 0.014, 28, 0.09, -0.32);

    // Clearly legible soft rose-pink cotton paper material
    const outerPaperMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      bumpMap: textures.paperBump,
      bumpScale: 0.013,
      roughnessMap: textures.paperRoughness,
      roughness: 0.72,
      metalness: 0.04,
      emissive: new THREE.Color('#2a0d1c'),
      emissiveIntensity: 0.22,
      side: THREE.DoubleSide,
    });

    const wingPaperMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#8e4068'),
      bumpMap: textures.paperBump,
      bumpScale: 0.013,
      roughnessMap: textures.paperRoughness,
      roughness: 0.7,
      metalness: 0.05,
      emissive: new THREE.Color('#2a0e1e'),
      emissiveIntensity: 0.2,
      side: THREE.DoubleSide,
    });

    const innerTissueMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      vertexColors: true,
      bumpMap: textures.paperBump,
      bumpScale: 0.008,
      roughness: 0.74,
      metalness: 0.0,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });

    // Rich silky pink satin ribbon with soft sheen (no harsh blown-out glare)
    const ribbonMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#f45aa2'),
      bumpMap: textures.ribbonBump,
      bumpScale: 0.005,
      roughness: 0.36,
      metalness: 0.08,
      sheen: 0.85,
      sheenRoughness: 0.34,
      sheenColor: new THREE.Color('#ffd9ec'),
      emissive: new THREE.Color('#7a1c4a'),
      emissiveIntensity: 0.24,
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
    const spread = 0.82 + open * 0.18;

    if (outerCollarRef.current) {
      outerCollarRef.current.scale.set(spread, 0.94 + open * 0.06, spread);
    }
    if (innerTissueRef.current) {
      innerTissueRef.current.scale.set(0.84 + open * 0.16, 0.95 + open * 0.05, 0.84 + open * 0.16);
    }
    if (wingLeftRef.current) {
      wingLeftRef.current.rotation.z = 0.14 + open * 0.1;
    }
    if (wingRightRef.current) {
      wingRightRef.current.rotation.z = -0.16 - open * 0.1;
    }

    const breeze = windEnabled ? 1 : 0.2;
    if (tailLeftRef.current) {
      tailLeftRef.current.rotation.z = Math.sin(t * 1.15) * 0.045 * breeze;
      tailLeftRef.current.rotation.x = Math.cos(t * 0.92 + 0.6) * 0.038 * breeze;
    }
    if (tailRightRef.current) {
      tailRightRef.current.rotation.z = Math.sin(t * 1.05 + 1.4) * 0.05 * breeze;
      tailRightRef.current.rotation.x = Math.cos(t * 0.85 + 2.1) * 0.035 * breeze;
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

      {/* Satin pink waist ribbon, center knot, sculpted loops & hanging tails */}
      <mesh geometry={assets.waistBandGeo} material={assets.ribbonMat} />
      <mesh geometry={assets.knotGeo} material={assets.ribbonMat} />
      <mesh geometry={assets.loopLeftGeo} material={assets.ribbonMat} />
      <mesh geometry={assets.loopRightGeo} material={assets.ribbonMat} />

      <mesh
        ref={tailLeftRef}
        geometry={assets.tailLeftGeo}
        material={assets.ribbonMat}
        position={[-0.035, ribbonY - 0.025, 0.3]}
      />
      <mesh
        ref={tailRightRef}
        geometry={assets.tailRightGeo}
        material={assets.ribbonMat}
        position={[0.035, ribbonY - 0.025, 0.3]}
      />
    </group>
  );
}
