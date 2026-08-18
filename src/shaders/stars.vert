uniform float uTime;
uniform float uPixelRatio;

attribute float aSize;
attribute float aSeed;
attribute vec3 aColor;

varying vec3 vColor;
varying float vIntensity;

void main() {
  vColor = aColor;

  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  // The starfield is locked to the camera position (see Starfield.tsx), so
  // every star sits at the same depth and distance attenuation would only
  // flatten them all to one size. Apparent magnitude is baked into aSize
  // instead, which is what actually makes a star field read as a star field:
  // a few bright ones carrying the composition, most of them near-invisible.
  float twinkle = sin(uTime * 0.7 + aSeed * 6.2831853) * 0.5 + 0.5;

  // Faint stars scintillate more than bright ones.
  float scintillation = mix(0.35, 0.08, smoothstep(1.0, 3.5, aSize));
  float mag = 1.0 + (twinkle - 0.5) * 2.0 * scintillation;

  gl_PointSize = aSize * uPixelRatio * mag;
  vIntensity = mag;
}
