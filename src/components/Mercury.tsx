import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

// Simple 2D value noise for texture generation
function noise2D(x: number, y: number): number {
  const sin = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return sin - Math.floor(sin);
}

function fbm(x: number, y: number, octaves: number = 4): number {
  let value = 0,
    amplitude = 0.5,
    frequency = 1;
  for (let i = 0; i < octaves; i++) {
    value += amplitude * noise2D(x * frequency, y * frequency);
    amplitude *= 0.5;
    frequency *= 2.0;
  }
  return value;
}

export function Mercury({ position }: { position: [number, number, number] }) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((_state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.015;
    }
  });

  const texture = useMemo(() => {
    // 512x256 is ample for a body this small on screen, and it cuts the noise
    // pass to a quarter of the pixels. The old version ran a 5-octave fbm plus
    // a canvas fillRect for each of 262144 sample points on the main thread
    // during render, which is most of the hitch before the scene appears.
    const w = 512;
    const h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // Base regolith, written straight into pixel memory rather than through
    // a quarter-million canvas draw calls.
    const image = ctx.createImageData(w, h);
    const data = image.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const n = fbm((x / w) * 8, (y / h) * 8, 5);
        const base = 90 + n * 60;
        const i = (y * w + x) * 4;
        data[i] = base;
        data[i + 1] = base * 0.95;
        data[i + 2] = base * 0.9;
        data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);

    // Craters -- varying sizes, with rims
    for (let i = 0; i < 120; i++) {
      const cx = Math.random() * w;
      const cy = Math.random() * h;
      const r = Math.random() * 9 + 1.5;

      // Dark crater floor
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#3a3530';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Bright rim
      ctx.globalAlpha = 0.3;
      ctx.strokeStyle = '#9a9590';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);

  return (
    <mesh ref={meshRef} position={position}>
      <sphereGeometry args={[4.5, 48, 48]} />
      <meshStandardMaterial
        map={texture}
        roughness={0.95}
        metalness={0.05}
        emissive="#201a15"
        emissiveIntensity={0.12}
      />
    </mesh>
  );
}
