import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PlanetGlow } from './PlanetGlow';

export function Jupiter({ position }: { position: [number, number, number] }) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (meshRef.current) meshRef.current.rotation.y = t * 0.04;
  });

  const texture = useMemo(() => {
    const w = 2048, h = 1024;
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // Base — warm cream/tan
    ctx.fillStyle = '#c8a878';
    ctx.fillRect(0, 0, w, h);

    // Detailed bands — alternating zones and belts
    const bands = [
      { y: 0.05, h: 0.08, color: '#e8d0a8', alpha: 0.8 },    // North polar
      { y: 0.13, h: 0.06, color: '#8a6a40', alpha: 0.7 },    // NTB
      { y: 0.19, h: 0.10, color: '#d4b880', alpha: 0.7 },    // NTZ
      { y: 0.29, h: 0.07, color: '#9a7040', alpha: 0.8 },    // NEB (dark)
      { y: 0.36, h: 0.10, color: '#e0c8a0', alpha: 0.7 },    // EZ (bright)
      { y: 0.46, h: 0.08, color: '#8a5a30', alpha: 0.85 },   // SEB (darkest)
      { y: 0.54, h: 0.10, color: '#d8c090', alpha: 0.7 },    // STZ
      { y: 0.64, h: 0.06, color: '#a07848', alpha: 0.75 },   // STB
      { y: 0.70, h: 0.10, color: '#d0b888', alpha: 0.7 },    // SSTZ
      { y: 0.80, h: 0.05, color: '#90684a', alpha: 0.7 },    // SSTB
      { y: 0.85, h: 0.15, color: '#b0a080', alpha: 0.6 },    // South polar
    ];

    for (const band of bands) {
      ctx.globalAlpha = band.alpha;
      ctx.fillStyle = band.color;
      ctx.fillRect(0, band.y * h, w, band.h * h);

      // Turbulence within each band
      for (let x = 0; x < w; x += 6) {
        const bandY = band.y * h;
        const bandH = band.h * h;
        for (let dy = 0; dy < bandH; dy += 3) {
          const wave = Math.sin((x + dy * 3) * 0.015) * 4;
          ctx.globalAlpha = Math.random() * 0.15 + 0.05;
          const shade = Math.random() > 0.5 ? 15 : -15;
          const r = parseInt(band.color.slice(1, 3), 16) + shade;
          const g = parseInt(band.color.slice(3, 5), 16) + shade;
          const b = parseInt(band.color.slice(5, 7), 16) + shade;
          ctx.fillStyle = `rgb(${Math.max(0, Math.min(255, r))},${Math.max(0, Math.min(255, g))},${Math.max(0, Math.min(255, b))})`;
          ctx.fillRect(x + wave, bandY + dy, 6, 3);
        }
      }
    }

    // Great Red Spot
    ctx.globalAlpha = 0.8;
    const grsX = w * 0.65, grsY = h * 0.50;
    // Outer ring
    ctx.fillStyle = '#c04820';
    ctx.beginPath();
    ctx.ellipse(grsX, grsY, 55, 30, -0.1, 0, Math.PI * 2);
    ctx.fill();
    // Inner eye
    ctx.fillStyle = '#e06838';
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.ellipse(grsX, grsY, 35, 18, -0.1, 0, Math.PI * 2);
    ctx.fill();
    // Centre
    ctx.fillStyle = '#d85828';
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    ctx.ellipse(grsX, grsY, 15, 8, -0.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);

  return (
    <group position={position}>
      <mesh ref={meshRef}>
        <sphereGeometry args={[28, 48, 48]} />
        <meshStandardMaterial
          map={texture}
          roughness={0.65}
          metalness={0.05}
          emissive="#1a1208"
          emissiveIntensity={0.15}
        />
      </mesh>
      {/* Atmosphere haze */}
      <PlanetGlow radius={29} color="#e0c48c" opacity={0.4} spread={1.5} />
    </group>
  );
}
