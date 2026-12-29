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

const NOISE = /* glsl */ `
  float h31(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
  float vnoise(vec3 p){
    vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
               mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);
  }`;

export function createPorcelain(): { material: THREE.MeshPhysicalMaterial; uniforms: PorcelainUniforms } {
  const uniforms: PorcelainUniforms = { uGlow: { value: 1 }, uLight: { value: new THREE.Vector3(0.6, 0.5, -0.6) } };
  const material = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', roughness: 0.34, metalness: 0, clearcoat: 0.85, clearcoatRoughness: 0.1, ior: 1.5,
    sheen: 0.25, sheenColor: new THREE.Color('#fff3e0'), sheenRoughness: 0.6, vertexColors: true,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObj;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vObj;\nuniform float uGlow;\nuniform vec3 uLight;\n${NOISE}`)
      .replace('#include <color_fragment>', /* glsl */ `
        float ao = vColor.r, thin = vColor.g, enamel = vColor.b;
        vec3 glaze = mix(vec3(.905,.86,.775), vec3(.955,.935,.895), enamel);
        float cloud = vnoise(vObj * .55) * .6 + vnoise(vObj * 1.7) * .4;
        glaze *= mix(vec3(1.), vec3(.985,.968,.94), cloud);
        diffuseColor.rgb = glaze * mix(vec3(.80,.66,.50), vec3(1.), smoothstep(.12, .78, ao));`)
      .replace('#include <roughnessmap_fragment>', /* glsl */ `
        float roughnessFactor = roughness + (cloud - .5) * .1 + (1. - enamel) * .16;`)
      .replace('#include <normal_fragment_maps>', /* glsl */ `#include <normal_fragment_maps>
        // Faint growth lines and glaze ripple, the kind a real enamel surface shows at an angle.
        vec3 np = vObj * vec3(1.1, 5.2, 1.1);
        vec3 ripple = vec3(vnoise(np) - .5, vnoise(np + 17.) - .5, vnoise(np + 41.) - .5);
        normal = normalize(normal + (normalMatrixVarying(ripple)) * .045);`)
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
