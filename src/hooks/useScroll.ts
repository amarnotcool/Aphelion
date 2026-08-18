import { useEffect } from 'react';
import Lenis from '@studio-freight/lenis';
import { scrollState } from '../stores/scrollProgress';
import { PREFERS_REDUCED_MOTION } from '../lib/quality';

export function useScroll() {
  useEffect(() => {
    const lenis = new Lenis({
      // `lerp` rather than `duration`/`easing`. A duration-based tween restarts
      // its 2s ease on every wheel event, so a run of events (one trackpad
      // swipe is dozens) kept resetting the curve and the page felt like it
      // was wading. A lerp is a continuous exponential follow: it reacts to
      // the first event immediately and stays smooth under a stream of them.
      lerp: PREFERS_REDUCED_MOTION ? 1 : 0.085,
      smoothWheel: !PREFERS_REDUCED_MOTION,
      wheelMultiplier: 1,

      // Touch: `syncTouch` runs the same smoothing for finger drags, so the
      // camera does not snap on phones the way raw touch scroll made it.
      syncTouch: !PREFERS_REDUCED_MOTION,
      syncTouchLerp: 0.075,
      touchInertiaMultiplier: 24,
      touchMultiplier: 1.6,

      gestureOrientation: 'vertical',
      autoResize: true,
    });

    // lenis.progress is already normalised 0-1 against the real limit, and it
    // stays correct across resizes and mobile toolbar show/hide. The previous
    // code recomputed `scrollHeight - innerHeight` on every scroll event.
    const onScroll = () => {
      const p = lenis.progress;
      scrollState.target = Number.isFinite(p) ? Math.max(0, Math.min(1, p)) : 0;
    };
    lenis.on('scroll', onScroll);

    // Track the live frame id so the cleanup cancels the *pending* frame,
    // not just the very first one.
    let frameId = 0;
    function raf(time: number) {
      lenis.raf(time);
      frameId = requestAnimationFrame(raf);
    }
    frameId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(frameId);
      lenis.off('scroll', onScroll);
      lenis.destroy();
    };
  }, []);
}
