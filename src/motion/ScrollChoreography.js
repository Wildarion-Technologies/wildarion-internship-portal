import { BOOK_SPREADS } from "../three/BookScene.js";

const clamp01 = (t) => Math.max(0, Math.min(1, t));

function smootherstep(t) {
  const e = clamp01(t);
  if (e < 1e-12 || e > 1 - 1e-12) return Math.round(e);
  return e * e * e * (e * (e * 6 - 15) + 10);
}

export function initScrollChoreography({
  homeSurface,
  homeLayer,
  exploreHint,
  sculpture,
  bookScene,
  endingLayer,
  diagonalWipe,
  spreadLabel,
  spreadTitle,
  prevBtn,
  nextBtn
}) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const totalSpreads = BOOK_SPREADS.length;

  // Timeline segments (normalized 0..1 across scrollHeight - innerHeight)
  function computeProgress() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const p = clamp01(window.scrollY / maxScroll);

    // 0.00 -> 0.14 : Hero peel
    const peel = clamp01(p / 0.14);
    const curl = reducedMotion.matches ? 0 : Math.sin(peel * Math.PI);

    // 0.10 -> 0.24 : Camera swoop & Book open
    const cameraT = smootherstep((p - 0.1) / 0.14);
    const open = smootherstep((p - 0.16) / 0.1);

    // 0.26 -> 0.78 : Book spreads (0 .. totalSpreads - 1)
    const spreadNorm = clamp01((p - 0.26) / 0.52);
    const spreadFloat = spreadNorm * (totalSpreads - 1);

    // 0.78 -> 0.86 : Book close & approach
    const close = smootherstep((p - 0.78) / 0.08);
    const approach = smootherstep((p - 0.8) / 0.1);

    // 0.84 -> 1.00 : Coral diagonal wipe & ending card
    const ending = smootherstep((p - 0.85) / 0.12);
    const diagonal = smootherstep((p - 0.84) / 0.1);

    return {
      p,
      peel,
      curl,
      cameraT,
      open: open * (1 - close * 0.85),
      spreadFloat,
      approach,
      ending,
      diagonal,
      focus: Math.sin(spreadFloat * Math.PI)
    };
  }

  function applyState() {
    const s = computeProgress();
    const h = window.innerHeight || 800;

    // 1. Home hero 3D peel
    const peelY = s.peel * (h + 100);
    homeSurface.style.transform = `perspective(1800px) translate3d(0, ${-peelY}px, 0) rotateX(${s.curl * 8}deg) scale(${1 - s.curl * 0.025})`;
    homeSurface.style.borderRadius = `0 0 ${s.curl * 36}px ${s.curl * 36}px`;
    homeLayer.style.visibility = s.peel >= 1 ? "hidden" : "visible";
    homeLayer.inert = s.peel >= 0.95;

    // Explore hint fades out after 10% peel
    const hintVisible = s.peel < 0.1;
    exploreHint.style.setProperty("--home-explore-visibility", hintVisible ? "1" : "0");

    // Pause sculpture WebGL when peeled away
    sculpture.update({ visible: s.peel < 0.98 });

    // 2. Book 3D scene
    bookScene.update({
      open: s.open,
      spreadFloat: s.spreadFloat,
      cameraT: s.cameraT,
      approach: s.approach,
      focus: s.focus
    });

    const activeIdx = Math.min(totalSpreads - 1, Math.max(0, Math.round(s.spreadFloat)));
    const activeSpread = BOOK_SPREADS[activeIdx];
    spreadLabel.textContent = activeSpread.code;
    spreadTitle.textContent = activeSpread.title;

    // 3. Ending + Coral diagonal wipe
    endingLayer.style.opacity = s.ending > 0.02 ? "1" : "0";
    endingLayer.style.pointerEvents = s.ending > 0.5 ? "auto" : "none";
    endingLayer.setAttribute("aria-hidden", String(s.ending <= 0.1));
    const wipeOffset = (1 - s.diagonal) * 120;
    diagonalWipe.style.transform = `translate3d(${wipeOffset}%, ${wipeOffset}%, 0) rotate(-14deg)`;
    const cardEl = endingLayer.querySelector(".ending-card");
    if (cardEl) {
      const cardReveal = smootherstep((s.ending - 0.35) / 0.65);
      cardEl.style.opacity = String(cardReveal);
      cardEl.style.transform = `translate3d(0, ${(1 - cardReveal) * 24}px, 0)`;
    }
  }

  function jumpToSpread(idx) {
    const clamped = Math.max(0, Math.min(totalSpreads - 1, idx));
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const targetP = 0.26 + (clamped / Math.max(1, totalSpreads - 1)) * 0.52;
    window.scrollTo({
      top: targetP * maxScroll,
      behavior: reducedMotion.matches ? "auto" : "smooth"
    });
  }

  function getCurrentSpreadIndex() {
    const s = computeProgress();
    return Math.min(totalSpreads - 1, Math.max(0, Math.round(s.spreadFloat)));
  }

  prevBtn.addEventListener("click", () => jumpToSpread(getCurrentSpreadIndex() - 1));
  nextBtn.addEventListener("click", () => jumpToSpread(getCurrentSpreadIndex() + 1));

  function onKeyDown(e) {
    if (document.body.dataset.view === "portal") return;
    if (e.target.closest("input, textarea, select")) return;
    if (e.key === "ArrowRight") jumpToSpread(getCurrentSpreadIndex() + 1);
    else if (e.key === "ArrowLeft") jumpToSpread(getCurrentSpreadIndex() - 1);
  }

  window.addEventListener("scroll", applyState, { passive: true });
  window.addEventListener("resize", applyState, { passive: true });
  window.addEventListener("keydown", onKeyDown);
  applyState();

  return {
    jumpToSpread,
    scrollToTop() {
      window.scrollTo({ top: 0, behavior: reducedMotion.matches ? "auto" : "smooth" });
    },
    destroy() {
      window.removeEventListener("scroll", applyState);
      window.removeEventListener("resize", applyState);
      window.removeEventListener("keydown", onKeyDown);
    }
  };
}
