import { useMemo, useRef, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { PROFILE } from '../lib/quality';

const COUNT = PROFILE.asteroids;
const INNER_RADIUS = 52;
const OUTER_RADIUS = 165;

/**
 * A ring of rubble the camera flies through on the leg between Mars and
 * Jupiter. The ring is a torus around the flight axis with a clear hole in the
 * middle, so the camera passes through the gap rather than clipping rocks.
 */
export function AsteroidBelt({ centreZ = 120 }: { centreZ?: number }) {
  const groupRef = useRef<THREE.Group>(null);
  const meshRef = useRef<THREE.InstancedMesh>(null);

  const asteroids = useMemo(() => {
    const dummy = new THREE.Object3D();
    const colour = new THREE.Color();
    const matrices: THREE.Matrix4[] = [];
    const colours: THREE.Color[] = [];

    for (let i = 0; i < COUNT; i++) {
      // Density falls off toward both edges, which reads far more like a belt
      // than the flat uniform band it used to be.
      const edge = Math.random() + Math.random(); // triangular, peaks mid-ring
      const radius = INNER_RADIUS + (OUTER_RADIUS - INNER_RADIUS) * (edge / 2);
      const angle = Math.random() * Math.PI * 2;

      // Thicker at the inner edge, tapering outward.
      const spread = 34 * (1 - (radius - INNER_RADIUS) / (OUTER_RADIUS - INNER_RADIUS)) + 10;
      const z = (Math.random() - 0.5) * spread;

      dummy.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, z);
      dummy.rotation.set(
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2
      );

      // Irregular, non-uniform scale so no two rocks share a silhouette.
      const base = 0.35 + Math.pow(Math.random(), 2.2) * 2.6 + (Math.random() > 0.985 ? 3.5 : 0);
      dummy.scale.set(
        base * (0.7 + Math.random() * 0.6),
        base * (0.7 + Math.random() * 0.6),
        base * (0.7 + Math.random() * 0.6)
      );

      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());

      // Slight per-rock albedo variation, otherwise 2600 identically shaded
      // bodies look like one stamped-out object repeated.
      const shade = 0.55 + Math.random() * 0.5;
      colour.setRGB(shade * 1.0, shade * 0.97, shade * 0.92);
      colours.push(colour.clone());
    }

    return { matrices, colours };
  }, []);

  // Matrices are written once. Previously this ran every frame for 3500
  // instances -- composing and uploading 3500 matrices per frame was one of
  // the two biggest sources of the sluggishness. The belt's visible motion is
  // the ring rotating as a whole, which is a single group transform.
  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    for (let i = 0; i < asteroids.matrices.length; i++) {
      mesh.setMatrixAt(i, asteroids.matrices[i]);
      mesh.setColorAt(i, asteroids.colours[i]);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [asteroids]);

  useFrame((_state, delta) => {
    if (groupRef.current) {
      groupRef.current.rotation.z += delta * 0.012;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0, centreZ]} rotation={[0.22, 0.1, 0]}>
      <instancedMesh
        ref={meshRef}
        args={[undefined, undefined, COUNT]}
        frustumCulled={false}
        castShadow={false}
        receiveShadow={false}
      >
        {/* detail 1: the camera flies straight through this belt, so the
            nearest rocks fill a good part of the frame and a bare
            dodecahedron reads as an obvious 12-sided solid. */}
        <dodecahedronGeometry args={[1, 1]} />
        <meshStandardMaterial
          color="#8a8078"
          roughness={0.95}
          metalness={0.08}
          emissive="#0e1014"
          emissiveIntensity={0.35}
          flatShading
        />
      </instancedMesh>
    </group>
  );
}
