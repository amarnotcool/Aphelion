import { useCallback, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Preloader } from './components/Preloader';
import { Overlay } from './components/Overlay';
import { Scene } from './components/Scene';
import { PostProcessing } from './components/PostProcessing';
import { useScroll } from './hooks/useScroll';
import { PROFILE } from './lib/quality';

function App() {
  const [started, setStarted] = useState(false);
  useScroll(); // Initialises Lenis — writes to scrollState, no re-renders

  // Stable identity: an inline arrow here re-ran the Preloader's fade-out
  // effect on every App render.
  const handleLoaded = useCallback(() => setStarted(true), []);

  return (
    <>
      <Preloader onComplete={handleLoaded} />

      <Overlay started={started} />

      <div className="canvas-layer">
        <Canvas
          // Ceiling comes from the device tier. The postprocessing chain is
          // fill-rate bound, so on a phone (or a 4K desktop) a full device
          // pixel ratio means shading far more pixels for no visible gain.
          dpr={[1, PROFILE.maxDpr]}
          // antialias is off because EffectComposer resolves its own MSAA;
          // leaving it on allocated a second multisampled buffer that the
          // composer never reads.
          gl={{ antialias: false, powerPreference: 'high-performance' }}
          // near was 0.1 against a far of 3000. That 30000:1 ratio left almost
          // no depth precision, which is what made coplanar surfaces (Saturn's
          // ring plane especially) shimmer and z-fight. `fov` here is only the
          // seed; Scene re-derives it from the viewport aspect each frame.
          camera={{ fov: 40, near: 1, far: 3500, position: [60, 80, -1150] }}
        >
          <color attach="background" args={['#050505']} />
          <Scene />
          <PostProcessing />
        </Canvas>
      </div>

      {/* Scroll track: its height is the journey's length. */}
      <div className="scroll-track" />
    </>
  );
}

export default App;
