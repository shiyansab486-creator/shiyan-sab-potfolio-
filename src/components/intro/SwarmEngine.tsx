import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { BUILD_CREW, launchPoint } from "./swarm-crew";

type Task = {
  el: HTMLElement;
  type: string;
  label: string;
  text: string;
  solo: boolean;
  intro: boolean;
  queued: boolean;
  done: boolean;
  revealed: boolean;
  at: number;
  parent: Task | null;
};

type Agent = {
  idx: number;
  root: HTMLDivElement;
  busy: boolean;
  pos: { x: number; y: number };
};

const DUPE_CAP = 16;
const BASE_CONCURRENT = 7;

const reduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export default function SwarmEngine({
  active = true,
  onReady,
  onStart,
  onBuildStart,
}: {
  active?: boolean;
  onReady?: () => void;
  onStart?: () => void;
  onBuildStart?: () => void;
}) {
  const layerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const layer = layerRef.current;
    if (!active || !layer) return;

    if (reduced()) {
      onReady?.();
      onStart?.();
      onBuildStart?.();
      return;
    }

    const root = document.documentElement;
    root.classList.add("swarm-active");

    const vw = () => window.innerWidth;
    const vh = () => window.innerHeight;
    let lastScrollY = window.scrollY;
    let lastScrollAt = performance.now();
    let concurrencyLimit = BASE_CONCURRENT;

    gsap.ticker.lagSmoothing(500, 33);

    const agents: Agent[] = BUILD_CREW.map((c, i) => {
      const rootEl = document.createElement("div");
      rootEl.className = "swarm-cursor";
      rootEl.style.color = c.color;
      rootEl.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M1 1.2 L15 8 L6.6 9.1 L4.6 15 Z"/></svg>
        <span class="swarm-xh-h"></span><span class="swarm-xh-v"></span>`;
      layer.appendChild(rootEl);
      const park = launchPoint(i, BUILD_CREW.length, vw(), vh());
      gsap.set(rootEl, { x: park.x, y: park.y, opacity: 0, force3D: true });
      return { idx: i, root: rootEl, busy: false, pos: { ...park } };
    });

    let nextAgent = 0;

    const angleOf = (f: { x: number; y: number }, t: { x: number; y: number }) =>
      (Math.atan2(t.y - f.y, t.x - f.x) * 180) / Math.PI;

    const moveTo = (a: Agent, to: { x: number; y: number }, dur: number, ease = "power2.inOut") =>
      new Promise<void>((res) => {
        gsap.to(a.root, { rotation: angleOf(a.pos, to), duration: 0.24, ease: "power2.out" });
        gsap.to(a.root, {
          x: to.x,
          y: to.y,
          duration: dur,
          ease,
          force3D: true,
          onComplete: () => {
            a.pos = to;
            res();
          },
        });
      });

    const edgeSpawnNear = (p: { x: number; y: number }) =>
      [
        { x: -60, y: p.y },
        { x: vw() + 60, y: p.y },
        { x: p.x, y: -60 },
        { x: p.x, y: vh() + 60 },
      ].reduce((b, e) => (Math.hypot(e.x - p.x, e.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? e : b));

    const transient = (cls: string) => {
      const d = document.createElement("div");
      d.className = cls;
      layer.appendChild(d);
      return d;
    };

    type Follower = { el: HTMLElement; apply: (r: DOMRect) => void };
    const followers = new Set<Follower>();
    const followTick = () => {
      if (!followers.size) return;
      const reads: Array<[Follower, DOMRect]> = [];
      followers.forEach((f) => reads.push([f, f.el.getBoundingClientRect()]));
      for (const [f, r] of reads) f.apply(r);
    };
    gsap.ticker.add(followTick);

    let firstBuildStarted = false;
    const begin = (a: Agent, _t: Task) => {
      if (!firstBuildStarted) {
        firstBuildStarted = true;
        onBuildStart?.();
      }
      a.busy = true;
      a.root.classList.add("busy");
      gsap.set(a.root, { opacity: 1 });
    };

    const retire = async (a: Agent) => {
      const exit = edgeSpawnNear(a.pos);
      gsap.to(a.root, { rotation: angleOf(a.pos, exit), duration: 0.18 });
      await moveTo(a, exit, 0.36, "power2.in");
      await gsap.to(a.root, { opacity: 0, duration: 0.16 });
      a.root.classList.remove("busy", "building");
      a.busy = false;
      gsap.killTweensOf(a.root);
      a.root.remove();
    };

    const runText = async (a: Agent, t: Task) => {
      const el = t.el;
      const r = el.getBoundingClientRect();
      if (!r.width || r.bottom < -40 || r.top > vh() + 40) {
        gsap.set(el, { opacity: 1, clearProps: "transform,clipPath" });
        return retire(a);
      }
      begin(a, t);
      a.root.classList.add("building");

      const cs = getComputedStyle(el);
      const finalFS = parseFloat(cs.fontSize) || 16;
      const big = finalFS >= 34;

      let ruler: HTMLDivElement | null = null;
      let guide: HTMLDivElement | null = null;
      if (big) {
        ruler = transient("swarm-ruler");
        guide = transient("swarm-guide");
        gsap.set(ruler, { yPercent: -100 });
        gsap.set(guide, { top: 18, opacity: 0 });
        gsap.to(ruler, { yPercent: 0, duration: 0.32, ease: "power3.out" });
        await moveTo(a, { x: -30, y: 18 }, 0.34, "power3.out");
        gsap.set(guide, { opacity: 1 });
        const gy = r.top + Math.min(finalFS * 0.78, r.height * 0.8);
        await Promise.all([
          moveTo(a, { x: r.left - 6, y: gy }, 0.36, "power3.inOut"),
          gsap.to(guide, { top: gy, duration: 0.36, ease: "power3.inOut" }),
        ]);
      } else {
        await moveTo(a, { x: r.left - 6, y: r.top + 2 }, 0.32, "power3.out");
      }

      await gsap.to(a.root, { scale: 0.82, duration: 0.08, yoyo: true, repeat: 1 });

      const proxy = transient("swarm-type");
      proxy.style.left = `${r.left}px`;
      proxy.style.top = `${r.top}px`;
      proxy.style.width = `${r.width}px`;
      proxy.style.height = `${r.height}px`;
      const follow: Follower = {
        el,
        apply: (live) => {
          proxy.style.left = `${live.left}px`;
          proxy.style.top = `${live.top}px`;
          proxy.style.width = `${live.width}px`;
          proxy.style.height = `${live.height}px`;
        },
      };
      followers.add(follow);
      proxy.style.fontFamily = cs.fontFamily;
      proxy.style.fontWeight = cs.fontWeight;
      proxy.style.letterSpacing = cs.letterSpacing;
      proxy.style.lineHeight = cs.lineHeight;
      proxy.style.textTransform = cs.textTransform;
      proxy.style.color = "#3B82F6";
      proxy.style.fontSize = `${big ? 18 : finalFS}px`;
      const caret = document.createElement("span");
      caret.className = "swarm-caret";
      proxy.appendChild(caret);

      const text = t.text;
      const cps = big ? 38 : text.length > 90 ? 240 : 150;
      await new Promise<void>((res) => {
        let p = 0;
        let elapsed = 0;
        let lastMeasure = 0;
        const type = () => {
          elapsed += gsap.ticker.deltaRatio() / 60;
          const target = Math.min(text.length, Math.ceil(elapsed * cps));
          if (target > p) {
            caret.before(document.createTextNode(text.slice(p, target)));
            p = target;
            if (big) {
              const f = p / text.length;
              proxy.style.fontSize = `${
                f < 0.35
                  ? 18
                  : f < 0.65
                    ? 18 + (finalFS - 18) * 0.45
                    : f < 0.9
                      ? 18 + (finalFS - 18) * 0.78
                      : finalFS
              }px`;
            }
            const now = performance.now();
            if (now - lastMeasure > 45 || p >= text.length) {
              lastMeasure = now;
              const cr = caret.getBoundingClientRect();
              gsap.to(a.root, {
                x: cr.left - 2,
                y: cr.top - 4,
                rotation: 0,
                duration: 0.12,
                ease: "power1.out",
                overwrite: "auto",
              });
            }
          }
          if (p >= text.length) {
            gsap.ticker.remove(type);
            res();
          }
        };
        gsap.ticker.add(type);
      });

      gsap.set(el, { opacity: 1 });
      t.revealed = true;
      pump();
      await gsap.to(proxy, { opacity: 0, duration: 0.14 });
      followers.delete(follow);
      proxy.remove();
      if (guide) gsap.to(guide, { scaleY: 2, duration: 0.07, yoyo: true, repeat: 1, transformOrigin: "center" });
      window.setTimeout(() => {
        if (ruler) gsap.to(ruler, { yPercent: -100, duration: 0.24, ease: "power3.in", onComplete: () => ruler?.remove() });
        if (guide) gsap.to(guide, { opacity: 0, duration: 0.2, onComplete: () => guide?.remove() });
      }, 140);
      await retire(a);
    };

    const runRect = async (a: Agent, t: Task) => {
      const el = t.el;
      const r = el.getBoundingClientRect();
      if (!r.width || r.bottom < -40 || r.top > vh() + 40) {
        gsap.set(el, { opacity: 1, clearProps: "transform,clipPath" });
        return retire(a);
      }
      begin(a, t);
      a.root.classList.add("building");

      const tl = { x: r.left - 4, y: r.top - 4 };
      const br = { x: r.right + 4, y: r.bottom + 4 };
      await moveTo(a, tl, 0.34, "power3.out");
      await gsap.to(a.root, { scale: 0.8, rotation: 0, duration: 0.06, yoyo: true, repeat: 1 });

      const ph = transient("swarm-ph");
      const badge = transient("swarm-badge");
      const brs = getComputedStyle(el).borderRadius;
      if (brs && brs !== "0px") ph.style.borderRadius = brs;
      gsap.set(ph, { left: tl.x, top: tl.y, width: 0, height: 0, opacity: 1 });
      gsap.set(badge, { opacity: 1 });
      const followBox: Follower = {
        el,
        apply: (live) => {
          ph.style.left = `${live.left - 4}px`;
          ph.style.top = `${live.top - 4}px`;
        },
      };
      followers.add(followBox);

      await new Promise<void>((res) => {
        gsap.to(a.root, {
          x: br.x,
          y: br.y,
          duration: 0.52,
          ease: "power2.inOut",
          force3D: true,
          onUpdate() {
            const cx = gsap.getProperty(a.root, "x") as number;
            const cy = gsap.getProperty(a.root, "y") as number;
            const w = Math.max(0, cx - tl.x);
            const h = Math.max(0, cy - tl.y);
            ph.style.width = `${w}px`;
            ph.style.height = `${h}px`;
            badge.textContent = `${Math.round(Math.max(0, w - 8))} × ${Math.round(Math.max(0, h - 8))} px`;
            badge.style.transform = `translate(${cx + 12}px, ${cy + 12}px)`;
          },
          onComplete: () => res(),
        });
        a.pos = br;
      });

      if (t.type === "image") {
        gsap.set(el, { opacity: 1 });
        t.revealed = true;
        pump();
        await gsap.fromTo(el, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 0.5, ease: "power2.inOut" });
      } else {
        gsap.set(el, { opacity: 1, scale: 0.99 });
        t.revealed = true;
        pump();
        await gsap.to(el, { scale: 1, duration: 0.28, ease: "power2.out" });
      }
      followers.delete(followBox);
      gsap.to(ph, { opacity: 0, duration: 0.14, onComplete: () => ph.remove() });
      gsap.to(badge, { opacity: 0, duration: 0.14, onComplete: () => badge.remove() });
      a.root.classList.remove("building");
      await retire(a);
    };

    const runDupes = async (a: Agent, t: Task) => {
      const group = t.el;
      const kids = (Array.from(group.children) as HTMLElement[]).filter((k) => k.nodeType === 1);
      if (!kids.length) return retire(a);
      const master = kids[0]!;
      const mr = master.getBoundingClientRect();
      if (!mr.width || mr.bottom < -40 || mr.top > vh() + 40) {
        kids.forEach((k) => gsap.set(k, { opacity: 1 }));
        return retire(a);
      }

      begin(a, t);
      a.root.classList.add("building");
      const tl0 = { x: mr.left - 4, y: mr.top - 4 };
      await moveTo(a, tl0, 0.34, "power3.out");
      const ph = transient("swarm-ph");
      gsap.set(ph, { left: tl0.x, top: tl0.y, width: 0, height: 0, opacity: 1 });
      await new Promise<void>((res) => {
        gsap.to(a.root, {
          x: mr.right + 4,
          y: mr.bottom + 4,
          duration: 0.45,
          ease: "power2.inOut",
          onUpdate() {
            const cx = gsap.getProperty(a.root, "x") as number;
            const cy = gsap.getProperty(a.root, "y") as number;
            ph.style.width = `${Math.max(0, cx - tl0.x)}px`;
            ph.style.height = `${Math.max(0, cy - tl0.y)}px`;
          },
          onComplete: () => res(),
        });
      });
      a.pos = { x: mr.right + 4, y: mr.bottom + 4 };
      gsap.set(master, { opacity: 1 });
      t.revealed = true;
      pump();
      gsap.to(ph, { opacity: 0, duration: 0.12, onComplete: () => ph.remove() });
      a.root.classList.remove("building");

      const copies = kids.slice(1, 1 + DUPE_CAP);
      const rest = kids.slice(1 + DUPE_CAP);
      for (const copy of copies) {
        const cr0 = copy.getBoundingClientRect();
        const ghost = transient("swarm-ghost");
        const badge = transient("swarm-badge red");
        gsap.set(ghost, { left: mr.left, top: mr.top, width: mr.width, height: mr.height, opacity: 1 });
        const gapX = cr0.left - mr.right;
        const gapY = cr0.top - mr.bottom;
        badge.textContent = `${Math.round(Math.abs(gapX) > Math.abs(gapY) ? gapX : gapY)} px`;
        await new Promise<void>((res) => {
          gsap.set(a.root, { x: mr.right, y: mr.bottom });
          gsap.to(ghost, {
            left: cr0.left,
            top: cr0.top,
            width: cr0.width,
            height: cr0.height,
            duration: 0.42,
            ease: "power2.inOut",
            onUpdate() {
              const gl = gsap.getProperty(ghost, "left") as number;
              const gt = gsap.getProperty(ghost, "top") as number;
              badge.style.transform = `translate(${gl + cr0.width + 8}px, ${gt + 6}px)`;
              gsap.set(a.root, { x: gl + cr0.width, y: gt + cr0.height });
            },
            onComplete: () => res(),
          });
        });
        a.pos = { x: cr0.right, y: cr0.bottom };
        gsap.set(copy, { opacity: 1 });
        gsap.to(ghost, { opacity: 0, duration: 0.12, onComplete: () => ghost.remove() });
        gsap.to(badge, { opacity: 0, duration: 0.12, onComplete: () => badge.remove() });
      }
      rest.forEach((k) => gsap.set(k as HTMLElement, { opacity: 1 }));
      await retire(a);
    };

    const tasks: Task[] = [];
    const registered = new Set<HTMLElement>();

    const instrumentText = () => {
      const container = document.querySelector<HTMLElement>(".public-portfolio");
      if (!container) return;
      const selector = "h1,h2,h3,h4,h5,p,a,button,figcaption,dt,dd,blockquote";
      container.querySelectorAll<HTMLElement>(selector).forEach((el) => {
        if (el.dataset["build"] || el.hasAttribute("data-build-group")) return;
        if (el.parentElement?.hasAttribute("data-build-group")) return;
        if (
          el.closest(
            "[role='dialog'], .swarm-cursor, .swarm-type, [data-no-swarm], .video-exp-card, .marquee-row, .experience-track",
          )
        ) {
          return;
        }
        if (el.querySelector(selector)) return;
        const text = (el.textContent || "").trim().replace(/\s+/g, " ");
        if (!text || text.length > 1800) return;
        el.dataset["build"] = "text";
        el.dataset["buildText"] = text;
        if (el.closest("header, #home")) el.dataset["buildIntro"] = "";
      });
    };

    const taskOrder = (a: Task, b: Task) => {
      if (a.el.contains(b.el)) return -1;
      if (b.el.contains(a.el)) return 1;
      return a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    };

    const revealNow = (t: Task) => {
      const wasDone = t.done;
      t.done = true;
      t.revealed = true;
      if (t.type === "dupes") {
        Array.from(t.el.children).forEach((k) => gsap.set(k as HTMLElement, { opacity: 1 }));
      } else {
        gsap.set(t.el, { opacity: 1, clearProps: "transform,clipPath" });
      }
      if (!wasDone) {
        window.dispatchEvent(new CustomEvent("swarm:task-complete", { detail: { element: t.el } }));
      }
    };

    const register = (el: HTMLElement) => {
      if (registered.has(el)) return;
      registered.add(el);
      const isGroup = el.hasAttribute("data-build-group");
      const hasLayout = el.getClientRects().length > 0;
      if (isGroup) {
        Array.from(el.children).forEach((k) => gsap.set(k as HTMLElement, { opacity: 0 }));
      } else {
        gsap.set(el, { opacity: 0 });
      }
      const task: Task = {
        el,
        type: isGroup ? "dupes" : el.dataset["build"] || "rect",
        label: el.dataset["buildLabel"] || "",
        text: el.dataset["buildText"] || (el.textContent || "").trim().replace(/\s+/g, " "),
        solo: el.hasAttribute("data-build-solo"),
        intro: el.hasAttribute("data-build-intro"),
        queued: false,
        done: !hasLayout,
        revealed: !hasLayout,
        at: 0,
        parent: null,
      };
      tasks.push(task);
      if (hasLayout) io.observe(el);
      else revealNow(task);
    };

    const scan = () => {
      instrumentText();
      Array.from(document.querySelectorAll<HTMLElement>("[data-build], [data-build-group]")).forEach(register);
      tasks.sort(taskOrder);
      tasks.forEach((task) => {
        const parentEl = task.el.parentElement?.closest<HTMLElement>("[data-build], [data-build-group]");
        task.parent = parentEl ? tasks.find((candidate) => candidate.el === parentEl) ?? null : null;
      });
    };

    const queue: Task[] = [];
    let activeCount = 0;
    let armed = false;
    let launchReady = false;

    const takeAgent = (): Agent | null => (nextAgent < agents.length ? (agents[nextAgent++] ?? null) : null);
    const crewExhausted = () => nextAgent >= agents.length;

    const pump = () => {
      if (!launchReady) return;
      while (queue.length) {
        if (activeCount >= concurrencyLimit) return;
        if (crewExhausted()) {
          queue.splice(0).forEach(revealNow);
          return;
        }
        const index = queue.findIndex((task) => {
          if (!task.intro && !armed) return false;
          if (task.parent && !task.parent.revealed) return false;
          if (task.solo && activeCount > 0) return false;
          return true;
        });
        if (index === -1) return;
        const t = queue[index]!;
        const agent = takeAgent();
        if (!agent) return;
        queue.splice(index, 1);
        activeCount++;
        const runner = t.type === "text" ? runText : t.type === "dupes" ? runDupes : runRect;
        runner(agent, t)
          .catch(() => {
            gsap.killTweensOf(agent.root);
            agent.root.remove();
            agent.busy = false;
            followers.forEach((f) => {
              if (f.el === t.el) followers.delete(f);
            });
            layer.querySelectorAll(".swarm-type,.swarm-ph,.swarm-badge,.swarm-ghost").forEach((n) => n.remove());
            revealNow(t);
          })
          .then(() => {
            t.done = true;
            window.dispatchEvent(new CustomEvent("swarm:task-complete", { detail: { element: t.el } }));
            activeCount--;
            pump();
          });
        if (t.solo) return;
      }
    };

    const arm = () => {
      const now = performance.now();
      const dy = Math.abs(window.scrollY - lastScrollY);
      const dt = Math.max(16, now - lastScrollAt);
      const velocity = dy / dt;
      lastScrollY = window.scrollY;
      lastScrollAt = now;

      armed = true;
      concurrencyLimit = Math.min(11, BASE_CONCURRENT + Math.round(velocity * 2));
      sweep();
      pump();
    };
    window.addEventListener("scroll", arm, { passive: true });
    window.addEventListener("wheel", arm, { passive: true });
    window.addEventListener("touchmove", arm, { passive: true });
    const onKey = (event: KeyboardEvent) => {
      if (["ArrowDown", "ArrowUp", "PageDown", "PageUp", " ", "Home", "End"].includes(event.key)) arm();
    };
    window.addEventListener("keydown", onKey);

    const watching = new Set<Task>();

    const fullyOnScreen = (el: HTMLElement) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return false;
      const h = vh();
      if (el.hasAttribute("data-build-eager")) return r.bottom > 0 && r.top < h;
      const navSafe = 72;
      if (r.height > h - navSafe - 16) {
        return r.top <= navSafe + h * 0.15;
      }
      return r.top <= h - 20 && r.bottom > navSafe;
    };

    const scrolledPast = (el: HTMLElement) => el.getBoundingClientRect().bottom < -60;

    const sweep = () => {
      if (!watching.size) return;
      const ready: Task[] = [];
      watching.forEach((t) => {
        if (t.done || t.queued) {
          watching.delete(t);
          return;
        }
        if (t.parent && !t.parent.revealed) return;
        if (scrolledPast(t.el)) {
          watching.delete(t);
          io.unobserve(t.el);
          revealNow(t);
          return;
        }
        if (t.intro || fullyOnScreen(t.el)) ready.push(t);
      });
      if (!ready.length) return;
      ready.sort(taskOrder);
      ready.forEach((t) => {
        t.queued = true;
        t.at = performance.now();
        watching.delete(t);
        io.unobserve(t.el);
        queue.push(t);
      });
      pump();
    };

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          const t = tasks.find((tk) => tk.el === e.target);
          if (!t || t.queued || t.done) return;
          if (e.isIntersecting) watching.add(t);
        });
        sweep();
      },
      { rootMargin: "0px 0px 0px 0px", threshold: [0, 0.2, 0.5, 0.85, 1] },
    );

    let sweepRaf = 0;
    let sweepQueued = false;
    let lastSweep = 0;
    const requestSweep = () => {
      if (sweepQueued) return;
      sweepQueued = true;
      sweepRaf = requestAnimationFrame((now) => {
        sweepQueued = false;
        if (now - lastSweep < 90) return;
        lastSweep = now;
        sweep();
      });
    };
    window.addEventListener("scroll", requestSweep, { passive: true });
    const sweepIdle = window.setInterval(requestSweep, 220);
    requestSweep();

    scan();
    onReady?.();

    let launchRaf = 0;
    const launchTimer = window.setTimeout(() => {
      onStart?.();
      launchRaf = requestAnimationFrame(() => {
        launchReady = true;
        sweep();
        pump();
      });
    }, 320);

    // Fallback: guarantee firstBuildStarted fires even if initial intro tasks skip
    const guaranteeTimer = window.setTimeout(() => {
      if (!firstBuildStarted) {
        firstBuildStarted = true;
        onBuildStart?.();
      }
    }, 650);

    const rescan = () => scan();
    window.addEventListener("swarm:rescan", rescan);

    const relayout = () => {
      armed = true;
      tasks.forEach((t) => {
        if (!t.done && !t.queued && t.el.getClientRects().length) watching.add(t);
      });
      sweep();
      pump();
    };
    window.addEventListener("resize", relayout);
    window.addEventListener("portfolio:entered", relayout);

    const watchdog = window.setInterval(() => {
      const now = performance.now();
      tasks.forEach((t) => {
        if (!t.done && t.queued && (t.intro || armed) && now - t.at > 8000) {
          const i = queue.indexOf(t);
          if (i > -1) queue.splice(i, 1);
          io.unobserve(t.el);
          revealNow(t);
        }
      });
    }, 1800);

    return () => {
      root.classList.remove("swarm-active");
      clearTimeout(launchTimer);
      clearTimeout(guaranteeTimer);
      cancelAnimationFrame(launchRaf);
      gsap.ticker.remove(followTick);
      io.disconnect();
      clearInterval(watchdog);
      clearInterval(sweepIdle);
      cancelAnimationFrame(sweepRaf);
      window.removeEventListener("scroll", requestSweep);
      window.removeEventListener("scroll", arm);
      window.removeEventListener("wheel", arm);
      window.removeEventListener("touchmove", arm);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("swarm:rescan", rescan);
      window.removeEventListener("resize", relayout);
      window.removeEventListener("portfolio:entered", relayout);
      agents.forEach((a) => gsap.killTweensOf(a.root));
      const leftovers = layer.querySelectorAll(
        ".swarm-cursor,.swarm-type,.swarm-ph,.swarm-badge,.swarm-guide,.swarm-ruler,.swarm-ghost",
      );
      leftovers.forEach((n) => {
        gsap.killTweensOf(n);
        n.remove();
      });
      tasks.forEach(revealNow);
    };
  }, [active, onReady, onStart, onBuildStart]);

  return (
    <div
      ref={layerRef}
      aria-hidden
      className="pointer-events-none fixed inset-0 z-[65] overflow-hidden"
    />
  );
}
