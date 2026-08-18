import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PlanetGlow } from './PlanetGlow';

export function Uranus({ position }: { position: [number, number, number] }) {
  const bodyRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (bodyRef.current) bodyRef.current.rotation.z = t * 0.05; // Rotates on its side
    if (ringRef.current) ringRef.current.rotation.z = t * 0.005;
  });

  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 256;
    const ctx = canvas.getContext('2d')!;

    // Pale blue-green gradient
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#5aa8a8');
    grad.addColorStop(0.3, '#7ec8c8');
    grad.addColorStop(0.5, '#8ad0d0');
    grad.addColorStop(0.7, '#7ec8c8');
    grad.addColorStop(1, '#5aa8a8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);

    // Very subtle banding
    for (let y = 0; y < 256; y += 5) {
      ctx.globalAlpha = Math.random() * 0.06 + 0.02;
      ctx.fillStyle = Math.random() > 0.5 ? '#90d8d8' : '#60b0b0';
      ctx.fillRect(0, y, 512, 3);
    }
    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);

  return (
    <group position={position} rotation={[1.7, 0, 0]}>
      <mesh ref={bodyRef}>
        <sphereGeometry args={[14, 48, 48]} />
        <meshStandardMaterial
          map={texture}
          roughness={0.5}
          metalness={0.15}
          emissive="#1a3535"
          emissiveIntensity={0.22}
        />
      </mesh>

      {/* Atmosphere */}
      <PlanetGlow radius={14.5} color="#7ec8c8" opacity={0.45} spread={1.6} />

      {/* Faint narrow ring system */}
      <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[18, 22, 64]} />
        <meshStandardMaterial
          color="#7d8ba1"
          transparent
          opacity={0.12}
          side={THREE.DoubleSide}
          roughness={0.9}
        />
      </mesh>
    </group>
  );
}
