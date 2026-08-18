/**
 * Device capability tier, resolved once at module load.
 *
 * The scene's particle budget was tuned on a desktop GPU. Handing a phone the
 * same 9000 stars / 11000 ring particles / 2600 asteroids is what turns a
 * 60fps piece into a slideshow, so the counts scale with what the device
 * plausibly has. Resolved once rather than reactively because changing a count
 * rebuilds every geometry buffer.
 */
export type QualityTier = 'low' | 'medium' | 'high';

type NavigatorWithHints = Navigator & { deviceMemory?: number };

function detectTier(): QualityTier {
  if (typeof window === 'undefined') return 'high';

  const shortEdge = Math.min(window.innerWidth, window.innerHeight);
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  const cores = navigator.hardwareConcurrency ?? 4;
  const memory = (navigator as NavigatorWithHints).deviceMemory ?? 4;

  if (coarsePointer && shortEdge <= 500) return 'low';
  if (coarsePointer || shortEdge <= 820 || cores <= 4 || memory <= 4) return 'medium';
  return 'high';
}

export const QUALITY: QualityTier = detectTier();

const PROFILES = {
  low: {
    stars: 3200,
    dust: 700,
    asteroids: 900,
    ringParticles: 3200,
    maxDpr: 1.3,
    multisampling: 0,
    grain: false,
  },
  medium: {
    stars: 5500,
    dust: 1300,
    asteroids: 1600,
    ringParticles: 6000,
    maxDpr: 1.5,
    multisampling: 0,
    grain: true,
  },
  high: {
    stars: 9000,
    dust: 2200,
    asteroids: 2600,
    ringParticles: 11000,
    maxDpr: 1.75,
    multisampling: 2,
    grain: true,
  },
} as const;

export const PROFILE = PROFILES[QUALITY];

/**
 * Honouring this is not optional for a page that hijacks the scroll wheel and
 * flies a camera around: for some people that combination is nauseating.
 */
export const PREFERS_REDUCED_MOTION =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
