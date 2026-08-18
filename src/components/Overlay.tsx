import { Fragment, useEffect, useRef, useCallback, useState } from 'react';
import gsap from 'gsap';
import { scrollState } from '../stores/scrollProgress';
import { useSpaceAudio } from '../hooks/useSpaceAudio';

interface StageData {
  id: number;
  code: string;
  centre: number;
  half: number;
  align: 'bottom-left' | 'top-left' | 'bottom-right' | 'top-right';
  num: string;
  title: string;
  fact: string;
  specs: {
    diameter: string;
    distance: string;
    orbit: string;
    temp: string;
  };
}

const STAGES: StageData[] = [
  {
    id: 0,
    code: 'VOID',
    centre: 0.00,
    half: 0.045,
    align: 'bottom-left',
    num: '00 // ORIGIN',
    title: 'THE VOID',
    fact: '4.6 BILLION YEARS OF SILENT EXPANSION.',
    specs: { diameter: 'INFINITE', distance: '0.00 AU', orbit: 'ETERNAL', temp: '2.7 K' },
  },
  {
    id: 1,
    code: 'SUN',
    centre: 0.10,
    half: 0.045,
    align: 'top-left',
    num: '01 // HELIOS',
    title: 'THE SUN',
    fact: '15 MILLION DEGREES CELSIUS AT THE HYDROGEN CORE.',
    specs: { diameter: '1,392,700 KM', distance: '0.00 AU', orbit: '230M YRS', temp: '5,778 K' },
  },
  {
    id: 2,
    code: 'MER',
    centre: 0.20,
    half: 0.045,
    align: 'bottom-right',
    num: '02 // HERMES',
    title: 'MERCURY',
    fact: 'TIDALLY LOCKED IN A 3:2 SPIN-ORBIT RESONANCE.',
    specs: { diameter: '4,879 KM', distance: '0.39 AU', orbit: '88 DAYS', temp: '440 K' },
  },
  {
    id: 3,
    code: 'VEN',
    centre: 0.30,
    half: 0.045,
    align: 'top-right',
    num: '03 // APHRODITE',
    title: 'VENUS',
    fact: 'SUPER-ROTATING SULFURIC CLOUDS AT 360 KM/H.',
    specs: { diameter: '12,104 KM', distance: '0.72 AU', orbit: '225 DAYS', temp: '737 K' },
  },
  {
    id: 4,
    code: 'EAR',
    centre: 0.40,
    half: 0.045,
    align: 'bottom-left',
    num: '04 // TERRA',
    title: 'EARTH',
    fact: 'THE ONLY KNOWN SYSTEM HARBOURING CONSCIOUSNESS.',
    specs: { diameter: '12,742 KM', distance: '1.00 AU', orbit: '365.25 D', temp: '288 K' },
  },
  {
    id: 5,
    code: 'MAR',
    centre: 0.50,
    half: 0.045,
    align: 'bottom-right',
    num: '05 // ARES',
    title: 'MARS',
    fact: 'HOME TO OLYMPUS MONS, THRICE THE HEIGHT OF EVEREST.',
    specs: { diameter: '6,779 KM', distance: '1.52 AU', orbit: '687 DAYS', temp: '210 K' },
  },
  {
    id: 6,
    code: 'JUP',
    centre: 0.60,
    half: 0.045,
    align: 'top-left',
    num: '06 // ZEUS',
    title: 'JUPITER',
    fact: 'GREAT RED SPOT STORM RAGING FOR OVER THREE CENTURIES.',
    specs: { diameter: '139,820 KM', distance: '5.20 AU', orbit: '11.86 YRS', temp: '165 K' },
  },
  {
    id: 7,
    code: 'SAT',
    centre: 0.70,
    half: 0.045,
    align: 'bottom-left',
    num: '07 // CRONUS',
    title: 'SATURN',
    fact: 'RINGS EXTEND 282,000 KM YET SPAN BARELY 10 METRES THICK.',
    specs: { diameter: '116,460 KM', distance: '9.58 AU', orbit: '29.45 YRS', temp: '134 K' },
  },
  {
    id: 8,
    code: 'URA',
    centre: 0.80,
    half: 0.045,
    align: 'bottom-right',
    num: '08 // OURANOS',
    title: 'URANUS',
    fact: 'AXIAL TILT OF 97.8 DEGREES ROLLING SIDEWAYS IN ORBIT.',
    specs: { diameter: '50,724 KM', distance: '19.22 AU', orbit: '84.01 YRS', temp: '76 K' },
  },
  {
    id: 9,
    code: 'NEP',
    centre: 0.90,
    half: 0.045,
    align: 'top-right',
    num: '09 // POSEIDON',
    title: 'NEPTUNE',
    fact: 'SUPERSONIC METHANE WINDS SURPASSING 2,100 KM/H.',
    specs: { diameter: '49,244 KM', distance: '30.05 AU', orbit: '164.8 YRS', temp: '72 K' },
  },
  {
    id: 10,
    code: 'SYS',
    centre: 0.97,
    half: 0.035,
    align: 'top-left',
    num: '10 // HORIZON',
    title: 'THE SYSTEM',
    fact: 'ONE GRAVITATIONAL ARCHITECTURE IN THE MILKY WAY.',
    specs: { diameter: '287 BILLION KM', distance: '100+ AU', orbit: 'HELIOSPHERE', temp: '3 K' },
  },
];

function SplitText({ text, className }: { text: string; className?: string }) {
  // Grouped into words, with a real space between the groups. Splitting
  // straight into per-character inline-blocks let the browser break a line
  // between any two letters, which on a narrow screen produced renderings like
  // "CONSCIOUS / NESS".
  const words = text.split(' ');

  return (
    <div className={`split-text-container ${className || ''}`}>
      {words.map((word, wordIndex) => (
        <Fragment key={wordIndex}>
          {wordIndex > 0 ? ' ' : null}
          <span className="split-word">
            {Array.from(word).map((char, charIndex) => (
              <span key={charIndex} className="split-char">
                {char}
              </span>
            ))}
          </span>
        </Fragment>
      ))}
    </div>
  );
}

export function Overlay({ started }: { started: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const activeStageRef = useRef<number | null>(null);
  const hasInitRef = useRef(false);
  const rafIdRef = useRef<number>(0);

  // activeStageId is React state because it changes ~11 times over the whole
  // scroll. The telemetry readouts below change every animation frame, so they
  // are written straight to the DOM — routing them through state re-rendered
  // this entire overlay (11 stages, ~450 nodes) at 60fps, and the asymptotic
  // velocity smoothing meant the value never settled, so the re-render storm
  // never stopped even while idle.
  const [activeStageId, setActiveStageId] = useState<number>(0);

  const velocityElRef = useRef<HTMLSpanElement>(null);
  const distanceElRef = useRef<HTMLSpanElement>(null);
  const progressElRef = useRef<HTMLSpanElement>(null);

  const velocityRef = useRef<number>(28.4);
  const prevProgressRef = useRef<number>(0);

  const { isPlaying, toggleAudio, playStageTransition, setTravelIntensity } = useSpaceAudio();

  // Audio callbacks live in refs so the frame loop below never has to list
  // them as effect dependencies and tear itself down.
  const playStageTransitionRef = useRef(playStageTransition);
  playStageTransitionRef.current = playStageTransition;
  const setTravelIntensityRef = useRef(setTravelIntensity);
  setTravelIntensityRef.current = setTravelIntensity;

  const lastIntensityPushRef = useRef(0);

  const animateIn = useCallback((stageId: number) => {
    if (!containerRef.current) return;
    const el = containerRef.current.querySelector(`#stage-${stageId}`);
    if (el) {
      gsap.to(el, { autoAlpha: 1, duration: 0.35, ease: 'power2.out' });
      gsap.fromTo(
        el.querySelectorAll('.split-char'),
        { y: '120%', opacity: 0 },
        { y: '0%', opacity: 1, duration: 0.9, stagger: 0.018, ease: 'power3.out' }
      );
      gsap.fromTo(
        el.querySelectorAll('.spec-item, .stage-num'),
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.6, stagger: 0.06, delay: 0.3, ease: 'power2.out' }
      );
    }
  }, []);

  const animateOut = useCallback((stageId: number) => {
    if (!containerRef.current) return;
    const el = containerRef.current.querySelector(`#stage-${stageId}`);
    if (el) {
      gsap.to(el, { autoAlpha: 0, duration: 0.45, delay: 0.1, ease: 'power2.in' });
      gsap.to(el.querySelectorAll('.split-char'), {
        y: '-120%',
        opacity: 0,
        duration: 0.5,
        stagger: 0.008,
        ease: 'power2.in',
      });
      gsap.to(el.querySelectorAll('.spec-item, .stage-num'), {
        opacity: 0,
        y: -6,
        duration: 0.3,
        ease: 'power2.in',
      });
    }
  }, []);

  useEffect(() => {
    if (!started) return;

    if (!hasInitRef.current) {
      hasInitRef.current = true;
      setTimeout(() => {
        animateIn(0);
        activeStageRef.current = 0;
      }, 500);
    }

    let lastTime = performance.now();

    function tick(now: number) {
      const p = scrollState.current;
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      // Calculate dynamic velocity
      const dp = Math.abs(p - prevProgressRef.current);
      prevProgressRef.current = p;
      // Clamped: dp/dt is unbounded, so any jump in scroll position (an
      // anchor jump, a trackpad flick, a restored scroll position on reload)
      // printed a five-digit nonsense readout.
      const rawVel = 24 + (dp / Math.max(0.001, dt)) * 480;
      const currentVel = Math.min(320, rawVel);
      velocityRef.current = velocityRef.current * 0.9 + currentVel * 0.1;

      if (velocityElRef.current) {
        velocityElRef.current.textContent = `${velocityRef.current.toFixed(1)} KM/S`;
      }
      // Distance estimation (0 to 30.05 AU)
      if (distanceElRef.current) {
        distanceElRef.current.textContent = `${(p * 30.05).toFixed(2)} AU`;
      }
      if (progressElRef.current) {
        progressElRef.current.textContent = `${Math.round(p * 100)}% COMPLETE`;
      }

      // Throttled to ~12Hz. The audio params are ramped with setTargetAtTime,
      // so they interpolate between pushes; driving them every frame would be
      // pure overhead.
      if (now - lastIntensityPushRef.current > 80) {
        lastIntensityPushRef.current = now;
        setTravelIntensityRef.current((velocityRef.current - 24) / 260);
      }

      let currentStage: number | null = null;
      for (const stage of STAGES) {
        if (p >= stage.centre - stage.half && p <= stage.centre + stage.half) {
          currentStage = stage.id;
          break;
        }
      }

      if (currentStage !== activeStageRef.current) {
        if (activeStageRef.current !== null) {
          animateOut(activeStageRef.current);
        }
        if (currentStage !== null) {
          animateIn(currentStage);
          setActiveStageId(currentStage);
          // No-op unless the listener has switched audio on.
          playStageTransitionRef.current(currentStage);
        }
        activeStageRef.current = currentStage;
      }

      rafIdRef.current = requestAnimationFrame(tick);
    }

    rafIdRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafIdRef.current);
  }, [started, animateIn, animateOut]);

  return (
    <div ref={containerRef} className="hud">
      {/* === TOP HUD BAR === */}
      <header className="hud-header">
        <div className="hud-brand">
          <div className="hud-brand-mark">
            <span className="hud-dot" />
            <span className="hud-name">APHELION</span>
          </div>
          <span className="hud-sub">// MISSION CHRONO 04.60</span>
        </div>

        {/* Live telemetry */}
        <div className="hud-telemetry">
          <div className="hud-readout">
            <span className="hud-label">VELOCITY: </span>
            <span ref={velocityElRef} className="hud-value">28.4 KM/S</span>
          </div>
          <div className="hud-readout">
            <span className="hud-label">SOLAR RADIUS: </span>
            <span ref={distanceElRef} className="hud-value">0.00 AU</span>
          </div>
        </div>

        <div className="hud-actions">
          <button
            type="button"
            onClick={toggleAudio}
            aria-pressed={isPlaying}
            aria-label={isPlaying ? 'Mute soundtrack' : 'Play soundtrack'}
            className={`audio-toggle${isPlaying ? ' is-on' : ''}`}
          >
            <span className="audio-bars" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>{isPlaying ? 'AUDIO ON' : 'AUDIO OFF'}</span>
          </button>
        </div>
      </header>

      {/* === LEFT VERTICAL PLANETARY TIMELINE === */}
      <aside className="timeline" aria-hidden="true">
        {STAGES.slice(1, 10).map((stage) => (
          <div
            key={stage.id}
            className={`timeline-item${activeStageId === stage.id ? ' is-active' : ''}`}
          >
            <span>{stage.code}</span>
          </div>
        ))}
      </aside>

      {/* === MAIN NARRATIVE STAGES === */}
      <main className="stage-layer">
        {STAGES.map((stage) => {
          const vertical = stage.align.includes('bottom') ? 'bottom' : 'top';
          const horizontal = stage.align.includes('right') ? 'right' : 'left';

          return (
            <div
              key={stage.id}
              id={`stage-${stage.id}`}
              className={`stage stage--${vertical} stage--${horizontal}`}
            >
              <div className="stage-num">{stage.num}</div>

              <SplitText text={stage.title} className="display-text" />
              <SplitText text={stage.fact} className="fact-text" />

              <div className="spec-grid">
                <div className="spec-item">
                  <div className="spec-key">DIAMETER</div>
                  <div className="spec-val">{stage.specs.diameter}</div>
                </div>
                <div className="spec-item">
                  <div className="spec-key">DISTANCE</div>
                  <div className="spec-val">{stage.specs.distance}</div>
                </div>
                <div className="spec-item">
                  <div className="spec-key">ORBIT PERIOD</div>
                  <div className="spec-val">{stage.specs.orbit}</div>
                </div>
                <div className="spec-item">
                  <div className="spec-key">SURFACE TEMP</div>
                  <div className="spec-val">{stage.specs.temp}</div>
                </div>
              </div>
            </div>
          );
        })}
      </main>

      {/* === BOTTOM TELEMETRY FOOTER === */}
      <footer className="hud-footer">
        <div className="hud-coords">
          <span className="hud-label">COORDINATES: </span>
          <span className="hud-value">RA 18h 36m // DEC +38&deg; 47'</span>
        </div>

        <div className="scroll-cue">
          <span>SCROLL TO PROCEED</span>
          <span aria-hidden="true">&darr;</span>
        </div>

        <div>
          <span className="hud-label">TRAJECTORY: </span>
          <span ref={progressElRef} className="hud-value--accent">0% COMPLETE</span>
        </div>
      </footer>
    </div>
  );
}
