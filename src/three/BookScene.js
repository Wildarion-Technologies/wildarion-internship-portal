import {
  ACESFilmicToneMapping,
  AmbientLight,
  BoxGeometry,
  CanvasTexture,
  DirectionalLight,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  WebGLRenderer
} from "three";
import { RoomEnvironment } from "./RoomEnvironment.js";

export const BOOK_SPREADS = [
  {
    code: "PREFACE",
    title: "Wildarion Internship (Click Book → Admin Login)",
    left: {
      kicker: "WILDARION TECHNOLOGIES",
      heading: "Internship\nHandbook",
      body: [
        "Program Window: Nov 6 — Jan 1.",
        "4 Weekly Website Projects per intern across 6 unique team tracks (72-project library).",
        "Code inside your project folder, push to GitHub, and submit your GitHub Pages live link."
      ]
    },
    right: {
      kicker: "00 — WEEKLY TARGETS",
      heading: "Make more.\nCarry less.",
      body: [
        "• Week 01: Personal Portfolio Website",
        "• Week 02: Interactive Resume Builder",
        "• Week 03: Resume Project 01 (Live)",
        "• Week 04: Resume Project 02 (Live)",
        "• Click this 3D Book → Admin Login"
      ]
    }
  },
  {
    code: "01 — DOMAINS",
    title: "Full-Stack & AI",
    left: {
      kicker: "DOMAIN 01",
      heading: "Full-Stack Web\nDevelopment",
      body: [
        "HTML/CSS/JS, React, Vite, Node.js, and GitHub Pages deployments.",
        "Build SaaS portfolios, FinTech dashboards, and resume-ready web apps."
      ]
    },
    right: {
      kicker: "DOMAIN 02",
      heading: "AI & Computer\nVision",
      body: [
        "Interactive AI web tools, TensorFlow.js demos, and smart document UIs.",
        "Showcase live ML projects directly on GitHub Pages for your resume."
      ]
    }
  },
  {
    code: "02 — DOMAINS",
    title: "Mobile & UI/UX",
    left: {
      kicker: "DOMAIN 03",
      heading: "Mobile App\nDevelopment",
      body: [
        "Mobile-first web apps, PWAs, offline-ready interfaces, and responsive design.",
        "Deploy interactive mobile product showcases on GitHub Pages."
      ]
    },
    right: {
      kicker: "DOMAIN 04",
      heading: "UI/UX & Motion\nDesign",
      body: [
        "Editorial typography, SVG & CSS motion, brand kits, and interactive portfolios.",
        "Craft studio-grade websites with clean alignment and accessibility."
      ]
    }
  },
  {
    code: "03 — WORKFLOW",
    title: "4 Weekly Projects",
    left: {
      kicker: "WEEKLY CADENCE",
      heading: "Four Projects.\nWeekly Once.",
      body: [
        "Each of the 6 team members receives unique weekly challenges tailored to their track.",
        "Build in your project folder, push to GitHub, and submit your GitHub Pages link."
      ]
    },
    right: {
      kicker: "GITHUB + PAGES",
      heading: "Resume-Ready\nDeliverables",
      body: [
        "Week 1: Portfolio Website",
        "Week 2: Resume / CV Website",
        "Weeks 3 & 4: Two Resume Projects",
        "Submit both Repo URL + Live Pages URL."
      ]
    }
  },
  {
    code: "04 — APPROVAL",
    title: "Admin Certificate Approval",
    left: {
      kicker: "VERIFICATION",
      heading: "Submit Links →\nAdmin Approval",
      body: [
        "Once all 4 weekly GitHub Pages links are submitted, Admin reviews and approves your certificate.",
        "Click anywhere on this 3D Book to open the Admin Login Console."
      ]
    },
    right: {
      kicker: "CERTIFICATION",
      heading: "Anti-Screenshot\n& Jan 1 Unlock",
      body: [
        "Protected against screenshots with dynamic watermarks.",
        "Delivered via Email, WhatsApp & Website. Downloads unlock January 1."
      ]
    }
  }
];

function wrapLines(ctx, text, maxWidth) {
  const words = text.split(" ");
  const lines = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function createPageTexture(pageData, side, pageNum) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");

  // Warm cream paper that stays crisp under ACESFilmic tone mapping
  ctx.fillStyle = "#efe9df";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle spine shadow
  const grad = ctx.createLinearGradient(side === "left" ? canvas.width - 64 : 0, 0, side === "left" ? canvas.width : 64, 0);
  grad.addColorStop(0, side === "left" ? "rgba(20,20,20,0)" : "rgba(20,20,20,0.12)");
  grad.addColorStop(1, side === "left" ? "rgba(20,20,20,0.12)" : "rgba(20,20,20,0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Crisp inner border frame
  ctx.strokeStyle = "rgba(20,20,20,0.22)";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(42, 42, canvas.width - 84, canvas.height - 84);

  // Strong crimson kicker
  ctx.fillStyle = "#b80016";
  ctx.font = "700 22px 'JetBrains Mono', monospace";
  ctx.fillText(pageData.kicker, 76, 114);

  // Bold high-contrast heading
  ctx.fillStyle = "#0b0b0b";
  ctx.font = "700 58px Georgia, serif";
  let y = 198;
  for (const line of pageData.heading.split("\n")) {
    ctx.fillText(line, 76, y);
    y += 70;
  }

  // Crimson rule
  ctx.fillStyle = "#d0001b";
  ctx.fillRect(76, y + 8, 84, 5);
  y += 62;

  // High-contrast body text
  ctx.fillStyle = "#161616";
  ctx.font = "500 27px 'Inter', sans-serif";
  for (const para of pageData.body) {
    const wrapped = wrapLines(ctx, para, canvas.width - 152);
    for (const line of wrapped) {
      ctx.fillText(line, 76, y);
      y += 42;
    }
    y += 22;
  }

  // Strong page number
  ctx.fillStyle = "#3d3834";
  ctx.font = "700 20px 'JetBrains Mono', monospace";
  ctx.fillText(String(pageNum).padStart(2, "0"), side === "left" ? 76 : canvas.width - 110, canvas.height - 70);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function mountBookScene(container, { onBookClick } = {}) {
  let renderer;
  try {
    renderer = new WebGLRenderer({ alpha: true, antialias: true, powerPreference: "low-power" });
  } catch {
    return { update() {}, destroy() {} };
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  container.appendChild(renderer.domElement);

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 100);

  const pmrem = new PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const envRT = pmrem.fromScene(envScene, 0.03);
  scene.environment = envRT.texture;
  envScene.dispose();
  pmrem.dispose();

  scene.add(new AmbientLight(0xffffff, 0.65));
  const key = new DirectionalLight(0xffffff, 0.95);
  key.position.set(3, 6, 4);
  scene.add(key);

  const bookGroup = new Group();
  scene.add(bookGroup);

  const coverMat = new MeshStandardMaterial({
    color: 0xd0001b,
    roughness: 0.45,
    metalness: 0.12
  });
  const spineMat = new MeshStandardMaterial({
    color: 0xa90625,
    roughness: 0.35,
    metalness: 0.15
  });
  const paperBlockMat = new MeshStandardMaterial({
    color: 0xe6dfd3,
    roughness: 0.85
  });

  const pageW = 2.6;
  const pageH = 3.45;
  const coverGeo = new BoxGeometry(pageW + 0.14, pageH + 0.14, 0.06);
  const blockGeo = new BoxGeometry(pageW, pageH, 0.16);
  const spineGeo = new BoxGeometry(0.16, pageH + 0.14, 0.28);

  const leftPivot = new Group();
  const rightPivot = new Group();
  bookGroup.add(leftPivot);
  bookGroup.add(rightPivot);

  const spine = new Mesh(spineGeo, spineMat);
  bookGroup.add(spine);

  const leftCover = new Mesh(coverGeo, coverMat);
  leftCover.position.set(-pageW / 2 - 0.07, 0, -0.1);
  leftPivot.add(leftCover);

  const leftBlock = new Mesh(blockGeo, paperBlockMat);
  leftBlock.position.set(-pageW / 2 - 0.02, 0, -0.01);
  leftPivot.add(leftBlock);

  const rightCover = new Mesh(coverGeo, coverMat);
  rightCover.position.set(pageW / 2 + 0.07, 0, -0.1);
  rightPivot.add(rightCover);

  const rightBlock = new Mesh(blockGeo, paperBlockMat);
  rightBlock.position.set(pageW / 2 + 0.02, 0, -0.01);
  rightPivot.add(rightBlock);

  const pageGeo = new PlaneGeometry(pageW - 0.04, pageH - 0.04, 16, 1);
  const leftPageMat = new MeshStandardMaterial({ roughness: 0.88, metalness: 0, side: DoubleSide });
  const rightPageMat = new MeshStandardMaterial({ roughness: 0.88, metalness: 0, side: DoubleSide });

  const leftPageMesh = new Mesh(pageGeo, leftPageMat);
  leftPageMesh.position.set(-pageW / 2 - 0.02, 0, 0.075);
  leftPivot.add(leftPageMesh);

  const rightPageMesh = new Mesh(pageGeo, rightPageMat);
  rightPageMesh.position.set(pageW / 2 + 0.02, 0, 0.075);
  rightPivot.add(rightPageMesh);

  const turnPivot = new Group();
  const turnMat = new MeshStandardMaterial({ roughness: 0.85, side: DoubleSide, color: 0xefe9df });
  const turnMesh = new Mesh(pageGeo, turnMat);
  turnMesh.position.set(pageW / 2 + 0.02, 0, 0.085);
  turnPivot.add(turnMesh);
  bookGroup.add(turnPivot);

  const spreadTextures = BOOK_SPREADS.map((sp, i) => ({
    left: createPageTexture(sp.left, "left", i * 2 + 1),
    right: createPageTexture(sp.right, "right", i * 2 + 2)
  }));

  let activeSpread = -1;
  let lastState = { open: 0, spreadFloat: 0, cameraT: 0, approach: 0, focus: 0 };

  function applySpread(idx) {
    const clamped = Math.max(0, Math.min(BOOK_SPREADS.length - 1, idx));
    if (clamped === activeSpread) return;
    activeSpread = clamped;
    leftPageMat.map = spreadTextures[clamped].left;
    rightPageMat.map = spreadTextures[clamped].right;
    leftPageMat.needsUpdate = true;
    rightPageMat.needsUpdate = true;
  }
  applySpread(0);

  // Raycaster so clicking the 3D Book itself opens Admin Login
  const raycaster = new Raycaster();
  const pointer = new Vector2();
  const clickableMeshes = [leftCover, rightCover, leftPageMesh, rightPageMesh, spine];

  function handlePointerClick(e) {
    if (!onBookClick) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(clickableMeshes, false);
    if (hits.length > 0) {
      onBookClick();
    }
  }
  renderer.domElement.addEventListener("click", handlePointerClick);

  function renderFrame() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;

    const vFov = (camera.fov * Math.PI) / 180;
    const distH = 3.9 / 0.66 / (2 * Math.tan(vFov / 2));
    const distW = 5.9 / 0.78 / (2 * Math.tan(vFov / 2) * Math.max(0.45, camera.aspect));
    const baseDist = Math.max(distH, distW);
    const dist = baseDist * (1 - lastState.approach * 0.08);

    const camT = lastState.cameraT;
    const elev = 0.12 + camT * 0.62;
    const azim = 0.14 * (1 - camT);
    const targetX = w <= 700 ? lastState.focus * 1.25 : 0;
    camera.position.set(
      targetX + Math.sin(azim) * Math.cos(elev) * dist,
      Math.sin(elev) * dist * 0.42,
      Math.cos(azim) * Math.cos(elev) * dist
    );
    camera.lookAt(targetX, -0.08, 0);
    camera.updateProjectionMatrix();

    const openFrac = lastState.open;
    leftPivot.rotation.y = (1 - openFrac) * (Math.PI * 0.48);
    rightPivot.rotation.y = -(1 - openFrac) * (Math.PI * 0.48);
    bookGroup.rotation.x = -0.35 * openFrac;
    bookGroup.position.y = (openFrac - 0.5) * 0.25;

    const baseIdx = Math.floor(lastState.spreadFloat);
    const frac = lastState.spreadFloat - baseIdx;
    applySpread(baseIdx);

    if (openFrac > 0.85 && frac > 0.01 && frac < 0.99) {
      turnPivot.visible = true;
      turnPivot.rotation.y = -frac * Math.PI;
    } else {
      turnPivot.visible = false;
    }

    renderer.render(scene, camera);
  }

  const ro = new ResizeObserver(renderFrame);
  ro.observe(container);
  renderFrame();

  return {
    update(next) {
      lastState = { ...lastState, ...next };
      renderFrame();
    },
    destroy() {
      renderer.domElement.removeEventListener("click", handlePointerClick);
      ro.disconnect();
      spreadTextures.forEach((t) => {
        t.left.dispose();
        t.right.dispose();
      });
      coverGeo.dispose();
      blockGeo.dispose();
      spineGeo.dispose();
      pageGeo.dispose();
      coverMat.dispose();
      spineMat.dispose();
      paperBlockMat.dispose();
      leftPageMat.dispose();
      rightPageMat.dispose();
      turnMat.dispose();
      envRT.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    }
  };
}
