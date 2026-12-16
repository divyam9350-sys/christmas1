import * as THREE from 'three';

export function createAuroraMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      uniform float uTime;

      void main() {
        vUv = uv;
        vec3 pos = position;
        float wave = sin(pos.x * 0.045 + uTime * 0.35) * 6.5
                   + cos(pos.z * 0.05 - uTime * 0.28) * 5.0;
        pos.y += wave * (1.0 - uv.y * 0.4);
        pos.z += sin(pos.x * 0.03 + uTime * 0.22) * 4.5;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      uniform float uTime;
      uniform float uIntensity;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        float streak = noise(vec2(vUv.x * 14.0 + uTime * 0.08, vUv.y * 2.2 - uTime * 0.06));
        float ribbon = noise(vec2(vUv.x * 6.0 - uTime * 0.05, vUv.y * 1.4));
        float verticalFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
        float edgeFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);

        vec3 emerald = vec3(0.18, 0.96, 0.65);
        vec3 teal = vec3(0.14, 0.68, 0.98);
        vec3 violet = vec3(0.68, 0.34, 0.96);

        vec3 col = mix(emerald, teal, smoothstep(0.35, 0.75, vUv.y));
        col = mix(col, violet, smoothstep(0.65, 0.98, vUv.y) * 0.75);

        float alpha = verticalFade * edgeFade * (0.28 + 0.72 * streak) * (0.4 + 0.6 * ribbon);
        alpha *= 0.52 * uIntensity;
        gl_FragColor = vec4(col * 1.35, alpha);
      }
    `,
  });
}

export function createPortalVortexMaterial(colorHex = '#6fe8ff'): THREE.ShaderMaterial {
  const c = new THREE.Color(colorHex);
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: c },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uColor;

      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p);
        float angle = atan(p.y, p.x);
        float swirl = sin(angle * 5.0 - r * 12.0 + uTime * 2.6) * 0.5 + 0.5;
        float ring = smoothstep(0.95, 0.72, r) * smoothstep(0.05, 0.35, r);
        float core = exp(-r * 3.4);
        vec3 col = mix(uColor, vec3(1.0, 0.88, 0.55), swirl * 0.45 + core * 0.6);
        float alpha = clamp((ring * (0.45 + 0.55 * swirl) + core * 0.8) * smoothstep(1.0, 0.82, r), 0.0, 1.0);
        gl_FragColor = vec4(col * 1.4, alpha);
      }
    `,
  });
}

export function createSnowSparkleTerrainMaterial(
  snowMap: THREE.Texture,
  snowNormal: THREE.Texture,
  snowRoughness: THREE.Texture,
  stoneMap: THREE.Texture,
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    map: snowMap,
    normalMap: snowNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    roughnessMap: snowRoughness,
    roughness: 0.72,
    metalness: 0.04,
    vertexColors: true,
  });
  // Keep reference to stoneMap if needed for road decals
  void stoneMap;
  return mat;
}
