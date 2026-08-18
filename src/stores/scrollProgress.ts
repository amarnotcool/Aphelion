// Shared mutable scroll state — avoids React re-renders on every scroll tick.
// Scene reads this in useFrame. Overlay reads it in its own RAF loop.
export const scrollState = {
  target: 0,   // Raw scroll position from Lenis (0–1)
  current: 0,  // Smoothly lerped value used by the camera
};
