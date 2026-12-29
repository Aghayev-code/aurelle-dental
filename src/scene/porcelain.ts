import * as THREE from 'three';

/**
 * Glazed porcelain for the sculpted teeth.
 * The models carry baked data in COLOR_0: r = ambient occlusion, g = how much light
 * passes through at that point, b = enamel mask (0 on the roots).
 * That gives soft translucency for the price of a normal physical material,
 * so it runs on phones where real transmission would not.
 */
export interface PorcelainUniforms {
  uGlow: { value: number };
  uLight: { value: THREE.Vector3 };
}

const fract = (v: number) => v - Math.floor(v);
const hash = (x: number, y: number, z: number) => {
  let a = fract(x * 0.1031), b = fract(y * 0.103), c = fract(z * 0.0973);
  const d = a * (b + 33.33) + b * (a + 33.33) + c * (c + 33.33);
  a += d; b += d; c += d;
  return fract((a + b) * c);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const soft = (t: number) => t * t * (3 - 2 * t);
function noise(x: number, y: number, z: number) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = soft(x - i), v = soft(y - j), w = soft(z - k);
  const row = (b: number, c: number) => mix(hash(i, b, c), hash(i + 1, b, c), u);
  return mix(mix(row(j, k), row(j + 1, k), v), mix(row(j, k + 1), row(j + 1, k + 1), v), w);
}

/** Works out the enamel pattern once, on the processor, so the graphics card never has to. xyz = surface ripple, w = cloudiness. */
export function bakeGrain(geometry: THREE.BufferGeometry) {
  if (geometry.getAttribute('grain')) return;
  const p = geometry.getAttribute('position'), out = new Float32Array(p.count * 4);
  for (let n = 0; n < p.count; n++) {
    const x = p.getX(n), y = p.getY(n), z = p.getZ(n), a = x * 1.1, b = y * 5.2, c = z * 1.1;
    out[n * 4] = noise(a, b, c) - 0.5; out[n * 4 + 1] = noise(a + 17, b + 17, c + 17) - 0.5; out[n * 4 + 2] = noise(a + 41, b + 41, c + 41) - 0.5;
    out[n * 4 + 3] = noise(x * 0.55, y * 0.55, z * 0.55) * 0.6 + noise(x * 1.7, y * 1.7, z * 1.7) * 0.4;
  }
  geometry.setAttribute('grain', new THREE.BufferAttribute(out, 4));
}

export function createPorcelain(): { material: THREE.MeshPhysicalMaterial; uniforms: PorcelainUniforms } {
  const uniforms: PorcelainUniforms = { uGlow: { value: 1 }, uLight: { value: new THREE.Vector3(0.6, 0.5, -0.6) } };
  const material = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', roughness: 0.34, metalness: 0, clearcoat: 0.85, clearcoatRoughness: 0.1, ior: 1.5,
    vertexColors: true,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 grain;\nvarying vec4 vGrain;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrain = grain;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec4 vGrain;\nuniform float uGlow;\nuniform vec3 uLight;`)
      .replace('#include <color_fragment>', /* glsl */ `
        float ao = vColor.r, thin = vColor.g, enamel = vColor.b;
        vec3 glaze = mix(vec3(.905,.86,.775), vec3(.955,.935,.895), enamel);
        float cloud = vGrain.w;
        glaze *= mix(vec3(1.), vec3(.985,.968,.94), cloud);
        diffuseColor.rgb = glaze * mix(vec3(.80,.66,.50), vec3(1.), smoothstep(.12, .78, ao));`)
      .replace('#include <roughnessmap_fragment>', /* glsl */ `
        float roughnessFactor = roughness + (cloud - .5) * .1 + (1. - enamel) * .16;`)
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
        // Faint growth lines and glaze ripple, the kind a real enamel surface shows at an angle.
        normal = normalize(normal + normalMatrixVarying(vGrain.xyz) * .045);`)
      .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
        vec3 L = normalize((viewMatrix * vec4(uLight, 0.)).xyz);
        float through = pow(clamp(dot(normalize(vViewPosition), -L) * .5 + .5, 0., 1.), 2.) * .55 + clamp(-dot(normal, -L), 0., 1.) * .1;
        totalEmissiveRadiance += vec3(1., .74, .5) * thin * thin * through * uGlow;`)
      .replace('#include <aomap_fragment>', /* glsl */ `
        reflectedLight.indirectDiffuse *= mix(.35, 1., ao);
        reflectedLight.indirectSpecular *= mix(.2, 1., ao);
        reflectedLight.directDiffuse *= mix(.62, 1., ao);
        clearcoatSpecularIndirect *= mix(.15, 1., ao);`)
      .replace('void main() {', 'vec3 normalMatrixVarying(vec3 v){ return (viewMatrix * vec4(v, 0.)).xyz; }\nvoid main() {');
  };
  return { material, uniforms };
}

export function createChampagne(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({ color: '#cda876', metalness: 1, roughness: 0.27, clearcoat: 0.2, clearcoatRoughness: 0.3 });
}
