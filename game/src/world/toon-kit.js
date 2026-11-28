// Toon look for everything built in code: a shared autumn palette, cel-shaded materials with a
// three-step light ramp, and ink outlines drawn as inverted hulls pushed out along view-space normals.
import * as THREE from 'three';

/** The one autumn palette every stage, character and prop is painted from. */
export const PALETTE = {
  ink: 0x2b1a12,
  cream: 0xf6e7c8,
  amber: 0xf2a23a,
  pumpkin: 0xe8731c,
  barnRed: 0xa8322a,
  gold: 0xffd27a,
  maple: 0xc2452d,
  olive: 0x8c9a3c,
  grass: 0xa7a845,
  grassDark: 0x7f8a34,
  dirt: 0xb98a52,
  mud: 0x5a3b22,
  wood: 0x9a6a3c,
  woodDark: 0x6e4526,
  hay: 0xe8c063,
  hayDark: 0xc79a3e,
  stone: 0xb8ad9c,
  plum: 0x6b4a7a,
  denim: 0x4f6c8f,
  plaid: 0xb3392f,
  skin: 0xf0b48a,
  beard: 0x8a5a3a,
  steel: 0xd9dde2,
  turkeyBody: 0x6b4126,
  turkeyBreast: 0x8a5532,
  turkeyHead: 0xb9d4e6,
  wattle: 0xd8322c,
  beak: 0xf3c23f,
  leg: 0xe39a3a,
  tailBand1: 0x5b3420,
  tailBand2: 0xb86a2c,
  tailTip: 0xf3e2b8,
  hound: 0xb7773e,
  houndDark: 0x6e4326,
  tile1: 0xe9d6b1,
  tile2: 0xc9744a,
  ovenBody: 0x3d3a3a,
  ovenGlow: 0xff7a1a,
  copper: 0xc8763a,
  white: 0xffffff,
};

let rampTexture = null;

/** The three-step light ramp that gives the cel-shaded look. */
function lightRamp() {
  if (rampTexture) return rampTexture;
  const steps = new Uint8Array([110, 190, 255]);
  rampTexture = new THREE.DataTexture(steps, steps.length, 1, THREE.RedFormat);
  rampTexture.minFilter = THREE.NearestFilter;
  rampTexture.magFilter = THREE.NearestFilter;
  rampTexture.generateMipmaps = false;
  rampTexture.needsUpdate = true;
  return rampTexture;
}

const toonCache = new Map();

/** A cel-shaded material of one colour, shared by every mesh that asks for the same colour. */
export function toonMaterial(color, options = {}) {
  const key = `${color}|${options.emissive ?? 0}|${options.transparent ? options.opacity : 1}`;
  let material = toonCache.get(key);
  if (!material) {
    material = new THREE.MeshToonMaterial({
      color,
      gradientMap: lightRamp(),
      emissive: options.emissive ?? 0x000000,
      transparent: Boolean(options.transparent),
      opacity: options.opacity ?? 1,
    });
    toonCache.set(key, material);
  }
  return material;
}

const outlineCache = new Map();

/** The ink hull: back faces pushed out along view-space normals by `thickness` metres. */
export function outlineMaterial(thickness = 0.035, color = PALETTE.ink) {
  const key = `${thickness}|${color}`;
  let material = outlineCache.get(key);
  if (!material) {
    material = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        { thickness: { value: thickness }, inkColor: { value: new THREE.Color(color) } },
      ]),
      vertexShader: /* glsl */ `
        #include <common>
        #include <fog_pars_vertex>
        uniform float thickness;
        void main() {
          #ifdef USE_INSTANCING
            mat4 placed = modelViewMatrix * instanceMatrix;
          #else
            mat4 placed = modelViewMatrix;
          #endif
          vec4 mvPosition = placed * vec4(position, 1.0);
          vec3 viewNormal = normalize(mat3(placed) * normal);
          mvPosition.xyz += viewNormal * thickness;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <fog_pars_fragment>
        uniform vec3 inkColor;
        void main() {
          gl_FragColor = vec4(inkColor, 1.0);
          #include <fog_fragment>
        }`,
      side: THREE.BackSide,
      fog: true,
    });
    outlineCache.set(key, material);
  }
  return material;
}

const geometryCache = new Map();

function cachedGeometry(key, make) {
  let geometry = geometryCache.get(key);
  if (!geometry) {
    geometry = make();
    geometryCache.set(key, geometry);
  }
  return geometry;
}

export const shapes = {
  sphere: (segments = 18) => cachedGeometry(`sphere${segments}`, () => new THREE.SphereGeometry(1, segments, Math.round(segments * 0.7))),
  box: () => cachedGeometry('box', () => new THREE.BoxGeometry(1, 1, 1)),
  roundedBox: () => cachedGeometry('rbox', () => roundedBoxGeometry(0.18)),
  cylinder: (segments = 16) => cachedGeometry(`cyl${segments}`, () => new THREE.CylinderGeometry(1, 1, 1, segments)),
  cone: (segments = 16) => cachedGeometry(`cone${segments}`, () => new THREE.ConeGeometry(1, 1, segments)),
  taper: (top = 0.6, segments = 16) => cachedGeometry(`taper${top}|${segments}`, () => new THREE.CylinderGeometry(top, 1, 1, segments)),
  torus: (tube = 0.25) => cachedGeometry(`torus${tube}`, () => new THREE.TorusGeometry(1, tube, 10, 24)),
  capsule: () => cachedGeometry('capsule', () => new THREE.CapsuleGeometry(0.5, 1, 6, 14)),
};

/** A unit box with bevelled edges (smooth normals), so outlines wrap boxes without cracks. */
function roundedBoxGeometry(bevel) {
  const geometry = new THREE.BoxGeometry(1, 1, 1, 6, 6, 6);
  const position = geometry.attributes.position;
  const inner = 0.5 - bevel;
  const point = new THREE.Vector3();
  const core = new THREE.Vector3();
  for (let index = 0; index < position.count; index += 1) {
    point.fromBufferAttribute(position, index);
    core.set(
      Math.max(-inner, Math.min(inner, point.x)),
      Math.max(-inner, Math.min(inner, point.y)),
      Math.max(-inner, Math.min(inner, point.z)),
    );
    point.sub(core);
    if (point.lengthSq() > 0) point.setLength(bevel);
    point.add(core);
    position.setXYZ(index, point.x, point.y, point.z);
  }
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * A cel-shaded mesh with its ink outline as a child hull. `size` scales the unit shape, so one cached
 * geometry serves every prop; `outline` 0 leaves the hull off (ground, walls).
 */
export function toonMesh(geometry, color, size = [1, 1, 1], options = {}) {
  const mesh = new THREE.Mesh(geometry, toonMaterial(color, options));
  mesh.scale.set(size[0], size[1], size[2]);
  mesh.castShadow = options.castShadow ?? true;
  mesh.receiveShadow = options.receiveShadow ?? false;
  const thickness = options.outline ?? 0.035;
  if (thickness > 0) {
    const hull = new THREE.Mesh(geometry, outlineMaterial(thickness));
    hull.castShadow = false;
    hull.receiveShadow = false;
    hull.userData.isOutline = true;
    mesh.add(hull);
  }
  return mesh;
}

/** Places a toon mesh at a position (and optional Euler rotation) inside a parent group. */
export function addPart(parent, geometry, color, size, position, rotation = null, options = {}) {
  const mesh = toonMesh(geometry, color, size, options);
  mesh.position.set(position[0], position[1], position[2]);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  parent.add(mesh);
  return mesh;
}

/** A flat, unlit, see-through material for markers drawn on the ground (sight cones, warnings). */
export function markerMaterial(color, opacity) {
  return new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}
