uniform float uTime;
uniform float uPixelRatio;
uniform float uRadius; // photosphere radius, where plasma is born
uniform float uReach;  // how far out it travels before recycling

attribute float aSize;
attribute float aSeed;
attribute float aSpeed;

varying float vLife;

void main() {
  // The old version stepped 1200 particles on the CPU every frame and wrote
  // the whole position buffer back to the GPU. The motion is a straight radial
  // ejection with a fixed period, so it is exactly reproducible from time --
  // no CPU work and no buffer upload at all.
  float life = fract(uTime * aSpeed + aSeed);

  vec3 dir = normalize(position);
  vec3 world = dir * (uRadius + life * uReach);

  vec4 mvPosition = modelViewMatrix * vec4(world, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float dist = -mvPosition.z;
  // Plasma thins and spreads as it climbs.
  gl_PointSize = aSize * uPixelRatio * (1.0 + life * 0.8) * (260.0 / max(dist, 1.0));

  vLife = life;
}
