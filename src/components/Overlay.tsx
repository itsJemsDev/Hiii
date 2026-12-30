import {
  Camera,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  Wind,
} from 'lucide-react';
import { CAMERA_PRESETS, type CameraPresetId } from '../types/bouquet';

interface OverlayProps {
  activePreset: CameraPresetId;
  onSelectPreset: (id: CameraPresetId) => void;
  isRotating: boolean;
  onToggleRotate: () => void;
  windEnabled: boolean;
  onToggleWind: () => void;
  onReplay: () => void;
  hudHidden: boolean;
  onToggleHud: () => void;
  introReady: boolean;
}

export function Overlay({
  activePreset,
  onSelectPreset,
  isRotating,
  onToggleRotate,
  windEnabled,
  onToggleWind,
  onReplay,
  hudHidden,
  onToggleHud,
  introReady,
}: OverlayProps) {
  return (
    <div
      className={`hud-layer ${introReady ? '' : 'hud-layer--intro'} ${hudHidden ? 'hud-layer--hidden' : ''}`}
      aria-label="Scene Controls"
    >
      <div className="hud-top">
        <div className="brand-mark hud-fadeable">
          <h1 className="brand-title">Nocturne Bouquet</h1>
          <p className="brand-author">from Jm Minguito</p>
        </div>

        <div className="top-actions">
          <button
            type="button"
            className="dock-btn dock-btn--icon dock-btn--glass"
            onClick={onToggleHud}
            title={hudHidden ? 'Show interface' : 'Hide interface'}
            aria-label={hudHidden ? 'Show interface' : 'Hide interface'}
          >
            {hudHidden ? <Eye size={15} /> : <EyeOff size={15} />}
          </button>
        </div>
      </div>

      <div className="hud-bottom hud-fadeable">
        <nav className="control-dock" aria-label="Camera and animation controls">
          <div className="dock-group" role="group" aria-label="Camera viewpoints">
            {CAMERA_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={`dock-btn ${activePreset === preset.id ? 'dock-btn--active' : ''}`}
                onClick={() => onSelectPreset(preset.id)}
              >
                <Camera size={12} className="dock-btn-icon-prefix" />
                <span>{preset.label}</span>
              </button>
            ))}
          </div>

          <div className="dock-divider" aria-hidden="true" />

          <div className="dock-group" role="group" aria-label="Playback toggles">
            <button
              type="button"
              className={`dock-btn dock-btn--icon ${isRotating ? 'dock-btn--subtle-active' : ''}`}
              onClick={onToggleRotate}
              title={isRotating ? 'Pause rotation' : 'Resume rotation'}
              aria-label={isRotating ? 'Pause rotation' : 'Resume rotation'}
            >
              {isRotating ? <Pause size={14} /> : <Play size={14} />}
            </button>
            <button
              type="button"
              className={`dock-btn dock-btn--icon ${windEnabled ? 'dock-btn--subtle-active' : ''}`}
              onClick={onToggleWind}
              title={windEnabled ? 'Calm breeze' : 'Enable breeze'}
              aria-label={windEnabled ? 'Calm breeze' : 'Enable breeze'}
            >
              <Wind size={14} />
            </button>
            <button
              type="button"
              className="dock-btn dock-btn--icon"
              onClick={onReplay}
              title="Replay bloom reveal"
              aria-label="Replay bloom reveal"
            >
              <RotateCcw size={14} />
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}
