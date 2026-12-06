import {
  BackSide,
  BoxGeometry,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  Object3D,
  PointLight,
  Scene
} from "three";

function createEmissivePanelMaterial(intensity) {
  return new MeshBasicMaterial({
    color: 0xffffff * Math.min(1, intensity / 100 + 0.35)
  });
}

export class RoomEnvironment extends Scene {
  constructor() {
    super();
    const geometry = new BoxGeometry();
    geometry.deleteAttribute("uv");

    const roomMaterial = new MeshStandardMaterial({ side: BackSide, roughness: 0.85, metalness: 0 });
    const boxMaterial = new MeshStandardMaterial({ roughness: 0.7, metalness: 0.1 });

    const mainLight = new PointLight(0xffffff, 900, 28, 2);
    mainLight.position.set(0.418, 16.199, 0.3);
    this.add(mainLight);

    const room = new Mesh(geometry, roomMaterial);
    room.position.set(-0.757, 13.219, 0.717);
    room.scale.set(31.713, 28.305, 28.591);
    this.add(room);

    const boxes = new InstancedMesh(geometry, boxMaterial, 6);
    const dummy = new Object3D();
    const transforms = [
      { pos: [-10.906, 2.009, 1.846], rot: [0, -0.195, 0], scale: [2.328, 7.905, 4.651] },
      { pos: [-5.607, -0.754, -0.758], rot: [0, 0.994, 0], scale: [1.97, 1.534, 3.955] },
      { pos: [6.167, 0.857, 7.803], rot: [0, 0.561, 0], scale: [3.927, 6.285, 3.687] },
      { pos: [-2.017, 0.018, 6.124], rot: [0, 0.333, 0], scale: [2.002, 4.566, 2.064] },
      { pos: [2.291, -0.756, -2.621], rot: [0, -0.286, 0], scale: [1.546, 1.552, 1.496] },
      { pos: [-2.193, -0.369, -5.547], rot: [0, 0.516, 0], scale: [3.875, 3.487, 2.986] }
    ];

    transforms.forEach((t, idx) => {
      dummy.position.set(...t.pos);
      dummy.rotation.set(...t.rot);
      dummy.scale.set(...t.scale);
      dummy.updateMatrix();
      boxes.setMatrixAt(idx, dummy.matrix);
    });
    this.add(boxes);

    const panels = [
      { pos: [-16.116, 14.37, 8.208], scale: [0.1, 2.428, 2.739], intensity: 50 },
      { pos: [-16.109, 18.021, -8.207], scale: [0.1, 2.425, 2.751], intensity: 50 },
      { pos: [14.904, 12.198, -1.832], scale: [0.15, 4.265, 6.331], intensity: 17 },
      { pos: [-0.462, 8.89, 14.52], scale: [4.38, 5.441, 0.088], intensity: 43 },
      { pos: [3.235, 11.486, -12.541], scale: [2.5, 2, 0.1], intensity: 20 },
      { pos: [0, 20, 0], scale: [1, 0.1, 1], intensity: 100 }
    ];

    for (const p of panels) {
      const mat = new MeshLambertMaterial({
        color: 0x000000,
        emissive: 0xffffff,
        emissiveIntensity: p.intensity
      });
      const mesh = new Mesh(geometry, mat || createEmissivePanelMaterial(p.intensity));
      mesh.position.set(...p.pos);
      mesh.scale.set(...p.scale);
      this.add(mesh);
    }
  }

  dispose() {
    const items = new Set();
    this.traverse((obj) => {
      if (obj.isMesh) {
        items.add(obj.geometry);
        items.add(obj.material);
      }
    });
    for (const item of items) item.dispose();
  }
}
