import { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PROFILE } from '../lib/quality';

const RING_PARTICLES = PROFILE.ringParticles;

export function SaturnRings({ position }: { position: [number, number, number] }) {
  const bodyRef = useRef<THREE.Mesh>(null);
  const ringGroupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const { matrices, colours } = useMemo(() => {
    const dummy = new THREE.Object3D();
    const colour = new THREE.Color();
    const matrices: THREE.Matrix4[] = [];
    const colours: THREE.Color[] = [];

    for (let i = 0; i < RING_PARTICLES; i++) {
      const radius = 26 + Math.random() * 30;
      // Cassini Division
      if (radius > 38 && radius < 41) continue;
      // Encke Gap
      if (radius > 48 && radius < 49) continue;

      const angle = Math.random() * Math.PI * 2;

      dummy.position.set(
        Math.cos(angle) * radius,
        (Math.random() - 0.5) * 0.35,
        Math.sin(angle) * radius
      );
      dummy.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      );
      dummy.scale.setScalar(Math.random() * 0.18 + 0.04);
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());

      // Brightness varies by ring region, as it does in the real ring system.
      const region = radius < 38 ? 0.72 : radius < 48 ? 0.95 : 0.6;
      const shade = region * (0.8 + Math.random() * 0.4);
      colour.setRGB(shade, shade * 0.97, shade * 0.9);
      colours.push(colour.clone());
    }

    return { matrices, colours };
  }, []);

  const activeCount = matrices.length;

  // Saturn body texture
  const bodyTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext('2d')!;

    // Gold-tan base
    ctx.fillStyle = '#c8a868';
    ctx.fillRect(0, 0, 1024, 512);

    // Subtle bands
    for (let y = 0; y < 512; y += 4) {
      ctx.globalAlpha = Math.random() * 0.2 + 0.05;
      const hue = 35 + Math.random() * 10;
      const lightness = 50 + Math.random() * 20;
      ctx.fillStyle = `hsl(${hue}, 40%, ${lightness}%)`;
      ctx.fillRect(0, y, 1024, 3 + Math.random() * 5);
    }

    // Polar darkening
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = '#6a5a40';
    ctx.beginPath();
    ctx.ellipse(512, 10, 500, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(512, 502, 500, 40, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);

  // Written once, then the whole ring turns as a rigid body. The previous code
  // recomposed and re-uploaded 14000 instance matrices every single frame,
  // which on its own was enough to miss frame budget on a mid-range GPU.
  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    for (let i = 0; i < matrices.length; i++) {
      mesh.setMatrixAt(i, matrices[i]);
      mesh.setColorAt(i, colours[i]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [matrices, colours]);

  useFrame((_state, delta) => {
    if (ringGroupRef.current) ringGroupRef.current.rotation.y += delta * 0.045;
    if (bodyRef.current) bodyRef.current.rotation.y += delta * 0.025;
  });

  return (
    <group position={position} rotation={[0.45, 0.1, 0.25]}>
      {/* Saturn body */}
      <mesh ref={bodyRef}>
        <sphereGeometry args={[18, 48, 48]} />
        <meshStandardMaterial
          map={bodyTexture}
          roughness={0.65}
          emissive="#1a1508"
          emissiveIntensity={0.18}
        />
      </mesh>

      <group ref={ringGroupRef}>
        {/* Ring particles */}
        <instancedMesh
          ref={meshRef}
          args={[undefined, undefined, activeCount]}
          frustumCulled={false}
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color="#d8d0c0"
            emissive="#201a10"
            emissiveIntensity={0.12}
            roughness={0.85}
          />
        </instancedMesh>

        {/* Flat ring plane for visual density */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <ringGeometry args={[26, 56, 128]} />
          <meshStandardMaterial
            color="#c8c0a8"
            transparent
            opacity={0.08}
            side={THREE.DoubleSide}
            roughness={0.9}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}
