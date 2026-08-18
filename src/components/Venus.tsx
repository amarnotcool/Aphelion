import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PlanetGlow } from './PlanetGlow';

export function Venus({ position }: { position: [number, number, number] }) {
  const bodyRef = useRef<THREE.Mesh>(null);
  const atmoRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (bodyRef.current) bodyRef.current.rotation.y = -t * 0.005; // Retrograde
    if (atmoRef.current) {
      atmoRef.current.rotation.y = t * 0.02;
      atmoRef.current.rotation.x = Math.sin(t * 0.01) * 0.05;
    }
  });

  const surfaceTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    // Hot yellowish surface
    ctx.fillStyle = '#8a6a30';
    ctx.fillRect(0, 0, 1024, 512);

    // Volcanic terrain
    for (let y = 0; y < 512; y += 2) {
      for (let x = 0; x < 1024; x += 4) {
        const n = Math.sin(x * 0.03 + y * 0.05) * Math.cos(y * 0.02 - x * 0.01);
        ctx.globalAlpha = Math.abs(n) * 0.4;
        ctx.fillStyle = n > 0 ? '#a07838' : '#6a4a20';
        ctx.fillRect(x, y, 4, 2);
      }
    }
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);

  const cloudTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = 'rgba(0,0,0,0)';
    ctx.fillRect(0, 0, 512, 256);

    // Swirling sulfuric cloud bands
    for (let y = 0; y < 256; y += 3) {
      ctx.globalAlpha = Math.random() * 0.25 + 0.08;
      const hue = 35 + Math.random() * 15;
      ctx.fillStyle = `hsl(${hue}, 50%, ${55 + Math.random() * 20}%)`;
      const wave = Math.sin(y * 0.08) * 20;
      ctx.fillRect(wave, y, 512, 2 + Math.random() * 4);
    }
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);

  return (
    <group position={position}>
      {/* Solid body */}
      <mesh ref={bodyRef}>
        <sphereGeometry args={[9, 48, 48]} />
        <meshStandardMaterial
          map={surfaceTexture}
          roughness={0.8}
          emissive="#3a2a10"
          emissiveIntensity={0.18}
        />
      </mesh>

      {/* Dense cloud layer */}
      <mesh ref={atmoRef}>
        <sphereGeometry args={[9.4, 48, 48]} />
        <meshStandardMaterial
          map={cloudTexture}
          transparent
          opacity={0.55}
          roughness={1}
          depthWrite={false}
        />
      </mesh>

      {/* Outer atmospheric glow */}
      <PlanetGlow radius={10} color="#e0b45a" opacity={0.5} spread={1.75} />
    </group>
  );
}
