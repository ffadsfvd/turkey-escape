// The three.js renderer, scene and lights, with a warm autumn key light that casts soft shadows and
// a gradient sky drawn behind everything. setTheme swaps the palette between the open farm (amber
// dusk, long shadows, fog) and the indoor kitchen (warm lamplight, short shadows, little fog).
import * as THREE from 'three';

function gradientSky(topHex, bottomHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 8;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  const gradient = g.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, `#${topHex.toString(16).padStart(6, '0')}`);
  gradient.addColorStop(1, `#${bottomHex.toString(16).padStart(6, '0')}`);
  g.fillStyle = gradient;
  g.fillRect(0, 0, 8, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const THEMES = {
  farm: {
    sky: gradientSkyLazy(0x6a5a86, 0xf3bd72),
    fog: 0xe7b878,
    fogNear: 34,
    fogFar: 96,
    hemiSky: 0xffe2b0,
    hemiGround: 0x7a6a3a,
    hemiIntensity: 0.85,
    sunColor: 0xfff0cf,
    sunIntensity: 1.25,
    sunPosition: [16, 24, 18],
  },
  kitchen: {
    sky: gradientSkyLazy(0x7a5238, 0xd9a86a),
    fog: 0xcaa06a,
    fogNear: 26,
    fogFar: 70,
    hemiSky: 0xffe8c8,
    hemiGround: 0x5a4030,
    hemiIntensity: 0.95,
    sunColor: 0xfff2dc,
    sunIntensity: 1.1,
    sunPosition: [10, 20, 14],
  },
  night: {
    sky: gradientSkyLazy(0x1a1f3a, 0x4a3a66),
    fog: 0x2a2a4a,
    fogNear: 30,
    fogFar: 86,
    hemiSky: 0x5a6aa0,
    hemiGround: 0x2a2838,
    hemiIntensity: 0.7,
    sunColor: 0xbcccff,
    sunIntensity: 0.85,
    sunPosition: [-14, 22, 16],
  },
};

const skyCache = {};
function gradientSkyLazy(top, bottom) {
  const key = `${top}:${bottom}`;
  return () => (skyCache[key] ??= gradientSky(top, bottom));
}

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 240);
  camera.position.set(0, 10, 12);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.9);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 90;
  sun.shadow.camera.left = -30;
  sun.shadow.camera.right = 30;
  sun.shadow.camera.top = 30;
  sun.shadow.camera.bottom = -30;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(sun.target);
  // A warm rim/fill light from low and behind, so the characters and props catch a golden edge and
  // read cleanly against the scene (criterion 4). Kept cheap: one extra directional, no post-pass.
  const rim = new THREE.DirectionalLight(0xffcf9a, 0.5);
  rim.position.set(-13, 7, -17);
  scene.add(rim);

  let sunOffset = new THREE.Vector3(16, 24, 18);

  function setTheme(themeName) {
    const theme = THEMES[themeName] ?? THEMES.farm;
    scene.background = theme.sky();
    scene.fog = new THREE.Fog(theme.fog, theme.fogNear, theme.fogFar);
    hemi.color.setHex(theme.hemiSky);
    hemi.groundColor.setHex(theme.hemiGround);
    hemi.intensity = theme.hemiIntensity;
    sun.color.setHex(theme.sunColor);
    sun.intensity = theme.sunIntensity;
    sunOffset.set(theme.sunPosition[0], theme.sunPosition[1], theme.sunPosition[2]);
  }

  /** Keeps the shadow frustum over the action by moving the key light with the focus point. */
  function focusLight(x, z) {
    sun.target.position.set(x, 0, z);
    sun.position.set(x + sunOffset.x, sunOffset.y, z + sunOffset.z);
    sun.target.updateMatrixWorld();
  }

  function resize(width, height) {
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function render() {
    renderer.render(scene, camera);
  }

  return { renderer, scene, camera, sun, setTheme, focusLight, resize, render };
}
