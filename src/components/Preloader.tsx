import { useEffect, useState, useRef } from 'react';
import { useProgress } from '@react-three/drei';
import gsap from 'gsap';

export function Preloader({ onComplete }: { onComplete: () => void }) {
  const { progress, total, active } = useProgress();
  const [displayProgress, setDisplayProgress] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const currentProgress = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
  // Kept in a ref so the fade-out effect never re-fires from a changing
  // inline callback identity.
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    // If there are no assets to load, artificially drive it to 100
    const idle = total === 0 && !active;
    const target = idle ? 100 : Math.max(progress, 10);
    const obj = { val: currentProgress.current };

    const tween = gsap.to(obj, {
      val: target,
      duration: idle ? 1.5 : 0.5,
      onUpdate: () => {
        currentProgress.current = obj.val;
        setDisplayProgress(Math.round(obj.val));
      },
    });

    // Without this, each progress event stacks another tween writing to the
    // same counter and they fight over the displayed value.
    return () => {
      tween.kill();
    };
  }, [progress, total, active]);

  useEffect(() => {
    if (displayProgress < 100) return;

    const tween = gsap.to(containerRef.current, {
      opacity: 0,
      duration: 1.2,
      ease: 'power2.inOut',
      delay: 0.2,
      onComplete: () => {
        // Unmount the overlay: at opacity 0 it still covered the viewport at
        // z-index 100 and ate every pointer event beneath it.
        setDismissed(true);
        onCompleteRef.current();
      },
    });

    return () => {
      tween.kill();
    };
  }, [displayProgress]);

  if (dismissed) return null;

  return (
    <div
      ref={containerRef}
      style={{
        position: 'fixed',
        top: 0, left: 0, width: '100vw', height: '100vh',
        backgroundColor: '#050505',
        zIndex: 100,
        display: 'flex',
        alignItems: 'flex-end',
        padding: '4rem',
        color: '#e8e2d4',
        fontFamily: "'Space Mono', monospace",
        fontSize: '1.5rem',
        letterSpacing: '0.1em'
      }}
    >
      <div>{displayProgress.toString().padStart(3, '0')}</div>
    </div>
  );
}
