import {
  ACESFilmicToneMapping,
  Curve,
  DynamicDrawUsage,
  Mesh,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  PointLight,
  Scene,
  Sphere,
  TubeGeometry,
  Vector3,
  WebGLRenderer
} from "three";
import { RoomEnvironment } from "./RoomEnvironment.js";

class InfinityRingCurve extends Curve {
  constructor(fold) {
    super();
    this.fold = fold;
  }

  getPoint(t, optionalTarget = new Vector3()) {
    const s = t * Math.PI * 2;
    const sinS = Math.sin(s);
    const cosS = Math.cos(s);
    const denom = 1 + sinS * sinS;
    const absFold = Math.abs(this.fold);
    return optionalTarget.set(
      (1 - absFold) * 1.65 * cosS + (absFold * 2.1 * cosS) / denom,
      (1 - absFold) * 1.65 * sinS + (this.fold * 2.1 * sinS * cosS) / denom,
      Math.sign(this.fold) * (0.38 * absFold + 0.72 * Math.sin(Math.PI * absFold)) * sinS
    );
  }
}

function createMorphGeometryLUT() {
  const frames = [];
  let baseGeometry = null;
  for (let i = 0; i <= 80; i++) {
    const g = new TubeGeometry(new InfinityRingCurve(1 - (i / 80) * 2), 240, 0.23, 24, true);
    frames.push({
      position: g.attributes.position.array.slice(),
      normal: g.attributes.normal.array.slice()
    });
    if (!baseGeometry) baseGeometry = g;
    else g.dispose();
  }
  baseGeometry.attributes.position.setUsage(DynamicDrawUsage);
  baseGeometry.attributes.normal.setUsage(DynamicDrawUsage);
  baseGeometry.boundingSphere = new Sphere(new Vector3(), 3);

  let lastFold = NaN;
  return {
    geometry: baseGeometry,
    update(fold) {
      if (Math.abs(fold - lastFold) < 1e-5) return;
      lastFold = fold;
      const clamped = Math.max(0, Math.min(1, (1 - fold) / 2)) * 80;
      const idx = Math.min(79, Math.floor(clamped));
      const alpha = clamped - idx;
      for (const attrName of ["position", "normal"]) {
        const attr = baseGeometry.attributes[attrName];
        const a = frames[idx][attrName];
        const b = frames[idx + 1][attrName];
        for (let i = 0; i < attr.array.length; i++) {
          attr.array[i] = a[i] + (b[i] - a[i]) * alpha;
        }
        attr.needsUpdate = true;
      }
    }
  };
}

export function mountSculptureScene(container) {
  let renderer;
  try {
    renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
  } catch {
    return { update() {}, destroy() {} };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  container.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 50);

  const lut = createMorphGeometryLUT();
  const material = new MeshPhysicalMaterial({
    color: 0xa90625,
    metalness: 0.72,
    roughness: 0.19,
    clearcoat: 1,
    clearcoatRoughness: 0.08,
    envMapIntensity: 2.6
  });

  const mesh = new Mesh(lut.geometry, material);
  mesh.scale.setScalar(1.7);
  scene.add(mesh);

  const pmrem = new PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const envRT = pmrem.fromScene(envScene, 0.025);
  scene.environment = envRT.texture;
  envScene.dispose();
  pmrem.dispose();

  const keyLight = new PointLight(0xffffff, 5);
  keyLight.position.set(-3, 4, 5);
  scene.add(keyLight);

  const rimLight = new PointLight(0xff9caf, 4);
  rimLight.position.set(4, -2, 2);
  scene.add(rimLight);

  const backLight = new PointLight(0xffffff, 3);
  backLight.position.set(0, 4, -4);
  scene.add(backLight);

  let state = { fold: 1, turn: 0, ring: 0, visible: true };
  let rafId = null;
  let idleTime = 0;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function renderFrame() {
    if (!state.visible) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tanFov = Math.tan((16 * Math.PI) / 180);
    const distA = Math.max(8.2, 4.6 / tanFov / Math.max(0.6, camera.aspect));
    const distB = Math.max(12, (3.8 / tanFov) * (h / Math.max(1, container.parentElement?.clientWidth || w)));
    camera.position.set(0, 0, distA + (distB - distA) * state.ring);
    camera.lookAt(0, 0, 0);
    mesh.rotation.z = state.turn;
    mesh.rotation.y = reducedMotion.matches ? 0 : Math.sin(idleTime * 0.45) * 0.25;
    lut.update(state.fold);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }

  function tick() {
    idleTime += 0.016;
    if (!reducedMotion.matches && state.visible) {
      state.fold = Math.cos(idleTime * 0.55) * 0.85;
      renderFrame();
    }
    rafId = requestAnimationFrame(tick);
  }

  const ro = new ResizeObserver(renderFrame);
  ro.observe(container);
  renderFrame();
  rafId = requestAnimationFrame(tick);

  return {
    update(next) {
      state = { ...state, ...next };
      renderFrame();
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      lut.geometry.dispose();
      material.dispose();
      envRT.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    }
  };
}
