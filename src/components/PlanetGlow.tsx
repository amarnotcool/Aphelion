import { useMemo } from 'react';
import * as THREE from 'three';

let sharedGlow: THREE.Texture | null = null;

/**
 * Soft radial falloff, generated once and shared by every planet.
 */
function getGlowTexture(): THREE.Texture {
  if (sharedGlow) return sharedGlow;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);

  for (let i = 0; i <= 20; i++) {
    const t = i / 20;
    // Flat through the planet's own disc, then a smooth shoulder that reaches
    // exactly zero at the sprite edge, so there is nothing to see cutting off.
    const a = Math.pow(Math.max(0, 1 - t), 2.6) * (1 - Math.pow(t, 6));
    grad.addColorStop(t, `rgba(255,255,255,${a.toFixed(4)})`);
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  sharedGlow = tex;
  return tex;
}

/**
 * Atmospheric haze around a planet.
 *
 * This replaced a slightly-larger back-side sphere per planet. A sphere of
 * constant opacity has a hard silhouette, so what should have been haze read
 * as a crisp coloured ring drawn around the planet -- the single biggest
 * reason the bodies looked like flat vector art rather than lit objects. A
 * camera-facing sprite with a radial falloff has no silhouette at all.
 */
export function PlanetGlow({
  radius,
  color,
  opacity = 0.5,
  spread = 1.7,
}: {
  radius: number;
  color: string;
  opacity?: number;
  spread?: number;
}) {
  const texture = useMemo(() => getGlowTexture(), []);
  const size = radius * 2 * spread;

  return (
    <sprite scale={[size, size, 1]}>
      <spriteMaterial
        map={texture}
        color={color}
        transparent
        opacity={opacity}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </sprite>
  );
}
