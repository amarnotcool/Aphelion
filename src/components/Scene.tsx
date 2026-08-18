import { useRef, useMemo, useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { scrollState } from '../stores/scrollProgress';
import { PROFILE, PREFERS_REDUCED_MOTION } from '../lib/quality';
import { Sun } from './Sun';
import { Mercury } from './Mercury';
import { Venus } from './Venus';
import { Earth } from './Earth';
import { Mars } from './Mars';
import { AsteroidBelt } from './AsteroidBelt';
import { Jupiter } from './Jupiter';
import { SaturnRings } from './Saturn';
import { Uranus } from './Uranus';
import { Neptune } from './Neptune';
import { Starfield } from './Starfield';
import { CosmicDust } from './CosmicDust';

// Bodies are strung along +Z in visit order and alternate left/right of the
// flight axis so each one enters frame from a different side. Spacing is set so
// the camera never passes closer to a body than roughly twice its radius.
const SUN_POS: [number, number, number] = [-70, 14, -620];
const MERCURY_POS: [number, number, number] = [26, -4, -430];
const VENUS_POS: [number, number, number] = [-30, 7, -290];
const EARTH_POS: [number, number, number] = [34, 0, -150];
const MARS_POS: [number, number, number] = [-24, -6, -10];
const BELT_Z = 120;
const JUPITER_POS: [number, number, number] = [62, -10, 250];
const SATURN_POS: [number, number, number] = [-52, 6, 430];
const URANUS_POS: [number, number, number] = [34, 14, 620];
const NEPTUNE_POS: [number, number, number] = [-34, -4, 760];

// Aspect ratios the responsive framing interpolates between: a 16:9 desktop,
// and a phone held upright.
const WIDE_ASPECT = 1.45;
const TALL_ASPECT = 0.46;

const scratchCamPos = new THREE.Vector3();
const scratchLookPos = new THREE.Vector3();
const scratchCamDir = new THREE.Vector3();
const scratchRight = new THREE.Vector3();
const scratchUp = new THREE.Vector3();
const scratchKeyDir = new THREE.Vector3();
const WORLD_UP = new THREE.Vector3(0, 1, 0);

export function Scene() {
  const cameraTargetRef = useRef(new THREE.Vector3(-45, 12, -660));
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const fovRef = useRef(40);

  // Mouse parallax tracking
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  useEffect(() => {
    // Pointer parallax is a mouse affordance. On touch there is no hover, and
    // wiring it to touchmove would fight the scroll gesture.
    if (window.matchMedia('(pointer: coarse)').matches) return;

    const onMouseMove = (e: MouseEvent) => {
      mouseRef.current.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseRef.current.targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener('mousemove', onMouseMove);
    return () => window.removeEventListener('mousemove', onMouseMove);
  }, []);

  // Camera waypoints -- 11 points, so getPoint maps index i to t = i/10, which
  // lines up with the stage centres in Overlay.tsx (0.0, 0.1 ... 0.9).
  // Z increases monotonically: the flight is one continuous outward run from
  // deep space, past the Sun, to beyond Neptune. Each stop sits at roughly
  // 4-6x the body radius so it fills the frame without overflowing the 40 deg
  // FOV, and the legs between stops stay clear of everything they pass.
  const cameraPath = useMemo(() => {
    return new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(60, 80, -1150), // t=0.0  Void -- Sun a distant ember
        new THREE.Vector3(30, 26, -470), // t=0.1  Sun -- after a close pass
        new THREE.Vector3(10, 2, -412), // t=0.2  Mercury -- tight flyby
        new THREE.Vector3(0, 14, -252), // t=0.3  Venus -- elevated
        new THREE.Vector3(-6, 6, -100), // t=0.4  Earth + Moon -- wide enough for both
        new THREE.Vector3(-8, -2, 8), // t=0.5  Mars -- level pass
        new THREE.Vector3(-20, 8, 160), // t=0.6  Jupiter -- approach through the belt
        new THREE.Vector3(34, 30, 285), // t=0.7  Saturn -- elevated, rings open
        new THREE.Vector3(-12, 24, 570), // t=0.8  Uranus -- from across the axis
        new THREE.Vector3(6, 8, 720), // t=0.9  Neptune -- close
        new THREE.Vector3(70, 110, 900), // t=1.0  Wide pullback
      ],
      false,
      'catmullrom',
      0.3
    );
  }, []);

  // LookAt waypoints -- what the camera stares at.
  const lookAtPath = useMemo(() => {
    return new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-45, 12, -660), // t=0.0  Toward the Sun
        new THREE.Vector3(...SUN_POS), // t=0.1  Sun
        new THREE.Vector3(...MERCURY_POS), // t=0.2  Mercury
        new THREE.Vector3(...VENUS_POS), // t=0.3  Venus
        new THREE.Vector3(...EARTH_POS), // t=0.4  Earth
        new THREE.Vector3(...MARS_POS), // t=0.5  Mars
        new THREE.Vector3(...JUPITER_POS), // t=0.6  Jupiter
        new THREE.Vector3(...SATURN_POS), // t=0.7  Saturn
        new THREE.Vector3(...URANUS_POS), // t=0.8  Uranus
        new THREE.Vector3(...NEPTUNE_POS), // t=0.9  Neptune
        new THREE.Vector3(0, 0, 280), // t=1.0  Look back at the system
      ],
      false,
      'catmullrom',
      0.3
    );
  }, []);

  useFrame((state, delta) => {
    // Clamped so an alt-tab stall (a huge delta) cannot snap the camera.
    const dt = Math.min(delta, 0.1);

    // One smoothing stage, not three. Lenis already eases the raw wheel input;
    // this adds a ~0.14s follow on top, and the camera then tracks the path
    // exactly. Previously the value was damped here *and* the camera position
    // was separately lerped toward the result, so wheel-to-pixel ran through
    // three chained exponential filters and the page felt like it was moving
    // through syrup.
    const scrollEase = PREFERS_REDUCED_MOTION ? 1 : 1 - Math.pow(0.0006, dt);
    scrollState.current += (scrollState.target - scrollState.current) * scrollEase;

    const mouseEase = 1 - Math.pow(0.02, dt);
    mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * mouseEase;
    mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * mouseEase;

    const t = Math.max(0, Math.min(1, scrollState.current));

    // ---- Responsive framing ---------------------------------------------
    // 0 on a 16:9 desktop, 1 on a phone held upright.
    const aspect = state.size.width / Math.max(1, state.size.height);
    const narrow = Math.max(
      0,
      Math.min(1, (WIDE_ASPECT - aspect) / (WIDE_ASPECT - TALL_ASPECT))
    );

    const camera = state.camera as THREE.PerspectiveCamera;
    const fov = 40 + narrow * 16;
    if (Math.abs(fovRef.current - fov) > 0.05) {
      fovRef.current = fov;
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    // Base spline targets
    const targetCamPos = cameraPath.getPoint(t);
    const targetLookPos = lookAtPath.getPoint(t);

    // Apply subtle parallax offset based on cursor position
    const parallaxOffsetX = mouseRef.current.x * 4;
    const parallaxOffsetY = -mouseRef.current.y * 3;

    // Dolly back as the viewport narrows. The waypoints frame each body to
    // fill roughly 62% of a 16:9 frame's *height* -- about 25 degrees across.
    // A portrait phone's entire horizontal field is only about 19 degrees, so
    // without pulling back, every planet is cropped left and right.
    scratchCamPos.copy(targetCamPos);
    if (narrow > 0) {
      const pull = 1 + narrow * 0.62;
      scratchCamPos.sub(targetLookPos).multiplyScalar(pull).add(targetLookPos);
    }
    scratchCamPos.x += parallaxOffsetX;
    scratchCamPos.y += parallaxOffsetY;

    scratchLookPos.set(
      targetLookPos.x + parallaxOffsetX * 0.4,
      targetLookPos.y + parallaxOffsetY * 0.4,
      targetLookPos.z
    );

    // On a tall screen the copy stacks in the lower half, so aim below the
    // subject to lift it into the upper third instead of letting the text sit
    // on top of it.
    if (narrow > 0) {
      const forward = scratchCamDir.copy(scratchLookPos).sub(scratchCamPos);
      const distance = forward.length();
      forward.normalize();
      const right = scratchRight.crossVectors(forward, WORLD_UP).normalize();
      const up = scratchUp.crossVectors(right, forward).normalize();
      const drop = distance * Math.tan(narrow * 0.18 * fov * THREE.MathUtils.DEG2RAD);
      scratchLookPos.addScaledVector(up, -drop);
    }

    // Position tracks the path exactly; only the aim is eased, which keeps a
    // little cinematic weight in the turns without adding input latency.
    camera.position.copy(scratchCamPos);

    const aimEase = PREFERS_REDUCED_MOTION ? 1 : 1 - Math.pow(0.002, dt);
    cameraTargetRef.current.lerp(scratchLookPos, aimEase);
    camera.lookAt(cameraTargetRef.current);

    // Swing the key light to stay three-quarters behind the camera's shoulder.
    //
    // The only strong light used to be a directional one anchored at the Sun.
    // Since the Sun sits at the far -Z end and the camera always travels away
    // from it, every planet was lit from directly behind and presented its
    // night side. (The "fill" point light could not rescue it: at intensity 2.6
    // with decay 1.5 it delivered about 0.05 at the ~30 units it sat from the
    // subject -- invisible.) A directional light has no falloff, so this one
    // reads identically on Mercury at 25 units and Saturn at 170.
    if (keyLightRef.current) {
      const camDir = scratchCamDir
        .copy(cameraTargetRef.current)
        .sub(camera.position)
        .normalize();
      const right = scratchRight.crossVectors(camDir, WORLD_UP).normalize();
      const up = scratchUp.crossVectors(right, camDir).normalize();

      // Travel direction of the light: forward, and down-right, so the source
      // is above and to the camera's left.
      const dir = scratchKeyDir
        .copy(camDir)
        .addScaledVector(right, 0.62)
        .addScaledVector(up, -0.5)
        .normalize();

      // The light's target stays at the origin, so position only sets
      // direction; magnitude is irrelevant.
      keyLightRef.current.position.copy(dir).multiplyScalar(-900);
    }
  });

  return (
    <>
      {/* === LIGHTING === */}
      <ambientLight intensity={0.13} color="#8a9ab0" />
      <hemisphereLight args={['#ff6b1a', '#0a0e14', 0.26]} />

      {/* Key: follows the camera, so whatever is being looked at is modelled */}
      <directionalLight ref={keyLightRef} intensity={2.1} color="#fff1de" />

      {/* Warm rim motivated by the Sun's actual position */}
      <directionalLight position={SUN_POS} intensity={1.0} color="#ff8a3a" />

      {/* Cold counter-rim, to keep silhouettes off pure black */}
      <directionalLight position={[220, -60, 700]} intensity={0.3} color="#7d8ba1" />

      {/* === ENVIRONMENT === */}
      <Starfield count={PROFILE.stars} />
      <CosmicDust count={PROFILE.dust} />

      {/* === CELESTIAL BODIES === */}
      <Sun position={SUN_POS} />
      <Mercury position={MERCURY_POS} />
      <Venus position={VENUS_POS} />
      <Earth position={EARTH_POS} />
      <Mars position={MARS_POS} />
      <AsteroidBelt centreZ={BELT_Z} />
      <Jupiter position={JUPITER_POS} />
      <SaturnRings position={SATURN_POS} />
      <Uranus position={URANUS_POS} />
      <Neptune position={NEPTUNE_POS} />
    </>
  );
}
