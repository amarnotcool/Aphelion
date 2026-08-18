uniform float uTime;
uniform float uPixelRatio;
uniform vec3 uCamPos;
uniform vec3 uBox; // half extents of the volume that follows the camera

attribute float aSize;
attribute float aSeed;

varying float vFade;
varying float vSeed;

void main() {
  vSeed = aSeed;

  vec3 p = position;

  // Slow independent drift, so the field is not a rigid lattice sliding past.
  float ph = aSeed * 6.2831853;
  p.x += sin(uTime * 0.09 + ph) * 4.0;
  p.y += cos(uTime * 0.07 + ph * 1.7) * 3.0;
  p.z += sin(uTime * 0.05 + ph * 2.3) * 4.0;

  // Wrap the particle into a box centred on the camera. This turns a fixed
  // 2200-particle buffer into an endless field of constant density, entirely
  // on the GPU, so the camera never outruns the dust and there is no CPU cost.
  vec3 rel = p - uCamPos;
  rel = mod(rel + uBox, uBox * 2.0) - uBox;
  vec3 world = uCamPos + rel;

  vec4 mvPosition = modelViewMatrix * vec4(world, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float dist = -mvPosition.z;
  gl_PointSize = aSize * uPixelRatio * (55.0 / max(dist, 1.0));

  // Fade in from the near plane and out at the box edge, so particles are
  // never seen popping in or out as they wrap.
  float nearFade = smoothstep(2.0, 40.0, dist);
  float farFade = 1.0 - smoothstep(uBox.z * 0.5, uBox.z * 0.95, dist);
  vFade = nearFade * farFade;
}
