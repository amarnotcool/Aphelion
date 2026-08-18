import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import vertexShader from '../shaders/sun.vert';
import fragmentShader from '../shaders/sun.frag';
import flareVertexShader from '../shaders/flare.vert';
import flareFragmentShader from '../shaders/flare.frag';

const RADIUS = 40;
const FLARE_REACH = 24;

// Radial falloff for the corona sprite. The stops are shaped like an
// atmospheric glow rather than a linear ramp, so there is no visible edge
// where the gradient ends.
function makeGlowTexture(): THREE.Texture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    // exp falloff, held near 1 in the core then decaying smoothly to 0
    const a = Math.pow(1 - t, 3.2) * Math.exp(-t * 2.1);
    grad.addColorStop(t, `rgba(255, 255, 255, ${a.toFixed(4)})`);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function Sun({ position }: { position: [number, number, number] }) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const flareMaterialRef = useRef<THREE.ShaderMaterial>(null);
  const coronaRef = useRef<THREE.Sprite>(null);

  // Spawn points on the photosphere plus per-particle size, phase and rate.
  // All static: the shader derives motion from time.
  const { flarePositions, flareSizes, flareSeeds, flareSpeeds } = useMemo(() => {
    const count = 1400;
    const pos = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);
    const speeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const sinPhi = Math.sin(phi);

      pos[i * 3] = sinPhi * Math.cos(theta);
      pos[i * 3 + 1] = sinPhi * Math.sin(theta);
      pos[i * 3 + 2] = Math.cos(phi);

      sizes[i] = 0.8 + Math.pow(Math.random(), 2) * 3.4;
      seeds[i] = Math.random();
      speeds[i] = 0.06 + Math.random() * 0.12;
    }

    return { flarePositions: pos, flareSizes: sizes, flareSeeds: seeds, flareSpeeds: speeds };
  }, []);

  const sunUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  const glowTexture = useMemo(() => makeGlowTexture(), []);

  const flareUniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uRadius: { value: RADIUS * 0.99 },
      uReach: { value: FLARE_REACH },
    }),
    []
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;

    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = t;
    }

    if (flareMaterialRef.current) {
      flareMaterialRef.current.uniforms.uTime.value = t;
      flareMaterialRef.current.uniforms.uPixelRatio.value = state.gl.getPixelRatio();
    }

    // Slow breathing of the inner corona
    if (coronaRef.current) {
      const s = 132 * (1.0 + Math.sin(t * 0.8) * 0.025);
      coronaRef.current.scale.set(s, s, 1);
    }
  });

  return (
    <group position={position}>
      {/* Core photosphere with animated FBM turbulence */}
      <mesh>
        <sphereGeometry args={[RADIUS, 48, 48]} />
        <shaderMaterial
          ref={materialRef}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          uniforms={sunUniforms}
          toneMapped={false}
        />
      </mesh>

      {/* Solar flare / prominence plasma, animated entirely on the GPU */}
      <points frustumCulled={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[flarePositions, 3]} />
          <bufferAttribute attach="attributes-aSize" args={[flareSizes, 1]} />
          <bufferAttribute attach="attributes-aSeed" args={[flareSeeds, 1]} />
          <bufferAttribute attach="attributes-aSpeed" args={[flareSpeeds, 1]} />
        </bufferGeometry>
        <shaderMaterial
          ref={flareMaterialRef}
          vertexShader={flareVertexShader}
          fragmentShader={flareFragmentShader}
          uniforms={flareUniforms}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </points>

{/*
        The corona used to be two back-side spheres. A sphere of uniform
        opacity has a hard silhouette, so it read as two flat concentric discs
        stamped over the Sun instead of a glow. Camera-facing sprites with a
        smooth radial falloff have no edge at all.
      */}
      <sprite ref={coronaRef} scale={[132, 132, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#ff7a24"
          transparent
          opacity={0.55}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>

      <sprite scale={[290, 290, 1]}>
        <spriteMaterial
          map={glowTexture}
          color="#ff4d0d"
          transparent
          opacity={0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </sprite>

    </group>
  );
}
