import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PlanetGlow } from './PlanetGlow';

export function Neptune({ position }: { position: [number, number, number] }) {
  const bodyRef = useRef<THREE.Mesh>(null);
  const cloudRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (bodyRef.current) bodyRef.current.rotation.y = t * 0.06;
    if (cloudRef.current) {
      cloudRef.current.rotation.y = t * 0.08;
      cloudRef.current.rotation.x = Math.sin(t * 0.02) * 0.02;
    }
  });

  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024; canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    // Deep blue gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#1a3060');
    grad.addColorStop(0.3, '#2a4a8a');
    grad.addColorStop(0.5, '#3060a0');
    grad.addColorStop(0.7, '#2a4a8a');
    grad.addColorStop(1, '#1a3060');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    // Wind bands
    for (let y = 0; y < 512; y += 6) {
      ctx.globalAlpha = Math.random() * 0.15 + 0.05;
      const wave = Math.sin(y * 0.03) * 10;
      ctx.fillStyle = Math.random() > 0.5 ? '#4070b0' : '#1a3570';
      ctx.fillRect(wave, y, 1024, 4 + Math.random() * 4);
    }

    // Great Dark Spot
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = '#0a1a40';
    ctx.beginPath();
    ctx.ellipse(700, 250, 50, 25, -0.15, 0, Math.PI * 2);
    ctx.fill();
    // Bright companion cloud
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = '#80a0d0';
    ctx.beginPath();
    ctx.ellipse(730, 220, 25, 8, -0.1, 0, Math.PI * 2);
    ctx.fill();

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
    ctx.clearRect(0, 0, 512, 256);

    // High-altitude methane clouds
    for (let i = 0; i < 20; i++) {
      ctx.globalAlpha = Math.random() * 0.12 + 0.04;
      ctx.fillStyle = '#8ab0e0';
      ctx.beginPath();
      ctx.ellipse(
        Math.random() * 512,
        Math.random() * 256,
        Math.random() * 40 + 10,
        Math.random() * 8 + 2,
        Math.random() * Math.PI,
        0, Math.PI * 2
      );
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);

  return (
    <group position={position}>
      <mesh ref={bodyRef}>
        <sphereGeometry args={[13, 48, 48]} />
        <meshStandardMaterial
          map={texture}
          roughness={0.5}
          metalness={0.15}
          emissive="#0a1530"
          emissiveIntensity={0.25}
        />
      </mesh>

      {/* Cloud layer */}
      <mesh ref={cloudRef}>
        <sphereGeometry args={[13.2, 24, 24]} />
        <meshStandardMaterial
          map={cloudTexture}
          transparent
          opacity={0.4}
          depthWrite={false}
        />
      </mesh>

      {/* Atmosphere glow */}
      <PlanetGlow radius={13.6} color="#3f78c8" opacity={0.5} spread={1.6} />
    </group>
  );
}
