import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PlanetGlow } from './PlanetGlow';

export function Earth({ position }: { position: [number, number, number] }) {
  const groupRef = useRef<THREE.Group>(null);
  const earthRef = useRef<THREE.Mesh>(null);
  const cloudRef = useRef<THREE.Mesh>(null);
  const moonPivotRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (earthRef.current) earthRef.current.rotation.y = t * 0.08;
    if (cloudRef.current) {
      cloudRef.current.rotation.y = t * 0.06;
      cloudRef.current.rotation.x = Math.sin(t * 0.02) * 0.03;
    }
    if (moonPivotRef.current) moonPivotRef.current.rotation.y = t * 0.25;
  });

  const earthTexture = useMemo(() => {
    const w = 1024,
      h = 512;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // Ocean, including its depth variation, written directly to pixel memory.
    // This replaced a nested loop of ~116000 fillRect calls that ran
    // synchronously during the first render.
    const image = ctx.createImageData(w, h);
    const data = image.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const n = Math.sin(x * 0.02 + y * 0.04) * Math.cos(y * 0.03 - x * 0.016);
        const t = Math.abs(n) * 0.15;
        // Lerp between the two depth tints over the #0a2a4a base.
        const shallow = n > 0;
        const r = 10 + (shallow ? 4 : -4) * t * 10;
        const g = 42 + (shallow ? 11 : -12) * t * 10;
        const b = 74 + (shallow ? 14 : -18) * t * 10;
        const i = (y * w + x) * 4;
        data[i] = r;
        data[i + 1] = g;
        data[i + 2] = b;
        data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);

    // Continents -- layered for a more natural look
    const landColor = (
      base: string,
      x: number,
      y: number,
      rx: number,
      ry: number,
      rot: number = 0
    ) => {
      ctx.fillStyle = base;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
      // Terrain variation
      ctx.fillStyle = '#1a4a25';
      ctx.globalAlpha = 0.3;
      ctx.beginPath();
      ctx.ellipse(x + rx * 0.2, y - ry * 0.1, rx * 0.6, ry * 0.5, rot + 0.2, 0, Math.PI * 2);
      ctx.fill();
    };

    // Eurasia
    landColor('#2a5a35', w * 0.6, h * 0.3, w * 0.18, h * 0.08, -0.15);
    // Africa
    landColor('#3a6a30', w * 0.53, h * 0.52, w * 0.04, h * 0.12, 0.1);
    // North America
    landColor('#2a5530', w * 0.22, h * 0.32, w * 0.08, h * 0.1, 0.2);
    // South America
    landColor('#2a6030', w * 0.28, h * 0.6, w * 0.04, h * 0.12, 0.15);
    // Australia
    landColor('#5a6a30', w * 0.78, h * 0.62, w * 0.04, h * 0.03, 0.3);

    // Antarctica
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#c8c0b0';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.97, w * 0.3, h * 0.04, 0, 0, Math.PI * 2);
    ctx.fill();
    // Arctic
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.03, w * 0.15, h * 0.03, 0, 0, Math.PI * 2);
    ctx.fill();

    // Deserts
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#8a7a50';
    ctx.beginPath();
    ctx.ellipse(w * 0.55, h * 0.42, w * 0.06, h * 0.03, -0.1, 0, Math.PI * 2);
    ctx.fill(); // Sahara
    ctx.beginPath();
    ctx.ellipse(w * 0.68, h * 0.4, w * 0.04, h * 0.02, 0, 0, Math.PI * 2);
    ctx.fill(); // Middle East

    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }, []);

  const cloudTexture = useMemo(() => {
    const w = 1024,
      h = 512;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    ctx.clearRect(0, 0, w, h);

    // Soft puff stamped from a radial gradient. The previous version drew 60
    // long thin ellipses, which wrapped onto the sphere as hard diagonal
    // streaks that read as scratches on the surface rather than cloud.
    const puff = (cx: number, cy: number, r: number, alpha: number) => {
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, `rgba(255,255,255,${alpha})`);
      g.addColorStop(0.45, `rgba(255,255,255,${alpha * 0.55})`);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    };

    // Latitude bands, mirroring the real circulation cells: heavy cloud at the
    // equator and mid latitudes, clear over the subtropics.
    const bandDensity = (v: number) => {
      const lat = (v - 0.5) * 2; // -1 pole .. 1 pole
      const equator = Math.exp(-Math.pow(lat / 0.16, 2));
      const midLat = Math.exp(-Math.pow((Math.abs(lat) - 0.62) / 0.2, 2));
      return 0.25 + equator * 0.9 + midLat * 0.8;
    };

    // Clusters, so cloud gathers into systems instead of spreading evenly.
    for (let c = 0; c < 90; c++) {
      const cx = Math.random() * w;
      const cy = Math.random() * h;
      if (Math.random() > bandDensity(cy / h)) continue;

      const spreadX = 40 + Math.random() * 90;
      const spreadY = 12 + Math.random() * 26;
      const puffs = 6 + Math.floor(Math.random() * 10);

      for (let i = 0; i < puffs; i++) {
        const ox = (Math.random() - 0.5) * 2 * spreadX;
        const oy = (Math.random() - 0.5) * 2 * spreadY;
        puff(cx + ox, cy + oy, 10 + Math.random() * 26, 0.1 + Math.random() * 0.16);
      }
    }

    // A few tight spirals for storm systems.
    for (let i = 0; i < 6; i++) {
      const cx = Math.random() * w;
      const cy = h * (0.2 + Math.random() * 0.6);
      const arms = 26;
      for (let a = 0; a < arms; a++) {
        const t = a / arms;
        const ang = t * Math.PI * 3.2;
        const rad = 6 + t * 40;
        puff(cx + Math.cos(ang) * rad, cy + Math.sin(ang) * rad * 0.55, 9 + t * 12, 0.16);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }, []);

  const moonTexture = useMemo(() => {
    const w = 512,
      h = 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // Lunar grey with surface variation, again straight to pixel memory.
    const image = ctx.createImageData(w, h);
    const data = image.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const n = Math.sin(x * 0.05 + y * 0.08) * Math.cos(y * 0.03);
        const t = Math.abs(n) * 0.2;
        const up = n > 0;
        const i = (y * w + x) * 4;
        data[i] = 154 + (up ? 22 : -42) * t * 5;
        data[i + 1] = 149 + (up ? 19 : -43) * t * 5;
        data[i + 2] = 144 + (up ? 16 : -48) * t * 5;
        data[i + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);

    // Maria (dark basaltic plains)
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = '#4a4540';
    ctx.beginPath();
    ctx.ellipse(150, 100, 50, 40, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(300, 80, 35, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(220, 150, 25, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    // Craters
    for (let i = 0; i < 60; i++) {
      const cx = Math.random() * w;
      const cy = Math.random() * h;
      const r = Math.random() * 8 + 1;
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = '#605a50';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 0.2;
      ctx.strokeStyle = '#a09890';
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
    <group ref={groupRef} position={position}>
      {/* Earth */}
      <mesh ref={earthRef}>
        <sphereGeometry args={[10, 48, 48]} />
        <meshStandardMaterial
          map={earthTexture}
          roughness={0.55}
          metalness={0.1}
          emissive="#0a1520"
          emissiveIntensity={0.15}
        />
      </mesh>

      {/* Cloud layer */}
      <mesh ref={cloudRef}>
        <sphereGeometry args={[10.15, 40, 40]} />
        <meshStandardMaterial
          map={cloudTexture}
          transparent
          opacity={0.45}
          roughness={1}
          depthWrite={false}
        />
      </mesh>

      {/* Atmosphere rim glow */}
      <PlanetGlow radius={10.6} color="#4a8ec8" opacity={0.55} spread={1.55} />

      {/* Moon orbit */}
      <group ref={moonPivotRef} rotation={[0.1, 0, 0.08]}>
        <mesh position={[20, 0, 0]}>
          <sphereGeometry args={[2.7, 32, 32]} />
          <meshStandardMaterial
            map={moonTexture}
            roughness={0.92}
            emissive="#1a1815"
            emissiveIntensity={0.1}
          />
        </mesh>
      </group>
    </group>
  );
}
