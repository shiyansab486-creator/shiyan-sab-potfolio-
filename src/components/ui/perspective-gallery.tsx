"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import { cn } from "@/src/lib/utils";

export type GalleryItem = {
  title: string;
  subtitle: string;
  hue: number;
};

export type PerspectiveReelItem = {
  id: string;
  slotNumber: number;
  title: string;
  category: string;
  src: string;
  fileName: string;
  caption?: string;
};

const defaults: GalleryItem[] = [
  { title: "Dawn", subtitle: "Warm light, long shadows", hue: 40 },
  { title: "Tide", subtitle: "Slow blues and greens", hue: 200 },
  { title: "Ember", subtitle: "Low glow, high contrast", hue: 20 },
  { title: "Moss", subtitle: "Soft, quiet, organic", hue: 140 },
  { title: "Dusk", subtitle: "Rose into charcoal", hue: 350 },
  { title: "Sand", subtitle: "Dry, bright, minimal", hue: 85 },
];

export type PerspectiveGalleryProps<T extends PerspectiveReelItem = PerspectiveReelItem> = {
  title?: string;
  description?: string;
  items?: GalleryItem[];
  reels?: T[];
  onSelectReel?: (item: T) => void;
  showHeader?: boolean;
  className?: string;
};

export function PerspectiveGallery<T extends PerspectiveReelItem = PerspectiveReelItem>({
  title = "Your work, front and centre.",
  description = "Move the pointer across the strip, or use the arrow keys.",
  items = defaults,
  reels,
  onSelectReel,
  showHeader = true,
  className,
}: PerspectiveGalleryProps<T>) {
  const isReelMode = Boolean(reels && reels.length > 0);
  const count = isReelMode ? reels!.length : items.length;
  const initialIndex = isReelMode ? 0 : Math.floor(count / 2);

  const [active, setActive] = useState(initialIndex);
  const [missingMap, setMissingMap] = useState<Record<string, boolean>>({});
  const [isNearViewport, setIsNearViewport] = useState(false);

  const stage = useRef<HTMLDivElement>(null);
  const pos = useRef(initialIndex);
  const target = useRef(initialIndex);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  // Pointer drag state (distinguishes clean click vs horizontal scrub drag)
  const dragStartX = useRef<number | null>(null);
  const dragStartActive = useRef<number>(initialIndex);
  const didDrag = useRef(false);

  // Subtle 3D tilt parallax on mouse hover (never shifts the active card index)
  const hoverTarget = useRef({ x: 0, y: 0 });
  const hoverCurrent = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const node = stage.current;
    if (!node) return;
    if (!("IntersectionObserver" in window)) {
      setIsNearViewport(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setIsNearViewport(entry.isIntersecting),
      { rootMargin: "400px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    setActive((prev) => Math.max(0, Math.min(Math.max(0, count - 1), prev)));
  }, [count]);

  useEffect(() => {
    target.current = active;
    if (isReelMode) {
      videoRefs.current.forEach((vid, idx) => {
        if (!vid) return;
        if (idx === active && vid.paused) {
          vid.play().catch(() => undefined);
        } else if (idx !== active && !vid.paused) {
          vid.pause();
        }
      });
    }
  }, [active, isReelMode]);

  useEffect(() => {
    if (!isNearViewport) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;

    const loop = () => {
      const lerp = reduce ? 1 : 0.1;
      pos.current += (target.current - pos.current) * lerp;
      hoverCurrent.current.x += (hoverTarget.current.x - hoverCurrent.current.x) * lerp;
      hoverCurrent.current.y += (hoverTarget.current.y - hoverCurrent.current.y) * lerp;

      const stageW = stage.current?.clientWidth ?? 960;
      const w = isReelMode
        ? Math.min(245, Math.max(150, stageW * 0.25))
        : Math.min(280, stageW * 0.46);

      cards.current.forEach((el, i) => {
        if (!el) return;
        const d = i - pos.current;
        const absD = Math.abs(d);
        const a = Math.min(absD, isReelMode ? 4 : 3);
        const tiltY = hoverCurrent.current.x * (absD < 0.6 ? 5 : 2.2);
        const tiltX = -hoverCurrent.current.y * (absD < 0.6 ? 4 : 1.6);
        const rotY = Math.max(-1, Math.min(1, -d)) * Math.min(a, 1.4) * 38 + tiltY;
        const zOffset = -a * (isReelMode ? 115 : 110);
        const scale = 1 - a * (isReelMode ? 0.055 : 0.04);
        const opacity = isReelMode
          ? absD > 4.2
            ? 0
            : Math.max(0, 1 - absD / 4.2)
          : 1 - Math.min(a / 3.4, 0.85);

        el.style.transform = `translate3d(${(d * w * 0.74).toFixed(2)}px,0,${zOffset.toFixed(2)}px) rotateX(${tiltX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(100 - Math.round(a * 10));
        el.style.pointerEvents = opacity > 0.06 ? "auto" : "none";
      });

      raf = requestAnimationFrame(loop);
    };

    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [count, isNearViewport, isReelMode]);

  const clamp = (n: number) => Math.max(0, Math.min(Math.max(0, count - 1), n));

  return (
    <section
      aria-roledescription="carousel"
      aria-label={title}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          setActive((a) => clamp(a + 1));
        }
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          setActive((a) => clamp(a - 1));
        }
      }}
      className={cn(
        "relative flex w-full flex-col items-center justify-center overflow-hidden px-4 py-12 text-white outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] focus-visible:ring-inset md:px-6",
        isReelMode ? "min-h-[540px] bg-transparent" : "min-h-[600px] bg-background py-20 text-foreground",
        className,
      )}
    >
      {showHeader ? (
        <>
          <h2 className="max-w-2xl text-balance text-center text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
            {title}
          </h2>
          <p className="mt-4 text-center text-sm text-[var(--text-muted)]">{description}</p>
        </>
      ) : null}

      <div
        ref={stage}
        onPointerDown={(e) => {
          dragStartX.current = e.clientX;
          dragStartActive.current = active;
          didDrag.current = false;
        }}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          if (e.pointerType === "mouse") {
            hoverTarget.current = {
              x: Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)),
              y: Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1)),
            };
          }
          if (dragStartX.current !== null && count > 1) {
            const dx = e.clientX - dragStartX.current;
            if (Math.abs(dx) > 8) {
              didDrag.current = true;
              const deltaCards = Math.round(-dx / 85);
              setActive(clamp(dragStartActive.current + deltaCards));
            }
          }
        }}
        onPointerUp={() => {
          dragStartX.current = null;
        }}
        onPointerCancel={() => {
          dragStartX.current = null;
          didDrag.current = false;
        }}
        onClickCapture={(e) => {
          if (didDrag.current) {
            e.preventDefault();
            e.stopPropagation();
            didDrag.current = false;
          }
        }}
        onPointerLeave={() => {
          dragStartX.current = null;
          hoverTarget.current = { x: 0, y: 0 };
        }}
        className={cn(
          "relative w-full max-w-6xl select-none [perspective:1400px] [transform-style:preserve-3d]",
          isReelMode ? "mt-6 h-[380px] sm:h-[430px] md:h-[470px]" : "mt-12 h-80 max-w-5xl",
        )}
      >
        {isReelMode
          ? reels!.map((it, i) => {
              const isMissing = Boolean(missingMap[it.id]);
              const isActive = i === active;
              const shouldLoadVideo = isNearViewport && Math.abs(i - active) <= 1;
              return (
                <div
                  key={it.id}
                  ref={(el) => {
                    cards.current[i] = el;
                  }}
                  className="absolute left-1/2 top-0 h-full w-[min(14.5rem,56vw)] -ml-[min(7.25rem,28vw)] will-change-transform sm:w-[min(16.5rem,44vw)] sm:-ml-[min(8.25rem,22vw)]"
                >
                  <button
                    type="button"
                    aria-label={`${it.title}, ${it.category}`}
                    aria-current={isActive}
                    data-cursor="view"
                    onClick={() => {
                      if (isActive) {
                        onSelectReel?.(it);
                      } else {
                        setActive(i);
                      }
                    }}
                    className={cn(
                      "group relative block size-full cursor-pointer overflow-hidden rounded-3xl border bg-[#050816] text-left shadow-2xl shadow-black/50 outline-none transition-[border-color,box-shadow] duration-300 focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]",
                      isActive
                        ? "border-[var(--accent-blue)]/80 shadow-[0_26px_80px_-14px_rgba(0,0,0,0.88),0_0_38px_-6px_rgba(59,130,246,0.45)]"
                        : "border-white/20 hover:border-white/40",
                    )}
                  >
                    {shouldLoadVideo ? (
                      <video
                        key={it.src}
                        ref={(el) => {
                          videoRefs.current[i] = el;
                        }}
                        className={cn(
                          "h-full w-full object-contain transition-opacity duration-500",
                          isMissing ? "opacity-0" : "opacity-100",
                        )}
                        autoPlay={isActive}
                        muted
                        loop
                        playsInline
                        preload={isActive ? "auto" : "none"}
                        src={it.src}
                        onLoadedData={(e) => {
                          setMissingMap((prev) =>
                            prev[it.id] ? { ...prev, [it.id]: false } : prev,
                          );
                          if (isActive) e.currentTarget.play().catch(() => undefined);
                        }}
                        onCanPlay={(e) => {
                          if (isActive) e.currentTarget.play().catch(() => undefined);
                        }}
                        onError={() =>
                          setMissingMap((prev) =>
                            prev[it.id] ? prev : { ...prev, [it.id]: true },
                          )
                        }
                      />
                    ) : null}

                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-1/3 bg-gradient-to-b from-white/15 to-transparent"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.08),transparent_38%,rgba(5,8,22,0.9)_100%)]"
                    />

                    {isMissing ? (
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[linear-gradient(180deg,rgba(8,12,28,0.94),rgba(5,8,22,0.98))] p-5 text-center">
                        <span className="display-font text-5xl text-white/20">
                          {String(it.slotNumber).padStart(2, "0")}
                        </span>
                        <div>
                          <p className="mono-font text-[10px] uppercase tracking-[0.26em] text-[var(--accent-blue)]">
                            MP4 Slot {String(it.slotNumber).padStart(2, "0")}
                          </p>
                          <p className="mt-2 text-xs leading-6 text-[var(--text-muted)] uppercase">
                            Upload <span className="mono-font text-white">{it.fileName}</span> in
                            MP4 Studio
                          </p>
                        </div>
                      </div>
                    ) : null}

                    <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 pt-12">
                      <div className="min-w-0">
                        <span className="mono-font block text-[10px] uppercase tracking-[0.2em] text-[var(--accent-blue)]">
                          {String(it.slotNumber).padStart(2, "0")} / {String(count).padStart(2, "0")} ·{" "}
                          {it.category}
                        </span>
                        <span className="mt-0.5 block truncate text-sm font-bold uppercase tracking-tight text-white">
                          {it.title}
                        </span>
                      </div>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-white backdrop-blur-md transition",
                          isActive
                            ? "border-[var(--accent-blue)] bg-[var(--accent-blue)]/30"
                            : "border-white/25 bg-white/10",
                        )}
                      >
                        <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                      </span>
                    </div>
                  </button>
                </div>
              );
            })
          : items.map((it, i) => (
              <div
                key={it.title}
                ref={(el) => {
                  cards.current[i] = el;
                }}
                className="absolute left-1/2 top-0 h-full w-[min(15rem,52vw)] -ml-[min(7.5rem,26vw)] will-change-transform"
              >
                <button
                  type="button"
                  aria-label={`${it.title}, ${it.subtitle}`}
                  aria-current={i === active}
                  onClick={() => {
                    if (!didDrag.current) setActive(i);
                  }}
                  className="group relative block size-full overflow-hidden rounded-3xl border border-white/20 text-left shadow-2xl shadow-black/25 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                  style={{
                    background: `radial-gradient(120% 90% at 25% 15%, oklch(0.88 0.13 ${it.hue}), transparent 55%), radial-gradient(100% 80% at 85% 90%, oklch(0.55 0.17 ${it.hue + 40}), transparent 60%), oklch(0.28 0.05 ${it.hue + 20})`,
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-0 opacity-30 mix-blend-overlay [background-image:repeating-linear-gradient(115deg,transparent_0_14px,rgba(255,255,255,.35)_14px_15px)]"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/25 to-transparent"
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent p-5 pt-12 text-white">
                    <span className="block text-lg font-semibold tracking-tight">{it.title}</span>
                    <span className="block text-xs text-white/75">{it.subtitle}</span>
                  </span>
                </button>
              </div>
            ))}
      </div>

      <div className="mt-8 flex items-center justify-center gap-5">
        <button
          type="button"
          aria-label="Previous video"
          onClick={() => setActive((a) => clamp(a - 1))}
          disabled={active === 0}
          data-cursor="link"
          className="grid size-11 place-items-center rounded-full border border-white/25 bg-white/[0.06] text-white outline-none backdrop-blur-md transition-[background-color,border-color,transform,opacity] hover:border-[var(--accent-blue)] hover:bg-[var(--accent-blue)]/25 focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] active:scale-90 disabled:opacity-30"
        >
          <ChevronLeft className="size-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Next video"
          onClick={() => setActive((a) => clamp(a + 1))}
          disabled={active >= count - 1}
          data-cursor="link"
          className="grid size-11 place-items-center rounded-full border border-white/25 bg-white/[0.06] text-white outline-none backdrop-blur-md transition-[background-color,border-color,transform,opacity] hover:border-[var(--accent-blue)] hover:bg-[var(--accent-blue)]/25 focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)] active:scale-90 disabled:opacity-30"
        >
          <ChevronRight className="size-5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

export default PerspectiveGallery;
