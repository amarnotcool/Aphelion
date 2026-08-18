# Aphelion

A scroll-driven flight from the Sun to the edge of the solar system, rendered
with React Three Fiber. Scrolling advances a camera along a Catmull-Rom spline
that passes each body in turn; an HTML overlay tracks the same progress value
and animates in the matching telemetry panel.

The name is the point furthest from the Sun in an orbit, which is where the
journey ends up.

## Running it

```bash
npm install
npm run dev      # Vite dev server with HMR
npm run build    # tsc -b && vite build
npm run preview  # serve the production build
npm run lint     # oxlint
```

## How it fits together

- `src/hooks/useScroll.ts` drives [Lenis](https://github.com/darkroomengineering/lenis)
  and writes normalised scroll progress into a plain module object,
  `src/stores/scrollProgress.ts`. Scroll updates deliberately do **not** go
  through React state — both the 3D scene and the overlay read the mutable
  value from their own animation loops.
- `src/components/Scene.tsx` owns the body layout, the camera rig and the key
  light.
- `src/components/Overlay.tsx` is the HUD. Stage transitions use React state
  (they happen ~11 times across the page); the per-frame telemetry readouts are
  written directly to DOM nodes via refs, because re-rendering the overlay at
  60fps is far more expensive than the numbers are worth.
- `src/hooks/useSpaceAudio.ts` synthesises the entire soundtrack at runtime.
- `src/lib/quality.ts` resolves a device tier once at load and everything
  reads its particle budget from there.
- Planet textures are generated procedurally on a 2D canvas inside `useMemo`,
  so there are no image assets to download.
- Shaders live in `src/shaders/` and are imported as strings by
  `vite-plugin-glsl`.

## Layout and camera

Bodies are strung along +Z in visit order and alternate left/right of the
flight axis. Z increases monotonically, so the whole piece is one continuous
outward run: deep space → Sun → the planets → beyond Neptune.

Two constraints govern the waypoints in `Scene.tsx`, and both are easy to break
by nudging a number:

- **Framing.** Each stop sits at roughly 4-6x the body's radius, which fills the
  frame without overflowing the 40° FOV.
- **Clearance.** The legs *between* stops must not pass through anything. The
  camera's lateral offset at a given Z is what keeps it clear of the body it is
  flying past, so moving a planet sideways can put it in the flight path.

The 11 camera waypoints map to `t = 0.0, 0.1 … 1.0`, which is what lines them
up with the stage centres in `Overlay.tsx`. Adding or removing a waypoint
silently desynchronises the text from the visuals.

## Responsiveness

The 3D framing adapts, not just the CSS. Those waypoints frame each body to
fill about 62% of a 16:9 frame's *height* — roughly 25° across. A portrait
phone's entire horizontal field is only about 19°, so at the desktop framing
every planet would be cropped left and right. `Scene.tsx` derives a single
`narrow` factor from the viewport aspect (0 on 16:9, 1 on an upright phone) and
uses it to widen the FOV, dolly the camera back, and aim below the subject so
it rides in the upper third with the copy stacked beneath it.

On the CSS side the HUD reflows at 1024px, 768px, 420px, and for short
landscape viewports. Two things worth knowing before editing it:

- `.stage` is a flex column with `align-items: flex-start`, so its children
  shrink-wrap. A percentage `flex-basis` inside it resolves against a
  shrink-to-fit box, not the stage width — which is why the specs use an
  explicit-width grid on mobile.
- `SplitText` groups characters into words. Splitting straight into per-character
  inline-blocks lets the browser break a line between any two letters.

`.scroll-track` uses `svh` rather than `dvh` on purpose: `dvh` changes as the
mobile toolbar hides, which would silently change the journey's total length
mid-flight.

## Scroll feel

Wheel-to-pixel used to run through three chained exponential filters — Lenis on
a 2s duration tween, a lerp into `scrollState`, then a third lerp of the camera
position toward the result. That is what made it feel like it was wading.

Now: Lenis smooths with `lerp` (a continuous follow, so a stream of wheel
events does not restart a tween the way a duration-based ease does),
`scrollState` adds one ~0.14s follow, and the camera position tracks the path
exactly. Only the *aim* is still eased, which keeps some weight in the turns
without adding input latency. `syncTouch` puts finger drags through the same
smoothing.

## Audio

Fully synthesised, no files. Three layers:

- a sustained drone (root, a detuned partner for slow beating, and a fifth)
- band-passed noise standing in for solar wind
- a one-shot cue on each stage arrival: a rising noise sweep, a struck bell
  pitched from an A-minor pentatonic that climbs across the eleven stages, and
  a sub drop underneath

Travel speed opens the drone's filter and pushes the wind up, pushed at ~12Hz
and ramped with `setTargetAtTime` (stepping a filter cutoff every frame gives
you zipper noise). Everything is inert until the listener presses the HUD
toggle, which is also what satisfies the autoplay policy.

## Rendering notes

- **Lighting is camera-relative.** The key light swings to stay over the
  camera's shoulder each frame. A light anchored at the Sun cannot work here:
  the Sun is at the far -Z end and the camera always travels away from it, so
  every planet would present its night side. Directional (not point) light,
  because it has no falloff and so reads the same on Mercury at 25 units as on
  Saturn at 170.
- **Nothing uses a hard-edged shell for glow.** Atmospheres (`PlanetGlow.tsx`)
  and the Sun's corona are camera-facing sprites with a radial falloff. A
  slightly-larger sphere of constant opacity has a crisp silhouette, which
  reads as a drawn ring rather than haze.
- **The starfield is pinned to the camera position** (not its rotation). Stars
  are effectively at infinity; if they sit at a fixed world position the entire
  sky slides around as the camera travels its ~1700 units. Apparent magnitude
  is baked into a per-star size attribute, since with a camera-locked field
  every star is at the same depth and distance attenuation would flatten them
  all to one size.
- **Dust wraps around the camera in the vertex shader**, which turns a fixed
  particle buffer into an endless field of constant density at no CPU cost.
- **Instanced bodies write their matrices once.** `AsteroidBelt` and `Saturn`
  set `frustumCulled={false}` and animate by rotating their parent group.
  Composing tens of thousands of instance matrices per frame in JS was the
  single largest cost in the scene. `frustumCulled` matters independently:
  three derives an `InstancedMesh` bounding sphere from the instance matrices
  the first time it is tested, which happens before `useFrame` has written
  them.
- **Bloom threshold sits at 1.0.** The Sun's shader and the flare sprites write
  values above 1.0 deliberately; a lower threshold blooms ordinary lit surfaces
  too and turns the whole frame milky.

## Notes

- The scroll track is `.scroll-track`; its height is what maps scroll distance
  to journey progress.
- Stage blocks are all mounted at once and hidden with `autoAlpha`. They must
  stay hidden at the wrapper level — hiding only their children leaves the
  spec grid's `border-top` drawn across the viewport for all eleven stages.
- `prefers-reduced-motion` disables scroll smoothing and the camera easing.
