uniform vec3 uColorWarm;
uniform vec3 uColorCold;
uniform float uOpacity;

varying float vFade;
varying float vSeed;

void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float d2 = dot(uv, uv);

  // Soft, edgeless mote. No alpha texture needed, and no hard circle.
  float blob = exp(-d2 * 12.0);
  float a = blob * vFade * uOpacity;

  if (a < 0.003) discard;

  vec3 tint = mix(uColorCold, uColorWarm, vSeed);
  gl_FragColor = vec4(tint * blob, a);
}
