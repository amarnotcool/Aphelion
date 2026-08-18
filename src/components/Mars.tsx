import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PlanetGlow } from './PlanetGlow';

export function Mars({ position }: { position: [number, number, number] }) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) meshRef.current.rotation.y = state.clock.elapsedTime * 0.07;
  });

  const texture = useMemo(() => {
    const w = 1024, h = 512;
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // Rusty base
    ctx.fillStyle = '#8b4020';
    ctx.fillRect(0, 0, w, h);

    // Terrain noise
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 4) {
        const n1 = Math.sin(x * 0.02 + y * 0.03) * Math.cos(y * 0.015 - x * 0.01);
        const n2 = Math.sin(x * 0.05 + y * 0.07) * 0.3;
        const n = n1 + n2;
        ctx.globalAlpha = Math.abs(n) * 0.35;
        const colors = ['#a0522d', '#6b3410', '#c4713a', '#7a3a18', '#5a2d0c'];
        ctx.fillStyle = colors[Math.floor(Math.abs(n * 5)) % colors.length];
        ctx.fillRect(x, y, 4, 2);
      }
    }

    // Valles Marineris — dark canyon system
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = '#3a1a08';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.3, h * 0.48);
    ctx.bezierCurveTo(w * 0.4, h * 0.46, w * 0.5, h * 0.5, w * 0.65, h * 0.47);
    ctx.stroke();

    // Olympus Mons — large shield volcano
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#5a2d0c';
    ctx.beginPath();
    ctx.arc(w * 0.35, h * 0.32, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.2;
    ctx.fillStyle = '#7a4a25';
    ctx.beginPath();
    ctx.arc(w * 0.35, h * 0.32, 20, 0, Math.PI * 2);
    ctx.fill();
    // Caldera
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = '#3a1a0a';
    ctx.beginPath();
    ctx.arc(w * 0.35, h * 0.32, 6, 0, Math.PI * 2);
    ctx.fill();

    // North polar cap
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = '#d8d0c0';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, 12, w * 0.22, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    // South polar cap (smaller)
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h - 15, w * 0.12, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Impact craters
    for (let i = 0; i < 30; i++) {
      const cx = Math.random() * w;
      const cy = 50 + Math.random() * (h - 100);
      const r = Math.random() * 12 + 2;
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = '#4a2010';
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.15;
      ctx.strokeStyle = '#9a6040';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    }

    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);

  return (
    <group position={position}>
      <mesh ref={meshRef}>
        <sphereGeometry args={[5.5, 48, 48]} />
        <meshStandardMaterial
          map={texture}
          roughness={0.88}
          metalness={0.05}
          emissive="#2a1008"
          emissiveIntensity={0.18}
        />
      </mesh>
      {/* Thin atmosphere */}
      <PlanetGlow radius={5.8} color="#c87a48" opacity={0.32} spread={1.6} />
    </group>
  );
}
