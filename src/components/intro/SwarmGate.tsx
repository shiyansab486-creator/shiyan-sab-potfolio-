import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { INTRO_CREW } from "./swarm-crew";
import { profile } from "../../data/portfolio";
import TextArcEffect from "../ui/text-arc-effect";

type Bot = {
  el: HTMLDivElement;
  sx: number;
  sy: number;
  slot: number;
  rmul: number;
  delay: number;
  x: number;
  y: number;
  rot: number;
  seed: number;
};

const SQUADS = 4;
const CORNER_ANGLE = [(-3 * Math.PI) / 4, -Math.PI / 4, Math.PI / 4, (3 * Math.PI) / 4];
const CORNER_SIGN: [number, number][] = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];
const ENTRY_MS = 2600;
const INTRO_DELAY_MS = 900;
const CM = 37.8;
const RING_JITTER = 0.035;
const BASE_OMEGA = (Math.PI * 2) / 9000;
const easeOutCubic = (p: number) => 1 - Math.pow(1 - p, 3);

export default function SwarmGate({ onEnter }: { onEnter: () => void }) {
  const layerRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLButtonElement>(null);
  const [leaving, setLeaving] = useState(false);
  const leavingRef = useRef(false);
  const openRef = useRef<null | (() => Promise<void>)>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const nameEl = nameRef.current;
    if (!layer || !nameEl) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const vw = () => window.innerWidth;
    const vh = () => window.innerHeight;
    const geo = { cx: 0, cy: 0, rx: 0, ry: 0 };
    const measure = () => {
      const root = (nameEl.firstElementChild as HTMLElement | null) ?? nameEl;
      const arc = nameEl.querySelector<HTMLElement>("[data-arc]");
      const b = root.getBoundingClientRect();
      geo.cx = b.left + b.width / 2;
      geo.cy = b.top + b.height / 2;
      const scale = root.offsetWidth ? b.width / root.offsetWidth : 1;
      const nameR = ((arc?.offsetWidth ?? b.width) / 2) * scale;
      const gap = (vw() < 768 ? 2 : 2.5) * CM;
      const want = nameR + gap;
      const pad = 12;
      geo.rx = Math.min(want, (vw() / 2 - pad) / (1 + RING_JITTER));
      geo.ry = Math.min(want, (vh() / 2 - pad) / (1 + RING_JITTER));
    };
    measure();
    window.addEventListener("resize", measure);

    const total = INTRO_CREW.length;
    const perSquad = Math.ceil(total / SQUADS);

    const bots: Bot[] = INTRO_CREW.map((c, i) => {
      const q = Math.min(SQUADS - 1, Math.floor(i / perSquad));
      const j = i % perSquad;
      const el = document.createElement("div");
      el.className = "swarm-cursor";
      el.style.color = c.color;
      el.style.opacity = "0";
      el.innerHTML = `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" style="display:block" aria-hidden="true"><path d="M1 1.2 L15 8 L6.6 9.1 L4.6 15 Z"/></svg>`;
      layer.appendChild(el);

      const [sxSign, sySign] = CORNER_SIGN[q]!;
      const spreadA = (j % 5) * 22;
      const spreadB = Math.floor(j / 5) * 26;
      const sx = sxSign < 0 ? -30 - spreadA : vw() + 30 + spreadA;
      const sy = sySign < 0 ? -30 - spreadB : vh() + 30 + spreadB;

      const slot = CORNER_ANGLE[q]! + ((j + 0.5) / perSquad - 0.5) * (Math.PI / 2);
      return {
        el,
        sx,
        sy,
        slot,
        rmul: 1 + ((j % 3) - 1) * RING_JITTER,
        delay: j * 35,
        x: sx,
        y: sy,
        rot: 0,
        seed: i * 1.37,
      };
    });

    const state = { omega: BASE_OMEGA, spread: 1, fade: 1 };
    let theta = 0;
    const startAt = performance.now() + INTRO_DELAY_MS;
    let last = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const dt = Math.min(now - last, 50);
      last = now;
      theta += state.omega * dt;
      for (const b of bots) {
        const a = b.slot + theta;
        const wobble = Math.sin(now * 0.0021 + b.seed) * 3;
        const k = b.rmul * state.spread;
        const tx = geo.cx + Math.cos(a) * (geo.rx * k + wobble);
        const ty = geo.cy + Math.sin(a) * (geo.ry * k + wobble);

        const elapsed = now - startAt - b.delay;
        let nx = tx;
        let ny = ty;
        let alpha = 0.95;
        if (elapsed < ENTRY_MS) {
          const p = Math.max(0, elapsed / ENTRY_MS);
          const e = easeOutCubic(p);
          nx = b.sx + (tx - b.sx) * e;
          ny = b.sy + (ty - b.sy) * e;
          alpha = Math.min(0.95, p * 4);
        }
        const dx = nx - b.x;
        const dy = ny - b.y;
        if (Math.abs(dx) + Math.abs(dy) > 0.05) {
          const want = (Math.atan2(dy, dx) * 180) / Math.PI + 135;
          const diff = ((want - b.rot + 540) % 360) - 180;
          b.rot += diff * 0.18;
        }
        b.x = nx;
        b.y = ny;
        b.el.style.opacity = String(alpha * state.fade);
        b.el.style.transform = `translate3d(${nx - 8}px, ${ny - 8}px, 0) rotate(${b.rot}deg)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    openRef.current = () =>
      new Promise<void>((resolve) => {
        const far = Math.hypot(vw(), vh()) / Math.max(Math.min(geo.rx, geo.ry), 1);
        gsap
          .timeline({ onComplete: () => resolve() })
          .to(state, { omega: -BASE_OMEGA * 3.2, duration: 1.1, ease: "power2.inOut" })
          .to(state, { spread: far, duration: 1.0, ease: "power2.in" }, ">-0.1")
          .to(state, { fade: 0, duration: 0.45, ease: "power1.in" }, "<0.55");
      });

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
      gsap.killTweensOf(state);
      bots.forEach((b) => b.el.remove());
      openRef.current = null;
    };
  }, []);

  const enter = async () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    setLeaving(true);
    const open = openRef.current;
    if (open) {
      gsap.to(rootRef.current, { opacity: 0, duration: 0.6, delay: 1.55, ease: "power2.inOut" });
      await open();
    } else {
      gsap.to(rootRef.current, { opacity: 0, duration: 0.3 });
      await new Promise((r) => setTimeout(r, 300));
    }
    onEnter();
  };

  return (
    <div
      ref={rootRef}
      className="gate-backdrop fixed inset-0 z-[90] flex flex-col items-center justify-center px-5"
      role="dialog"
      aria-modal="true"
      aria-label="Enter the portfolio"
    >
      <div ref={layerRef} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden" />

      <p className="mono-font absolute top-8 left-1/2 -translate-x-1/2 z-10 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/60 sm:text-[11px] sm:tracking-[0.4em]">
        SHIYAN SAB
      </p>

      <button
        ref={nameRef}
        type="button"
        onClick={enter}
        disabled={leaving}
        data-cursor="view"
        aria-label="Tap the portrait to enter the portfolio"
        className="relative z-10 flex items-center justify-center rounded-full outline-none"
      >
        <TextArcEffect
          imageSrc={profile.photo}
          imageAlt={`${profile.shortName} portrait`}
          text=" SHIYAN SAB • PORTFOLIO • "
          className="scale-100 md:scale-[1.18]"
        />
      </button>

      <p
        className={`mono-font absolute inset-x-0 bottom-[max(2.5rem,env(safe-area-inset-bottom))] z-10 text-center text-[9px] font-semibold uppercase tracking-[0.18em] text-white/80 transition-opacity duration-500 sm:text-[10px] sm:tracking-[0.42em] ${
          leaving ? "opacity-0" : "opacity-90"
        }`}
      >
        Tap the portrait to enter
      </p>
    </div>
  );
}
