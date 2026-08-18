import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import vertexShader from '../shaders/dust.vert';
import fragmentShader from '../shaders/dust.frag';

// Half extents of the volume that travels with the camera. Wide and flat-ish,
// deep along the flight axis.
const BOX = new THREE.Vector3(190, 130, 430);

export function CosmicDust({ count = 2200 }: { count?: number }) {
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  const { positions, sizes, seeds } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      // Seeded anywhere in the box; the shader wraps them around the camera
      // from here on, so the starting distribution is all that matters.
      pos[i * 3] = (Math.random() * 2 - 1) * BOX.x;
      pos[i * 3 + 1] = (Math.random() * 2 - 1) * BOX.y;
      pos[i * 3 + 2] = (Math.random() * 2 - 1) * BOX.z;

      // Skewed small: a few close motes carry the sense of speed, the rest
      // are barely-there specks. Uniform sizes were what made the old dust
      // read as a flat sheet of identical dots.
      sizes[i] = 0.5 + Math.pow(Math.random(), 3) * 4.0;
      seeds[i] = Math.random();
    }

    return { positions: pos, sizes, seeds };
  }, [count]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uCamPos: { value: new THREE.Vector3() },
      uBox: { value: BOX.clone() },
      uColorWarm: { value: new THREE.Color('#e8ddc8') },
      uColorCold: { value: new THREE.Color('#8fa3c0') },
      uOpacity: { value: 0.5 },
    }),
    []
  );

  useFrame((state) => {
    const mat = materialRef.current;
    if (!mat) return;
    mat.uniforms.uTime.value = state.clock.elapsedTime;
    mat.uniforms.uPixelRatio.value = state.gl.getPixelRatio();
    mat.uniforms.uCamPos.value.copy(state.camera.position);
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
        <bufferAttribute attach="attributes-aSeed" args={[seeds, 1]} />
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
