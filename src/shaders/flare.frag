varying float vLife;

void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float d2 = dot(uv, uv);

  float blob = exp(-d2 * 14.0);

  // Fade in off the surface, then burn out toward the top of the arc, so
  // particles are never seen appearing or being recycled.
  float envelope = smoothstep(0.0, 0.12, vLife) * (1.0 - smoothstep(0.55, 1.0, vLife));

  float a = blob * envelope;
  if (a < 0.004) discard;

  // Hot white at the base cooling to deep orange as it rises. Values run above
  // 1.0 on purpose to feed the bloom pass.
  vec3 hot = vec3(1.9, 1.35, 0.75);
  vec3 cool = vec3(1.25, 0.38, 0.08);
  vec3 color = mix(hot, cool, smoothstep(0.0, 0.7, vLife));

  gl_FragColor = vec4(color * blob * envelope, a);
}
