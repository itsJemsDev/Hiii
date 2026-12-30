import { useState, useCallback, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { BouquetScene } from './scene/BouquetScene';
import { detectQualityConfig } from './scene/quality';
import { Overlay } from './components/Overlay';
import { CanvasErrorBoundary } from './components/CanvasErrorBoundary';
import type { CameraPresetId } from './types/bouquet';

export function App() {
  const quality = useMemo(() => detectQualityConfig(), []);
  const [dpr, setDpr] = useState<number>(quality.maxDpr);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('hero');
  const [presetNonce, setPresetNonce] = useState(0);
  const [replayNonce, setReplayNonce] = useState(0);
  const [isRotating, setIsRotating] = useState(true);
  const [windEnabled, setWindEnabled] = useState(true);
  const [hudHidden, setHudHidden] = useState(false);
  const [introReady, setIntroReady] = useState(false);

  const handleSelectPreset = useCallback((id: CameraPresetId) => {
    setActivePreset(id);
    setPresetNonce((n) => n + 1);
  }, []);

  const handleReplay = useCallback(() => {
    setIntroReady(false);
    setActivePreset('hero');
    setReplayNonce((n) => n + 1);
  }, []);

  const handleIntroComplete = useCallback(() => {
    setIntroReady(true);
  }, []);

  return (
    <main className="app-root">
      <div className="canvas-container">
        <CanvasErrorBoundary>
          <Canvas
            shadows={quality.shadows ? 'percentage' : false}
            dpr={dpr}
            camera={{ fov: 38, near: 0.1, far: 72, position: [1.6, 3.55, 8.6] }}
            gl={{
              antialias: quality.tier !== 'low',
              powerPreference: 'high-performance',
              stencil: false,
              toneMapping: THREE.ACESFilmicToneMapping,
              toneMappingExposure: 1.08,
            }}
          >
            <PerformanceMonitor
              bounds={() => [42, 58]}
              flipflops={3}
              onDecline={() =>
                setDpr((prev) => Math.max(quality.minDpr, Number((prev - 0.15).toFixed(2))))
              }
              onIncline={() =>
                setDpr((prev) => Math.min(quality.maxDpr, Number((prev + 0.1).toFixed(2))))
              }
              onFallback={() => setDpr(quality.minDpr)}
            />
            <BouquetScene
              activePreset={activePreset}
              presetNonce={presetNonce}
              replayNonce={replayNonce}
              isRotating={isRotating}
              windEnabled={windEnabled}
              quality={quality}
              onIntroComplete={handleIntroComplete}
            />
          </Canvas>
        </CanvasErrorBoundary>
      </div>

      <Overlay
        activePreset={activePreset}
        onSelectPreset={handleSelectPreset}
        isRotating={isRotating}
        onToggleRotate={() => setIsRotating((v) => !v)}
        windEnabled={windEnabled}
        onToggleWind={() => setWindEnabled((v) => !v)}
        onReplay={handleReplay}
        hudHidden={hudHidden}
        onToggleHud={() => setHudHidden((v) => !v)}
        introReady={introReady}
      />
    </main>
  );
}

export default App;
