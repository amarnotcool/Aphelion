varying vec3 vColor;
varying float vIntensity;

void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float d2 = dot(uv, uv);

  // A hard `if (dist > 0.5) discard` gave every star an aliased circular edge,
  // which is what made them look like placed vector dots. A gaussian core with
  // a wider, weaker halo is closer to a real point spread function and leaves
  // no edge to alias.
  float core = exp(-d2 * 30.0);
  float halo = exp(-d2 * 7.0) * 0.3;
  float glow = core + halo;

  if (glow < 0.004) discard;

  // Additive blending: brightness lives in the colour, not the alpha.
  gl_FragColor = vec4(vColor * glow * vIntensity, glow);
}
