# Aphelion

Aphelion is a scroll-driven, cinematic journey from the Sun to the edge of the solar system. As you scroll the page a camera travels along a smooth Catmull–Rom spline, passing the Sun, planets and deep space while a coordinated HTML HUD displays stage telemetry and narrative copy.

The project is built with React Three Fiber and TypeScript and focuses on visual fidelity and playful performance engineering rather than asset-heavy pipelines: planet surfaces are generated procedurally on a 2D canvas, the soundtrack is synthesised at runtime, and GLSL shaders provide atmosphere, dust and starfield effects.

What you'll see

- A continuous outward flight that visits eleven staged waypoints (Sun → planets → beyond Neptune).
- A synchronized HTML overlay that animates telemetry and stage copy in step with the camera progress.
- Procedural planet textures and a fully generated audio score (no image or audio files to download).

Key features

- Scroll-driven camera on a spline with per-stage framing and smooth aim easing.
- A lightweight HUD that updates textual telemetry efficiently without re-rendering at 60fps.
- Device-aware quality tiers and responsive framing (FOV/dolly adjustments for narrow viewports).
- Shaders for glow, dust and starfield, plus instanced geometry where appropriate for performance.

Technical highlights

- Camera-relative lighting and camera-locked starfield to keep visuals consistent across the long travel.
- Particle and dust effects handled in the vertex shader to maintain constant density with minimal CPU cost.
- Instanced meshes are initialised once and animated via parent transforms to avoid per-frame matrix composition in JS.
- Audio is synthesized in-browser and driven by journey progress for dynamic, policy-friendly playback.

Notes for contributors

- The scroll progress is kept outside React state on purpose: both the 3D scene and the overlay read a shared, mutable progress value in their animation loops.
- Waypoint timing is tightly coupled to the overlay stage indices — adding or removing stops will desynchronise the HUD unless adjusted together.

