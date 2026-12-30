import { EffectComposer, Bloom, Vignette, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';

interface EffectsProps {
  bloomScale: number;
}

/**
 * Lightweight post-processing tuned with multisampling={0} and scaled mipmap bloom
 * to eliminate frame drops on integrated and mobile GPUs while keeping soft glow.
 */
export function Effects({ bloomScale }: EffectsProps) {
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom
        mipmapBlur
        resolutionScale={bloomScale}
        luminanceThreshold={0.82}
        luminanceSmoothing={0.34}
        intensity={0.44}
      />
      <Vignette eskil={false} offset={0.28} darkness={0.6} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
