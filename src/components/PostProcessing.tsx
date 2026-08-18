import { useMemo } from 'react';
import {
  EffectComposer,
  Bloom,
  Vignette,
  Noise,
  ChromaticAberration,
} from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import * as THREE from 'three';
import { PROFILE } from '../lib/quality';

export function PostProcessing() {
  // Allocated once. As a fresh Vector2 on every render it forced the effect to
  // rebuild its uniform each time the component re-rendered.
  const aberrationOffset = useMemo(() => new THREE.Vector2(0.00022, 0.00022), []);

  // MSAA and the grain pass are both pure fill-rate cost, which is exactly
  // what a phone GPU has least of, so both come off on the lower tiers.
  return (
    <EffectComposer multisampling={PROFILE.multisampling}>
      {/*
        Was threshold 0.9 / intensity 2.0, which bloomed ordinary lit surfaces,
        not just emissive ones -- every planet wore a halo and the whole frame
        went soft and milky. The Sun's shader and the flare sprites write values
        well above 1.0, so a threshold at 1.0 keeps the glow where it belongs
        and everything else stays sharp.
      */}
      <Bloom
        luminanceThreshold={1.0}
        luminanceSmoothing={0.25}
        mipmapBlur
        radius={0.62}
        intensity={0.95}
      />
      <ChromaticAberration offset={aberrationOffset} />
      {PROFILE.grain ? <Noise opacity={0.022} blendFunction={BlendFunction.OVERLAY} /> : null}
      <Vignette eskil={false} offset={0.26} darkness={0.55} />
    </EffectComposer>
  );
}
