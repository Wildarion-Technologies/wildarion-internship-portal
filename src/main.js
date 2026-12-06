import "./styles/main.css";
import { api } from "./api/client.js";
import { mountWordmarkPaint } from "./motion/WordmarkPaint.js";
import { mountSculptureScene } from "./three/SculptureScene.js";
import { mountBookScene } from "./three/BookScene.js";
import { initScrollChoreography } from "./motion/ScrollChoreography.js";
import { renderLoginView } from "./portals/LoginView.js";
import { renderInternPortal } from "./portals/InternPortal.js";
import { renderAdminPortal } from "./portals/AdminPortal.js";
import { openLegalModal } from "./legal/LegalModals.js";

const showcaseView = document.getElementById("showcase-view");
const portalView = document.getElementById("portal-view");
const legalRoot = document.getElementById("legal-modal-root");
const toastRegion = document.getElementById("toast-region");

function notify(message, isError = false) {
  const el = document.createElement("div");
  el.className = `toast${isError ? " toast--error" : ""}`;
  el.textContent = message;
  toastRegion.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

const openLegal = (kind) => openLegalModal(legalRoot, kind);

// Mount AmberJS-inspired Wordmark, 3D Sculpture, and 3D Book
mountWordmarkPaint(document.getElementById("home-wordmark"));
const sculpture = mountSculptureScene(document.getElementById("home-sculpture"));
const bookScene = mountBookScene(document.getElementById("book-canvas-wrap"), {
  onBookClick: () => openPortal("admin")
});

const choreography = initScrollChoreography({
  homeSurface: document.getElementById("home-surface"),
  homeLayer: document.getElementById("home-layer"),
  exploreHint: document.getElementById("home-explore-hint"),
  sculpture,
  bookScene,
  endingLayer: document.getElementById("ending-layer"),
  diagonalWipe: document.getElementById("diagonal-wipe"),
  spreadLabel: document.getElementById("book-spread-label"),
  spreadTitle: document.getElementById("book-spread-title"),
  prevBtn: document.getElementById("book-prev-btn"),
  nextBtn: document.getElementById("book-next-btn")
});

// Idle cosine float on hero sculpture (4000ms, 0px <-> -5px)
const sculptureEl = document.getElementById("home-sculpture");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let floatStart = performance.now();
function tickFloat(now) {
  if (!reducedMotion.matches && document.body.dataset.view !== "portal") {
    const t = ((now - floatStart) % 8000) / 4000;
    const phase = t <= 1 ? t : 2 - t;
    const y = -5 * ((1 - Math.cos(Math.PI * phase)) / 2);
    sculptureEl.style.setProperty("--home-float-y", `${y.toFixed(2)}px`);
  }
  requestAnimationFrame(tickFloat);
}
requestAnimationFrame(tickFloat);

function showShowcase() {
  document.body.dataset.view = "showcase";
  portalView.hidden = true;
  showcaseView.hidden = false;
}

async function handleLogout() {
  try {
    await api.logout();
  } catch {
    // clear client view regardless
  }
  notify("Signed out.");
  openPortal();
}

function routeAuthenticatedUser(user) {
  document.body.dataset.view = "portal";
  showcaseView.hidden = true;
  portalView.hidden = false;
  window.scrollTo({ top: 0 });

  if (user.role === "admin") {
    renderAdminPortal(portalView, {
      onLogout: handleLogout,
      onBackToShowcase: showShowcase,
      onOpenLegal: openLegal,
      notify
    });
  } else {
    renderInternPortal(portalView, {
      onLogout: handleLogout,
      onBackToShowcase: showShowcase,
      onOpenLegal: openLegal,
      notify
    });
  }
}

async function openPortal(mode = "portal") {
  document.body.dataset.view = "portal";
  showcaseView.hidden = true;
  portalView.hidden = false;
  window.scrollTo({ top: 0 });

  try {
    const { user } = await api.getMe();
    if (user) {
      routeAuthenticatedUser(user);
      return;
    }
  } catch {
    // fall through to login view
  }

  renderLoginView(portalView, {
    mode,
    onBackToShowcase: showShowcase,
    onLoginSuccess: routeAuthenticatedUser,
    onOpenLegal: openLegal,
    notify
  });
}

document.getElementById("open-login-btn").addEventListener("click", () => openPortal("portal"));
document.getElementById("book-portal-btn").addEventListener("click", () => openPortal("portal"));
document.getElementById("ending-login-btn").addEventListener("click", () => openPortal("portal"));
document.getElementById("ending-top-btn").addEventListener("click", choreography.scrollToTop);
document.getElementById("home-brand-link").addEventListener("click", (e) => {
  e.preventDefault();
  choreography.scrollToTop();
});

document.querySelectorAll("[data-jump-spread]").forEach((btn) => {
  btn.addEventListener("click", () => choreography.jumpToSpread(Number(btn.dataset.jumpSpread)));
});

document.querySelectorAll("[data-open-legal]").forEach((btn) => {
  btn.addEventListener("click", () => openLegal(btn.dataset.openLegal));
});
