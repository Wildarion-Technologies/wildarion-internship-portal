/**
 * AmberJS-inspired SVG wordmark stroke-mask paint + quartic ease-out entrance.
 */
export function mountWordmarkPaint(container) {
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  container.innerHTML = `
    <svg class="amber-wordmark" viewBox="0 0 1100 180" width="1100" height="180" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="WILDARION">
      <defs>
        <mask id="wld-reveal-mask" maskUnits="userSpaceOnUse">
          <rect x="0" y="0" width="1100" height="180" fill="black" />
          <path id="wld-sweep" d="M 0 90 H 1100" stroke="white" stroke-width="220" stroke-dasharray="1100" stroke-dashoffset="${reduced ? 0 : 1100}" />
        </mask>
      </defs>
      <g mask="url(#wld-reveal-mask)" fill="#d0001b">
        <text x="4" y="142" font-family="'Instrument Serif', Georgia, serif" font-size="152" font-weight="400" letter-spacing="-3">WILDARION</text>
      </g>
    </svg>
  `;

  const svg = container.querySelector("svg");
  const sweep = container.querySelector("#wld-sweep");

  if (reduced) {
    svg.style.opacity = "1";
    svg.style.transform = "translate3d(0,0,0)";
    return () => {};
  }

  svg.style.opacity = "0";
  svg.style.transform = "translate3d(0, 18px, 0)";

  const start = performance.now() + 180;
  const duration = 950;
  let rafId = null;

  function easeOutQuart(t) {
    return 1 - Math.pow(1 - t, 4);
  }

  function step(now) {
    const raw = Math.max(0, Math.min(1, (now - start) / duration));
    const eased = easeOutQuart(raw);
    svg.style.opacity = String(eased);
    svg.style.transform = `translate3d(0, ${(1 - eased) * 18}px, 0)`;
    sweep.setAttribute("stroke-dashoffset", String((1 - eased) * 1100));
    if (raw < 1) {
      rafId = requestAnimationFrame(step);
    }
  }

  rafId = requestAnimationFrame(step);
  return () => {
    if (rafId) cancelAnimationFrame(rafId);
  };
}
