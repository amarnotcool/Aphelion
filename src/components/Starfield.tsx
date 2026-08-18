import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import vertexShader from '../shaders/stars.vert';
import fragmentShader from '../shaders/stars.frag';

// Stellar colour by rough spectral class, weighted the way a real sky is:
// mostly white through amber, with a scattering of hot blue and cool red.
const SPECTRUM: [number, number, number, number][] = [
  // r, g, b, cumulative weight
  [0.72, 0.80, 1.0, 0.06], // O/B  blue
  [0.85, 0.90, 1.0, 0.18], // A    blue-white
  [1.0, 0.99, 0.96, 0.45], // F    white
  [1.0, 0.94, 0.80, 0.72], // G    yellow-white
  [1.0, 0.86, 0.65, 0.91], // K    amber
  [1.0, 0.74, 0.55, 1.0], // M    red
];

function pickColour(r: number): [number, number, number] {
  for (const [cr, cg, cb, w] of SPECTRUM) {
    if (r <= w) return [cr, cg, cb];
  }
  return [1, 1, 1];
}

export function Starfield({ count = 9000 }: { count?: number }) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const pointsRef = useRef<THREE.Points>(null);

  const { positions, sizes, seeds, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    // Tilted galactic plane, so the field has structure instead of reading as
    // uniform static. Roughly half the stars are pulled toward this band.
    const bandNormal = new THREE.Vector3(0.35, 0.86, 0.37).normalize();
    const dir = new THREE.Vector3();

    for (let i = 0; i < count; i++) {
      // Uniform direction on the sphere.
      const u = Math.random() * 2 - 1;
      const theta = Math.random() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      dir.set(s * Math.cos(theta), s * Math.sin(theta), u);

      // Flatten a share of them toward the band by shrinking the component
      // along its normal.
      if (Math.random() < 0.45) {
        const along = dir.dot(bandNormal);
        dir.addScaledVector(bandNormal, -along * (0.72 + Math.random() * 0.2));
        dir.normalize();
      }

      const r = 2600;
      pos[i * 3] = dir.x * r;
      pos[i * 3 + 1] = dir.y * r;
      pos[i * 3 + 2] = dir.z * r;

      // Power law: the great majority are dim, a handful carry the sky.
      const m = Math.random();
      sizes[i] = 0.7 + Math.pow(m, 7) * 5.2;

      seeds[i] = Math.random();

      const [cr, cg, cb] = pickColour(Math.random());
      // Dim stars desaturate toward grey, as they do to the eye.
      const sat = 0.45 + Math.pow(m, 3) * 0.55;
      colors[i * 3] = 1 + (cr - 1) * sat;
      colors[i * 3 + 1] = 1 + (cg - 1) * sat;
      colors[i * 3 + 2] = 1 + (cb - 1) * sat;

      // Brightness folded into colour, since blending is additive.
      const lum = 0.25 + Math.pow(m, 4) * 0.95;
      colors[i * 3] *= lum;
      colors[i * 3 + 1] *= lum;
      colors[i * 3 + 2] *= lum;
    }

    return { positions: pos, sizes, seeds, colors };
  }, [count]);

  useFrame((state) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.elapsedTime;
      materialRef.current.uniforms.uPixelRatio.value = state.gl.getPixelRatio();
    }
    // Pin the field to the camera. Stars are effectively at infinity, so they
    // must not translate with it -- previously they sat 800-1200 units out
    // while the camera travelled ~1700, so the whole sky slid around like
    // nearby geometry. Only rotation should move them, which it still does.
    if (pointsRef.current) {
      pointsRef.current.position.copy(state.camera.position);
    }
  });

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
    }),
    []
  );

  return (
    <points ref={pointsRef} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
        <bufferAttribute attach="attributes-aSeed" args={[seeds, 1]} />
        <bufferAttribute attach="attributes-aColor" args={[colors, 3]} />
      </bufferGeometry>
      <shaderMaterial
        ref={materialRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
}
