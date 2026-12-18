import {
  Component,
  lazy,
  Suspense,
  type ErrorInfo,
  type FormEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Lenis from "lenis";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  Clapperboard,
  Code2,
  Download,
  Eye,
  Film,
  Grid,
  Mail,
  MapPin,
  Megaphone,
  PenTool,
  Phone,
  SearchCheck,
  Share2,
  Sparkles,
  SwatchBook,
  UploadCloud,
  Volume2,
  VolumeX,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  aboutStats,
  aboutTimeline,
  defaultVideoShowcase,
  experiences,
  marqueePrimary,
  marqueeSecondary,
  profile,
  resumeData,
  skills,
  TOTAL_VIDEO_SLOTS,
  type VideoExperienceItem,
} from "./data/portfolio";
import { PrismaBackground, PrismaHero } from "./components/ui/prisma-hero";
import { GlassButton, GlassEffect, GlassFilter } from "./components/ui/liquid-glass";
import { PerspectiveGallery } from "./components/ui/perspective-gallery";
import { TextReveal } from "./components/ui/cascade-text";
import SwarmGate from "./components/intro/SwarmGate";
import SwarmEngine from "./components/intro/SwarmEngine";

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

const VideoStudioModal = lazy(() => import("./components/video/VideoStudioModal"));

const iconMap: Record<string, LucideIcon> = {
  megaphone: Megaphone,
  "pen-tool": PenTool,
  "share-2": Share2,
  "code-2": Code2,
  clapperboard: Clapperboard,
  sparkles: Sparkles,
  "swatch-book": SwatchBook,
  "search-check": SearchCheck,
  "briefcase-business": BriefcaseBusiness,
};

function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

class PortfolioErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || "Unexpected application error" };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Portfolio ErrorBoundary:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#050816] px-6 text-center text-white">
          <div className="max-w-md rounded-3xl border border-white/15 bg-white/5 p-8 backdrop-blur-xl">
            <h2 className="display-font text-2xl text-white">Something went wrong</h2>
            <p className="mt-3 text-sm text-white/70">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-primary mt-6 rounded-full px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em]"
            >
              Reload Portfolio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const handleChange = () => setReduced(mediaQuery.matches);
    handleChange();
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  return reduced;
}

function SectionLabel({ label }: { label: string }) {
  return (
    <div className="section-label mono-font uppercase">
      <span>{label}</span>
      <span className="orange-slash" aria-hidden="true" />
    </div>
  );
}

type MagneticButtonProps = {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  className?: string;
  download?: boolean | string;
  target?: string;
  rel?: string;
  type?: "button" | "submit";
  cursorMode?: "link" | "view";
};

export function MagneticButton({
  children,
  href,
  onClick,
  className,
  download,
  target,
  rel,
  type = "button",
  cursorMode = "link",
}: MagneticButtonProps) {
  const wrapperRef = useRef<HTMLDivElement>(null);

  const handleMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return;
    const rect = wrapper.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = event.clientX - cx;
    const dy = event.clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist < 80) {
      gsap.to(wrapper, {
        x: gsap.utils.clamp(-24, 24, dx * 0.35),
        y: gsap.utils.clamp(-24, 24, dy * 0.35),
        duration: 0.3,
        ease: "power3.out",
      });
    } else {
      gsap.to(wrapper, {
        x: 0,
        y: 0,
        duration: 0.5,
        ease: "elastic.out(1, 0.5)",
      });
    }
  };

  const reset = () => {
    if (!wrapperRef.current) return;
    gsap.to(wrapperRef.current, {
      x: 0,
      y: 0,
      duration: 0.6,
      ease: "elastic.out(1, 0.5)",
    });
  };

  return (
    <div
      ref={wrapperRef}
      className="magnetic-shell relative inline-block will-change-transform"
      onMouseMove={handleMove}
      onMouseLeave={reset}
      data-cursor={cursorMode}
      data-cursor-fill="true"
    >
      <GlassButton
        href={href}
        onClick={onClick}
        download={download}
        target={target}
        rel={rel}
        type={type}
        className={cn(className, "w-full h-full text-center")}
      >
        {children}
      </GlassButton>
    </div>
  );
}

function Cursor({ reducedMotion }: { reducedMotion: boolean }) {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (reducedMotion || !window.matchMedia("(pointer: fine)").matches) return;

    const dot = dotRef.current;
    const ring = ringRef.current;
    const label = labelRef.current;

    if (!dot || !ring || !label) return;

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let ringX = mouseX;
    let ringY = mouseY;
    let frame = 0;

    const setDotX = gsap.quickSetter(dot, "x", "px");
    const setDotY = gsap.quickSetter(dot, "y", "px");
    const setRingX = gsap.quickSetter(ring, "x", "px");
    const setRingY = gsap.quickSetter(ring, "y", "px");

    const setState = (mode: "default" | "view" | "link") => {
      if (mode === "view") {
        label.textContent = "VIEW";
        gsap.to(dot, { scale: 0, opacity: 0, duration: 0.18, overwrite: true });
        gsap.to(label, { opacity: 1, duration: 0.18, overwrite: true });
        gsap.to(ring, {
          width: 60,
          height: 60,
          backgroundColor: "rgba(59,130,246,0.08)",
          borderColor: "rgba(59,130,246,0.4)",
          duration: 0.2,
          overwrite: true,
        });
      } else if (mode === "link") {
        label.textContent = "";
        gsap.to(dot, { scale: 0, opacity: 0, duration: 0.18, overwrite: true });
        gsap.to(label, { opacity: 0, duration: 0.18, overwrite: true });
        gsap.to(ring, {
          width: 80,
          height: 80,
          backgroundColor: "rgba(59,130,246,0.15)",
          borderColor: "rgba(59,130,246,0.35)",
          duration: 0.2,
          overwrite: true,
        });
      } else {
        label.textContent = "";
        gsap.to(dot, { scale: 1, opacity: 1, duration: 0.18, overwrite: true });
        gsap.to(label, { opacity: 0, duration: 0.18, overwrite: true });
        gsap.to(ring, {
          width: 40,
          height: 40,
          backgroundColor: "transparent",
          borderColor: "rgba(255,255,255,0.3)",
          duration: 0.2,
          overwrite: true,
        });
      }
    };

    const handleMove = (event: MouseEvent) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
    };

    const handleOver = (event: Event) => {
      const target =
        event.target instanceof HTMLElement
          ? event.target.closest<HTMLElement>("[data-cursor]")
          : null;
      const mode = target?.dataset.cursor;
      if (mode === "view") setState("view");
      else if (mode === "link") setState("link");
      else setState("default");
    };

    const handleOut = (event: Event) => {
      const related = event instanceof MouseEvent ? event.relatedTarget : null;
      const next =
        related instanceof HTMLElement ? related.closest<HTMLElement>("[data-cursor]") : null;
      if (!next) setState("default");
    };

    const render = () => {
      ringX += (mouseX - ringX) * 0.12;
      ringY += (mouseY - ringY) * 0.12;
      setDotX(mouseX);
      setDotY(mouseY);
      setRingX(ringX);
      setRingY(ringY);
      frame = window.requestAnimationFrame(render);
    };

    document.body.classList.add("cursor-none-desktop");
    window.addEventListener("mousemove", handleMove);
    document.addEventListener("mouseover", handleOver);
    document.addEventListener("mouseout", handleOut);
    render();

    return () => {
      document.body.classList.remove("cursor-none-desktop");
      window.removeEventListener("mousemove", handleMove);
      document.removeEventListener("mouseover", handleOver);
      document.removeEventListener("mouseout", handleOut);
      window.cancelAnimationFrame(frame);
    };
  }, [reducedMotion]);

  if (reducedMotion) return null;

  return (
    <>
      <div
        ref={dotRef}
        className="custom-dot pointer-events-none fixed left-0 top-0 z-[110] hidden md:block"
      />
      <div
        ref={ringRef}
        className="custom-ring pointer-events-none fixed left-0 top-0 z-[109] hidden md:flex"
      >
        <span
          ref={labelRef}
          className="mono-font text-[12px] uppercase tracking-[0.3em] text-white opacity-0"
        />
      </div>
    </>
  );
}

function ScrollProgress() {
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      const progress = scrollable > 0 ? window.scrollY / scrollable : 0;
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${progress})`;
      }
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div className="fixed left-0 top-0 z-[90] h-[2px] w-full bg-white/5">
      <div
        ref={progressRef}
        className="h-full origin-left bg-[linear-gradient(90deg,#3b82f6_0%,#8b5cf6_100%)]"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}

function ParticleField({ reducedMotion }: { reducedMotion: boolean }) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (
      !mount ||
      reducedMotion ||
      !window.matchMedia("(min-width: 768px) and (pointer: fine)").matches
    ) {
      return;
    }

    let destroyed = false;
    let frame = 0;
    let inView = !("IntersectionObserver" in window);
    let resumeAnimation: (() => void) | null = null;
    let resizeHandler: (() => void) | null = null;
    let moveHandler: ((event: MouseEvent) => void) | null = null;
    const observer = "IntersectionObserver" in window
      ? new IntersectionObserver(([entry]) => {
          inView = entry.isIntersecting;
          if (inView) {
            resumeAnimation?.();
          } else {
            window.cancelAnimationFrame(frame);
            frame = 0;
          }
        })
      : null;
    observer?.observe(mount);
    const onVisibilityChange = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(frame);
        frame = 0;
      } else {
        resumeAnimation?.();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    void (async () => {
      const THREE = await import("three");
      if (destroyed || !mountRef.current) return;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(
        70,
        mount.clientWidth / Math.max(mount.clientHeight, 1),
        0.1,
        100,
      );
      camera.position.z = 10;

      const renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      mount.appendChild(renderer.domElement);

      const count = 1600;
      const positions = new Float32Array(count * 3);
      const original = new Float32Array(count * 3);
      const spreadX = 18;
      const spreadY = 12;

      for (let index = 0; index < count; index += 1) {
        const i = index * 3;
        const x = (Math.random() - 0.5) * spreadX;
        const y = (Math.random() - 0.5) * spreadY;
        const z = (Math.random() - 0.5) * 6;
        positions[i] = x;
        positions[i + 1] = y;
        positions[i + 2] = z;
        original[i] = x;
        original[i + 1] = y;
        original[i + 2] = z;
      }

      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const material = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.04,
        transparent: true,
        opacity: 0.4,
        depthWrite: false,
      });
      const points = new THREE.Points(geometry, material);
      scene.add(points);

      const mouse = { x: 999, y: 999 };
      const viewport = { width: 18, height: 12 };

      const updateViewport = () => {
        if (!mountRef.current) return;
        const h = Math.max(mountRef.current.clientHeight, 1);
        camera.aspect = mountRef.current.clientWidth / h;
        camera.updateProjectionMatrix();
        renderer.setSize(mountRef.current.clientWidth, h);
        viewport.height = 2 * Math.tan((camera.fov * Math.PI) / 360) * camera.position.z;
        viewport.width = viewport.height * camera.aspect;
      };

      resizeHandler = updateViewport;
      updateViewport();

      moveHandler = (event: MouseEvent) => {
        if (!mountRef.current) return;
        const rect = mountRef.current.getBoundingClientRect();
        const x = (event.clientX - rect.left) / Math.max(rect.width, 1);
        const y = (event.clientY - rect.top) / Math.max(rect.height, 1);
        mouse.x = (x - 0.5) * viewport.width;
        mouse.y = (0.5 - y) * viewport.height;
      };

      window.addEventListener("resize", updateViewport);
      window.addEventListener("mousemove", moveHandler);

      const animate = (time: number) => {
        frame = 0;
        if (!inView || document.hidden) return;

        const attribute = geometry.getAttribute("position");
        const array = attribute.array as Float32Array;

        for (let index = 0; index < count; index += 1) {
          const i = index * 3;
          const ox = original[i]!;
          const oy = original[i + 1]!;
          const oz = original[i + 2]!;

          let x = ox + Math.sin(time * 0.0003 + index * 0.1) * 0.08;
          let y = oy + Math.cos(time * 0.00027 + index * 0.14) * 0.08;
          const dx = x - mouse.x;
          const dy = y - mouse.y;
          const dist = Math.hypot(dx, dy);
          const radius = 1.8;

          if (dist < radius) {
            const force = ((radius - dist) / radius) * 0.45;
            const safe = dist || 1;
            x += (dx / safe) * force;
            y += (dy / safe) * force;
          }

          array[i] = x;
          array[i + 1] = y;
          array[i + 2] = oz + Math.sin(time * 0.00018 + index * 0.12) * 0.02;
        }

        attribute.needsUpdate = true;
        points.rotation.z = Math.sin(time * 0.00005) * 0.06;
        renderer.render(scene, camera);
        frame = window.requestAnimationFrame(animate);
      };

      resumeAnimation = () => {
        if (inView && !document.hidden && frame === 0) {
          frame = window.requestAnimationFrame(animate);
        }
      };
      resumeAnimation();
    })();

    return () => {
      destroyed = true;
      observer?.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (resizeHandler) window.removeEventListener("resize", resizeHandler);
      if (moveHandler) window.removeEventListener("mousemove", moveHandler);
      window.cancelAnimationFrame(frame);
      if (mount.firstChild) {
        mount.removeChild(mount.firstChild);
      }
    };
  }, [reducedMotion]);

  return <div ref={mountRef} className="absolute inset-0 opacity-80" aria-hidden="true" />;
}

function Navbar({ onOpenStudio }: { onOpenStudio: () => void }) {
  const links = useMemo(
    () => [
      { label: "About", id: "about" },
      { label: "Skills", id: "skills" },
      { label: "Services", id: "services" },
      { label: "Videos", id: "videos" },
      { label: "Contact", id: "contact" },
    ],
    [],
  );

  const scrollToId = (id: string) => {
    gsap.to(window, {
      duration: 1.2,
      ease: "expo.inOut",
      scrollTo: { y: `#${id}`, offsetY: 24 },
    });
  };

  return (
    <header className="fixed inset-x-0 top-4 z-50 px-4 md:px-6">
      <div className="mx-auto flex max-w-7xl items-center justify-between rounded-full border border-[var(--border)] bg-transparent px-4 py-3 md:px-6">
        <GlassEffect as="div" className="absolute inset-0 z-[-1] rounded-full">
          {null}
        </GlassEffect>
        <button
          type="button"
          aria-label="Go to Shiyan Sab home page"
          className="relative z-10 display-font flex items-center gap-3 text-left text-sm font-semibold uppercase tracking-[0.28em] text-[var(--text-primary)]"
          onClick={() => scrollToId("home")}
          data-cursor="link"
          data-cursor-fill="true"
        >
          <span className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-white/60 bg-white">
            <GlassEffect as="div" className="absolute inset-0 z-[-1] rounded-full">
              {null}
            </GlassEffect>
            <img
              src={profile.photo}
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-[50%_32%]"
            />
          </span>
          <span className="hidden md:block">Shiyan Sab</span>
        </button>
        <div className="flex items-center gap-5">
          <nav className="hidden items-center gap-5 md:flex">
            {links.map((link) => (
              <TextReveal
                key={link.id}
                as="button"
                text={link.label.toUpperCase()}
                onClick={() => scrollToId(link.id)}
                className="text-sm font-bold text-[var(--text-muted)] hover:text-[var(--text-primary)] uppercase"
                hoverColor="var(--text-primary)"
              />
            ))}
          </nav>
          <button
            type="button"
            onClick={onOpenStudio}
            data-cursor="link"
            className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-white/90 transition hover:border-[var(--accent-blue)] hover:bg-[var(--accent-blue)]/20"
          >
            <UploadCloud className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
            <span className="hidden sm:inline">MP4 Studio</span>
          </button>
        </div>
      </div>
    </header>
  );
}

function HeroSection({ reducedMotion }: { reducedMotion: boolean }) {
  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-0 z-0 opacity-25">
        <ParticleField reducedMotion={reducedMotion} />
      </div>
      <div className="relative z-10">
        <PrismaHero />
      </div>
    </div>
  );
}

function ResumeSection() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  return (
    <section className="section-shell section-transition-veil relative py-20 md:py-28">
      <div className="resume-card-panel relative overflow-hidden rounded-[32px] border border-[var(--border)] bg-transparent p-6 shadow-xl md:p-10">
        <GlassEffect as="div" className="absolute inset-0 z-[-1] rounded-[32px]">
          {null}
        </GlassEffect>
        <div className="absolute right-0 top-0 h-40 w-40 bg-[radial-gradient(circle,var(--glow-blue),transparent_60%)]" />
        <div className="relative z-10 grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
          <div>
            <SectionLabel label="Resume / Highlight" />
            <div className="mt-6 flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/60 bg-white">
                <img
                  src={profile.photo}
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-cover object-[50%_32%]"
                />
              </div>
              <div>
                <h2 className="display-font text-3xl text-[var(--text-primary)] md:text-4xl uppercase">
                  {resumeData.name}
                </h2>
                <p className="mt-2 text-sm uppercase tracking-[0.24em] text-[var(--text-muted)]">
                  Digital Marketing · Content Creation · Visual Production
                </p>
              </div>
            </div>
            <p className="mt-6 max-w-xl break-words text-base leading-8 text-[var(--text-muted)] uppercase">
              Digital Marketing &amp; Content Creation Professional with 11 Months of Combined Experience across Zephyr Technologies, Clipzo, and freelance visual production.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <MagneticButton
                href="/shiyan-sab-resume.pdf"
                download="Ahammad_Shiyan_Sab_Resume.pdf"
                className="btn-primary rounded-full px-6 py-3 text-sm font-medium text-white"
              >
                <Download className="h-4 w-4" />
                <TextReveal text="Download PDF" as="span" hoverColor="white" />
              </MagneticButton>
              <MagneticButton
                className="btn-ghost rounded-full px-6 py-3 text-sm font-medium text-[var(--text-primary)]"
                onClick={() => setOpen(true)}
              >
                <Eye className="h-4 w-4" />
                <TextReveal text="View Full Resume" as="span" hoverColor="white" />
              </MagneticButton>
            </div>
          </div>

          <div className="resume-preview relative rounded-[28px] border border-[var(--border)] bg-transparent p-5 md:p-6">
            <GlassEffect as="div" className="absolute inset-0 z-[-1] rounded-[28px]">
              {null}
            </GlassEffect>
            <div className="relative z-10 flex items-center justify-between border-b border-[var(--border)] pb-4">
              <div>
                <p className="mono-font text-xs uppercase tracking-[0.28em] text-[var(--accent-blue)]">
                  Summary · Experience · Projects · Certifications
                </p>
                <p className="mt-2 text-sm text-[var(--text-muted)]">Signature resume preview</p>
              </div>
              <span className="orange-slash small" aria-hidden="true" />
            </div>
            <div className="relative mt-5 h-[220px] overflow-hidden rounded-[22px] border border-[var(--border)] bg-transparent p-5">
              <GlassEffect as="div" className="absolute inset-0 z-[-1] rounded-[22px]">
                {null}
              </GlassEffect>
              <div className="relative z-10 space-y-4 blur-[1.4px] saturate-75">
                <div>
                  <h3 className="text-xl font-medium text-[var(--text-primary)]">Professional Summary</h3>
                  <p className="mt-2 max-w-full break-words line-clamp-3 text-sm leading-7 text-[var(--text-muted)]">
                    {resumeData.summary}
                  </p>
                </div>
                <div>
                  <h4 className="mono-font text-xs uppercase tracking-[0.28em] text-[var(--accent-blue)]">
                    Key Skills
                  </h4>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {resumeData.skills.slice(0, 7).map((skill) => (
                      <span
                        key={skill}
                        className="rounded-full border border-[var(--border)] px-3 py-1 text-xs text-[var(--text-secondary)]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-[linear-gradient(180deg,transparent,var(--background))]" />
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div
            data-no-swarm
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[95] flex items-start justify-center overflow-y-auto bg-black/92 px-3 py-6 md:px-6 md:py-10"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <motion.div
              className="relative w-full max-w-4xl rounded-[28px] border border-white/15 bg-[#070b1d]/95 p-4 shadow-2xl md:p-6"
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 50, opacity: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="mb-4 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <p className="mono-font text-xs uppercase tracking-[0.28em] text-[var(--accent-blue)]">
                    Official Resume · 1 Page
                  </p>
                  <h3 className="display-font mt-1 text-2xl text-white md:text-3xl">
                    {resumeData.name}
                  </h3>
                </div>
                <div className="flex items-center gap-3">
                  <MagneticButton
                    href="/shiyan-sab-resume.pdf"
                    download="Ahammad_Shiyan_Sab_Resume.pdf"
                    className="btn-primary rounded-full px-5 py-2.5 text-sm font-medium text-white"
                  >
                    <Download className="h-4 w-4" />
                    <TextReveal text="Download PDF" as="span" hoverColor="white" />
                  </MagneticButton>
                  <button
                    type="button"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white transition hover:border-white/30"
                    onClick={() => setOpen(false)}
                    data-cursor="link"
                    data-cursor-fill="true"
                    aria-label="Close resume"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              <div
                data-preserve-case
                style={{ textTransform: "none" }}
                className="mx-auto min-w-0 max-w-full overflow-x-hidden rounded-2xl bg-white px-4 py-8 text-[#111827] shadow-xl [&_*]:normal-case [&_*]:tracking-normal sm:px-6 md:px-12 md:py-10"
              >
                {/* Exact Resume Sheet Header */}
                <div className="text-center">
                  <h4 className="text-2xl font-extrabold uppercase tracking-wide text-black md:text-[28px]">
                    AHAMMAD SHIYAN SAB
                  </h4>
                  <p className="mt-1.5 text-xs text-[#1f2937] sm:text-[13px]">
                    {resumeData.location} | {resumeData.phone} | {resumeData.email}
                  </p>
                  <p className="mt-0.5 text-xs text-[#1f2937] sm:text-[13px]">
                    LinkedIn: {resumeData.links.linkedinLabel} | GitHub: {resumeData.links.githubLabel} | Portfolio: {resumeData.links.portfolioLabel}
                  </p>
                </div>

                {/* Professional Summary */}
                <div className="mt-5">
                  <h5 className="border-b border-black pb-0.5 text-xs font-bold uppercase tracking-wide text-black sm:text-[13px]">
                    PROFESSIONAL SUMMARY
                  </h5>
                  <p className="mt-2 max-w-full break-words text-xs leading-5 text-[#111827] sm:text-[13px]">
                    {resumeData.summary}
                  </p>
                </div>

                {/* Key Skills */}
                <div className="mt-4">
                  <h5 className="border-b border-black pb-0.5 text-xs font-bold uppercase tracking-wide text-black sm:text-[13px]">
                    KEY SKILLS
                  </h5>
                  <div className="mt-2 space-y-1 text-xs leading-5 text-[#111827] sm:text-[13px]">
                    {resumeData.skillGroups.map((group) => (
                      <p key={group.label}>
                        <strong className="font-bold text-black">{group.label}:</strong> {group.items}
                      </p>
                    ))}
                  </div>
                </div>

                {/* Experience */}
                <div className="mt-4">
                  <h5 className="border-b border-black pb-0.5 text-xs font-bold uppercase tracking-wide text-black sm:text-[13px]">
                    EXPERIENCE
                  </h5>
                  <div className="mt-2 space-y-3 text-xs leading-5 text-[#111827] sm:text-[13px]">
                    {resumeData.experience.map((exp) => (
                      <div key={exp.role}>
                        <p className="font-bold text-black">{exp.role}</p>
                        <p className="italic text-[#374151]">{exp.organization}</p>
                        <ul className="mt-0.5 list-disc space-y-0.5 pl-5">
                          {exp.bullets.map((bullet) => (
                            <li key={bullet}>{bullet}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Education */}
                <div className="mt-4">
                  <h5 className="border-b border-black pb-0.5 text-xs font-bold uppercase tracking-wide text-black sm:text-[13px]">
                    EDUCATION
                  </h5>
                  <div className="mt-2 space-y-3 text-xs leading-5 text-[#111827] sm:text-[13px]">
                    {resumeData.education.map((edu) => (
                      <div key={edu.degree}>
                        <p className="font-bold text-black">{edu.degree}</p>
                        {edu.institution ? (
                          <p className="italic text-[#374151]">{edu.institution}</p>
                        ) : null}
                        <ul className="mt-0.5 list-disc space-y-0.5 pl-5">
                          {edu.bullets.map((bullet) => (
                            <li key={bullet}>{bullet}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Projects */}
                <div className="mt-4">
                  <h5 className="border-b border-black pb-0.5 text-xs font-bold uppercase tracking-wide text-black sm:text-[13px]">
                    PROJECTS
                  </h5>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 text-[#111827] sm:text-[13px]">
                    {resumeData.projects.map((proj) => (
                      <li key={proj.name}>
                        <strong className="font-bold text-black">{proj.name}</strong> – {proj.bullets[0]}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Certifications */}
                <div className="mt-4">
                  <h5 className="border-b border-black pb-0.5 text-xs font-bold uppercase tracking-wide text-black sm:text-[13px]">
                    CERTIFICATIONS
                  </h5>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 text-[#111827] sm:text-[13px]">
                    {resumeData.certifications.map((cert) => (
                      <li key={cert.name}>
                        <strong className="font-bold text-black">{cert.name}</strong> – {cert.detail}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Awards & Activities */}
                <div className="mt-4">
                  <h5 className="border-b border-black pb-0.5 text-xs font-bold uppercase tracking-wide text-black sm:text-[13px]">
                    AWARDS &amp; ACTIVITIES
                  </h5>
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 text-[#111827] sm:text-[13px]">
                    {resumeData.awards.map((award) => (
                      <li key={award.detail}>
                        {award.label ? (
                          <>
                            <strong className="font-bold text-black">{award.label}</strong> –{" "}
                          </>
                        ) : null}
                        {award.detail}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Languages */}
                <div className="mt-4">
                  <h5 className="border-b border-black pb-0.5 text-xs font-bold uppercase tracking-wide text-black sm:text-[13px]">
                    LANGUAGES
                  </h5>
                  <p className="mt-1.5 text-xs text-[#111827] sm:text-[13px]">
                    {resumeData.languages.join(" | ")}
                  </p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </section>
  );
}

function AboutSection({ reducedMotion }: { reducedMotion: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const counterRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useLayoutEffect(() => {
    if (reducedMotion || !sectionRef.current || !pathRef.current) return;

    const ctx = gsap.context(() => {
      const path = pathRef.current;
      if (!path) return;
      const length = path.getTotalLength();
      gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
      gsap.to(path, {
        strokeDashoffset: 0,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top 70%",
          end: "bottom 30%",
          scrub: 1,
        },
      });

      counterRefs.current.forEach((element, index) => {
        const item = aboutStats[index];
        if (!element || !item) return;
        const state = { value: 0 };
        gsap.to(state, {
          value: item.value,
          duration: 1.5,
          ease: "power2.out",
          snap: { value: 1 },
          scrollTrigger: { trigger: element, start: "top 85%", once: true },
          onUpdate: () => {
            element.textContent = `${Math.ceil(state.value)}${item.suffix}`;
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="section-shell about-section section-transition-veil py-20 md:py-28"
    >
      <div className="grid gap-14 lg:grid-cols-[0.42fr_0.58fr] lg:items-start">
        <div>
          <SectionLabel label="01 / About" />
          <h2 className="display-font gradient-heading mt-6 text-[length:var(--text-xl)] leading-[0.95] tracking-[-0.03em] uppercase">
            Crafting Digital <br /> Narratives That <br /> Convert
          </h2>
          <p className="mt-6 max-w-xl text-base leading-8 text-[var(--text-muted)] uppercase">
            I’m building my career at the intersection of marketing, technology, and storytelling. My focus is simple: understand the audience deeply, shape the right message, and translate ideas into digital experiences that feel polished, strategic, and measurable.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {aboutStats.map((stat, index) => (
              <div
                key={stat.label}
                className="relative rounded-[24px] border border-[var(--border)] bg-transparent p-5"
              >
                <GlassEffect as="div" className="absolute inset-0 z-[-1] rounded-[24px]">
                  {null}
                </GlassEffect>
                <div className="relative z-10">
                  <span className="orange-slash small mb-4" aria-hidden="true" />
                  <div
                    ref={(element) => {
                      counterRefs.current[index] = element;
                    }}
                    className="display-font text-4xl text-[var(--text-primary)]"
                  >
                    {stat.value}
                    {stat.suffix}
                  </div>
                  <p className="mt-2 text-sm text-[var(--text-muted)]">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative rounded-[32px] border border-[var(--border)] bg-transparent p-6 md:p-8">
          <GlassEffect as="div" className="absolute inset-0 z-[-1] rounded-[32px]">
            {null}
          </GlassEffect>
          <div className="absolute left-[23px] top-8 z-10 hidden h-[calc(100%-4rem)] w-6 md:block">
            <svg className="h-full w-full" viewBox="0 0 24 420" fill="none" preserveAspectRatio="none">
              <path
                ref={pathRef}
                className="timeline-line"
                d="M12 0V420"
                stroke="var(--accent-blue)"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="relative z-10 space-y-8 md:pl-10">
            {aboutTimeline.map((item) => (
              <div
                key={`${item.year}-${item.title}`}
                className="relative rounded-[24px] border border-[var(--border)] bg-transparent p-5"
              >
                <GlassEffect as="div" className="absolute inset-0 z-[-1] rounded-[24px]">
                  {null}
                </GlassEffect>
                <div className="absolute -left-[3.1rem] top-6 hidden h-4 w-4 rounded-full border-4 border-[#0b1229] bg-[var(--accent-blue)] md:block" />
                <div className="relative z-10">
                  <p className="mono-font text-xs uppercase tracking-[0.26em] text-[var(--accent-blue)]">
                    {item.year}
                  </p>
                  <h3 className="mt-3 text-lg font-black uppercase text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-7 text-[var(--text-muted)] uppercase">
                    {item.subtitle}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function SkillCard({ title, tags, percentage, icon }: (typeof skills)[number]) {
  const cardRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const Icon = iconMap[icon] ?? Sparkles;

  const handleMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    const glow = glowRef.current;
    if (!card || !glow) return;

    const { left, top, width, height } = card.getBoundingClientRect();
    const x = (event.clientX - left) / width - 0.5;
    const y = (event.clientY - top) / height - 0.5;

    gsap.to(card, {
      rotationY: x * 15,
      rotationX: -y * 15,
      transformPerspective: 800,
      duration: 0.4,
      ease: "power2.out",
    });

    gsap.to(glow, {
      x: `${x * 80}px`,
      y: `${y * 80}px`,
      opacity: 0.6,
      duration: 0.3,
      ease: "power2.out",
    });
  };

  const reset = () => {
    if (cardRef.current) {
      gsap.to(cardRef.current, {
        rotationY: 0,
        rotationX: 0,
        duration: 0.6,
        ease: "elastic.out(1,0.5)",
      });
    }
    if (glowRef.current) {
      gsap.to(glowRef.current, { opacity: 0, duration: 0.3 });
    }
  };

  return (
    <div
      ref={cardRef}
      className="skill-card group relative h-full overflow-hidden rounded-[28px] border border-[var(--border)] bg-transparent p-6"
      onMouseMove={handleMove}
      onMouseLeave={reset}
    >
      <GlassEffect as="div" className="absolute inset-0 z-[-1] rounded-[28px]">
        {null}
      </GlassEffect>
      <div
        ref={glowRef}
        className="pointer-events-none absolute left-1/2 top-1/2 h-32 w-32 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,var(--glow-blue),transparent_70%)] opacity-0"
      />
      <div className="relative z-10 flex h-full flex-col">
        <div className="flex items-center justify-between">
          <Icon className="h-6 w-6 text-[var(--accent-blue)]" />
          <span className="mono-font text-[11px] tracking-[0.28em] text-[var(--accent-blue)] opacity-70">
            0{skills.findIndex((s) => s.title === title) + 1}
          </span>
        </div>
        <h3 className="display-font mt-6 text-2xl text-[var(--text-primary)] uppercase">{title}</h3>
        <p className="mono-font mt-3 text-[12px] leading-6 text-[var(--text-muted)] uppercase">
          {tags.join(" · ")}
        </p>
        <div className="mt-auto pt-10">
          <div className="flex items-center gap-3">
            <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-[var(--border)]">
              <div
                className="skill-progress-fill h-full rounded-full bg-[linear-gradient(90deg,var(--accent-blue)_0%,var(--accent-purple)_60%,var(--accent-gold)_100%)]"
                data-width={`${percentage}%`}
                style={{ width: `${percentage}%` }}
              />
            </div>
            <span className="mono-font text-sm text-[var(--text-primary)]">{percentage}%</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SkillsSection({ reducedMotion }: { reducedMotion: boolean }) {
  const sectionRef = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    if (reducedMotion || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from(".skill-card", {
        opacity: 0,
        y: 44,
        stagger: 0.06,
        duration: 0.75,
        ease: "power3.out",
        scrollTrigger: { trigger: sectionRef.current, start: "top 78%", once: true },
      });

      gsap.utils.toArray<HTMLElement>(".skill-progress-fill").forEach((fill) => {
        const targetWidth = fill.dataset.width ?? "0%";
        gsap.fromTo(
          fill,
          { width: "0%" },
          {
            width: targetWidth,
            duration: 1.1,
            ease: "power3.out",
            scrollTrigger: { trigger: fill, start: "top 92%", once: true },
          },
        );
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  return (
    <section
      id="skills"
      ref={sectionRef}
      className="section-shell skills-section section-transition-veil py-20 md:py-28"
    >
      <SectionLabel label="02 / Skills" />
      <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <h2 className="display-font gradient-heading text-[length:var(--text-xl)] leading-[0.96] tracking-[-0.03em] uppercase">
          What I Do Best
        </h2>
        <p className="max-w-xl text-sm leading-7 text-[var(--text-muted)] uppercase">
          A hybrid toolkit shaped by performance thinking, visual storytelling, and the ability to move from insight to execution across digital platforms.
        </p>
      </div>
      <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[repeat(3,1fr)]">
        {skills.map((skill, index) => {
          const isLarge = index % 5 === 0;
          const isTall = index % 7 === 3;
          return (
            <div
              key={skill.title}
              className={cn(isLarge ? "sm:col-span-2" : "", isTall ? "sm:row-span-1" : "")}
            >
              <SkillCard {...skill} />
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ServicesSection() {
  return (
    <section id="services" className="section-shell section-transition-veil py-20 md:py-28">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div>
          <SectionLabel label="03 / Services" />
          <h2 className="display-font gradient-heading mt-6 text-[length:var(--text-xl)] leading-[0.96] tracking-[-0.03em] uppercase">
            Explore All Six Pages
          </h2>
        </div>
      </div>

      <div id="catalog-pages" className="mt-12 scroll-mt-24">
        <div className="mb-6">
          <p className="mono-font text-[11px] uppercase tracking-[0.24em] text-[var(--accent-blue)]">Catalog Preview</p>
          <p className="mt-2 text-sm leading-7 text-[var(--text-muted)]">
            Each page is shown in full so you can read the service details and pricing.
          </p>
        </div>
        <div className="space-y-6">
          {[1, 2, 3, 4, 5, 6].map((page) => (
            <article
              key={page}
              className="overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-3 md:p-5"
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <p className="mono-font text-[11px] uppercase tracking-[0.2em] text-[var(--accent-blue)]">
                  Catalog Page {page}
                </p>
                <span className="text-xs text-[var(--text-muted)]">{page} / 6</span>
              </div>
              <a
                href={`/catalog/page-${page}.jpg`}
                target="_blank"
                rel="noreferrer"
                aria-label={`Open full-size catalog page ${page}`}
                className="block overflow-hidden rounded-[20px] bg-white"
              >
                <img
                  src={`/catalog/page-${page}.jpg`}
                  alt={`Page ${page} of 6 in the Shiyan Sab service and pricing catalog`}
                  className="h-auto w-full object-contain"
                  loading="lazy"
                  decoding="async"
                />
              </a>
            </article>
          ))}
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-2">
          <div className="rounded-[24px] border border-[var(--border)] bg-[#050816]/95 p-6 backdrop-blur-md">
            <h3 className="display-font text-xl text-[var(--text-primary)]">Customization & Additional Charges</h3>
            <p className="mt-3 text-sm leading-7 text-[var(--text-muted)]">
              Any customization, special request, additional feature, design change or modification is charged additionally. Extra requirements are quoted separately based on project complexity.
            </p>
          </div>
          <div className="rounded-[24px] border border-[var(--border)] bg-[#050816]/95 p-6 backdrop-blur-md">
            <h3 className="display-font text-xl text-[var(--text-primary)]">Revisions</h3>
            <p className="mt-3 text-sm leading-7 text-[var(--text-muted)]">
              Changes beyond the originally agreed requirements are treated as additional work and charged separately. All prices are listed in INR.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-5 rounded-[28px] border border-[var(--border)] bg-[#050816]/95 p-6 backdrop-blur-md md:flex-row md:items-center md:justify-between md:p-8">
          <div>
            <h3 className="display-font text-xl text-[var(--text-primary)] md:text-2xl">Take the catalog with you</h3>
            <p className="mt-2 text-sm leading-7 text-[var(--text-muted)]">
              Download the complete six-page catalog to save or share.
            </p>
          </div>
          <MagneticButton
            href="/Shiyan_Sab_Service_Catalog_Revised.pdf"
            download="Shiyan_Sab_Service_Catalog_Revised.pdf"
            className="btn-primary shrink-0 rounded-full px-5 py-3 text-sm font-medium text-white"
          >
            <Download className="h-4 w-4" />
            <TextReveal text="Download Full Catalog" as="span" hoverColor="white" />
          </MagneticButton>
        </div>
      </div>
    </section>
  );
}

function ExperienceSection({ reducedMotion }: { reducedMotion: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const stage = stageRef.current;
    const heading = headingRef.current;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    if (reducedMotion || !stage || !heading || !viewport || !track) return;

    const media = gsap.matchMedia();
    media.add("(min-width: 900px) and (prefers-reduced-motion: no-preference)", () => {
      stage.classList.add("is-scroll-driven");
      gsap.set(heading, {
        left: "50%",
        top: "50%",
        xPercent: -50,
        yPercent: -50,
        width: "min(80%, 42rem)",
      });
      gsap.set(viewport, { autoAlpha: 0, x: 80 });
      gsap.set(track, { x: 0 });

      const getOverflow = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: stage,
          start: "top top",
          end: () => `+=${window.innerHeight + getOverflow() / 0.68}`,
          scrub: 1,
          pin: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
        },
      });

      timeline
        .to(heading, { left: "0%", xPercent: 0, width: "30%", duration: 0.32, ease: "none" }, 0)
        .to(viewport, { autoAlpha: 1, x: 0, duration: 0.28, ease: "none" }, 0.08)
        .to(track, { x: () => -getOverflow(), duration: 0.68, ease: "none" }, 0.32);

      return () => stage.classList.remove("is-scroll-driven");
    });
    media.add("(max-width: 899px) and (prefers-reduced-motion: no-preference)", () => {
      gsap.from(".exp-card", {
        opacity: 0,
        y: 28,
        duration: 0.65,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: stage,
          start: "top 82%",
          once: true,
        },
      });
    });

    return () => media.revert();
  }, [reducedMotion]);

  return (
    <section
      id="experience"
      className="section-shell experience-section relative py-20 md:py-28"
    >
      <div ref={stageRef} className="experience-stage">
        <div ref={headingRef} className="experience-heading mb-10">
          <SectionLabel label="04 / Experience" />
          <h2 className="display-font gradient-heading mt-5 text-[length:var(--text-xl)] leading-[0.96] tracking-[-0.03em] uppercase">
            Journey So Far
          </h2>
        </div>
        <div ref={viewportRef} className="experience-track-viewport">
          <div ref={trackRef} className="experience-track grid gap-6 md:grid-cols-2">
            {experiences.map((item, index) => (
              <article
                key={item.title}
                className="exp-card relative flex min-h-[270px] flex-col justify-between rounded-[32px] border border-white/14 bg-[linear-gradient(155deg,rgba(255,255,255,0.08),rgba(11,18,41,0.72))] p-6 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)] backdrop-blur-md transition-[border-color,transform] duration-300 hover:-translate-y-1 hover:border-[var(--accent-blue)]/45 md:p-9"
              >
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-4">
                    <span className="mono-font text-xs uppercase tracking-[0.28em] text-[var(--accent-blue)]">
                      {item.year}
                    </span>
                    <span className="text-sm text-[var(--text-faint)]">0{index + 1}</span>
                  </div>
                  <h3 className="display-font mt-6 text-2xl text-[var(--text-primary)] uppercase md:text-3xl">
                    {item.title}
                  </h3>
                  <p className="mt-3 text-base text-[var(--text-secondary)] uppercase md:text-lg">
                    {item.subtitle}
                  </p>
                </div>
                <p className="relative z-10 mt-6 text-sm leading-7 text-[var(--text-muted)] uppercase md:text-base md:leading-8">
                  {item.description}
                </p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function LazyReelPreview({ src }: { src: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (!("IntersectionObserver" in window)) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting && entry.intersectionRatio >= 0.5),
      { threshold: 0.5 },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (isVisible) {
      video.play().catch(() => undefined);
    } else {
      video.pause();
    }
  }, [isVisible]);

  return (
    <video
      ref={videoRef}
      src={isVisible ? src : undefined}
      muted
      loop
      playsInline
      preload="none"
      className="h-full w-full object-contain"
    />
  );
}

function VideoExperienceSection({
  videos,
  onOpenStudio,
}: {
  reducedMotion?: boolean;
  videos: VideoExperienceItem[];
  onOpenStudio: () => void;
}) {
  const [activeVideo, setActiveVideo] = useState<VideoExperienceItem | null>(null);
  const [mutedModal, setMutedModal] = useState(false);
  const [gridOpen, setGridOpen] = useState(false);

  useEffect(() => {
    if (!activeVideo && !gridOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [activeVideo, gridOpen]);

  const activeIndex = activeVideo
    ? videos.findIndex((v) => v.id === activeVideo.id)
    : -1;

  const stepActive = (delta: number) => {
    if (activeIndex < 0) return;
    const nextIdx = (activeIndex + delta + videos.length) % videos.length;
    setActiveVideo(videos[nextIdx] ?? null);
  };

  return (
    <section
      id="videos"
      className="video-experience-section relative z-20 overflow-hidden bg-[rgba(12,19,44,0.16)] py-20 backdrop-blur-[2px] md:py-24"
    >
      <div className="section-shell">
        <SectionLabel label="05 / Video Experience" />
        <div className="mt-3 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="display-font gradient-heading text-[length:var(--text-xl)] leading-[0.96] tracking-[-0.03em] uppercase">
              Visual Stories in Motion
            </h2>
            <p className="mt-2 max-w-2xl text-xs leading-6 text-[var(--text-muted)] uppercase md:text-sm">
              Click or drag any reel to center it, scrub with arrows, and press the center video to watch fullscreen.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-full border border-white/12 bg-white/[0.04] px-4 py-2 backdrop-blur-md">
              <p className="mono-font text-[10px] uppercase tracking-[0.22em] text-[var(--text-muted)] md:text-[11px]">
                {videos.length} MP4 videos · load as needed
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGridOpen(true)}
              data-cursor="link"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition hover:border-[var(--accent-blue)]"
            >
              <Grid className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
              All {videos.length} Grid
            </button>
            <button
              type="button"
              onClick={onOpenStudio}
              data-cursor="link"
              className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-blue)]/40 bg-[var(--accent-blue)]/15 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-[var(--accent-blue)]/25"
            >
              <Film className="h-3.5 w-3.5" />
              Post MP4s
            </button>
          </div>
        </div>
      </div>

      <div className="relative mt-4 w-full">
        <PerspectiveGallery
          title="Visual Stories in Motion"
          reels={videos}
          onSelectReel={setActiveVideo}
          showHeader={false}
        />
      </div>

      {/* All 31 MP4 Grid Lightbox */}
      {createPortal(
        <AnimatePresence>
        {gridOpen ? (
          <motion.div
            data-no-swarm
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[97] flex h-dvh flex-col overflow-hidden bg-[#040713]/95 p-4 backdrop-blur-xl md:p-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="mx-auto flex w-full max-w-7xl flex-col items-stretch justify-between gap-4 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
              <div>
                <p className="mono-font text-xs uppercase tracking-[0.28em] text-[var(--accent-blue)]">
                  {TOTAL_VIDEO_SLOTS} MP4 Showcase Database
                </p>
                <h3 className="display-font mt-1 text-2xl text-white md:text-3xl">
                  All {videos.length} Continuous MP4 Reels
                </h3>
              </div>
              <div className="flex items-center justify-between gap-3 sm:justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setGridOpen(false);
                    onOpenStudio();
                  }}
                  className="btn-primary rounded-full px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.18em]"
                >
                  Upload / Manage MP4s
                </button>
                <button
                  type="button"
                  onClick={() => setGridOpen(false)}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white hover:border-white/30"
                  aria-label="Close 31 MP4 grid"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="mx-auto mt-6 grid min-h-0 w-full max-w-7xl flex-1 grid-cols-2 auto-rows-max content-start gap-4 overflow-y-auto overscroll-contain pr-1 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {videos.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    setGridOpen(false);
                    setActiveVideo(v);
                  }}
                  className="group relative aspect-[9/16] overflow-hidden rounded-2xl border border-white/12 bg-black text-left transition hover:border-[var(--accent-blue)]"
                >
                  <LazyReelPreview src={v.src} />
                  <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_50%,rgba(5,8,22,0.88)_100%)]" />
                  <div className="absolute bottom-2.5 left-3 right-3">
                    <span className="mono-font text-[10px] uppercase tracking-[0.2em] text-[var(--accent-blue)]">
                      {String(v.slotNumber).padStart(2, "0")} · {v.category}
                    </span>
                    <p className="truncate text-xs font-bold uppercase text-white">{v.title}</p>
                  </div>
                </button>
              ))}
            </div>
          </motion.div>
        ) : null}
        </AnimatePresence>,
        document.body,
      )}

      {/* Single Fullscreen MP4 Player Modal */}
      {createPortal(
        <AnimatePresence>
        {activeVideo ? (
          <motion.div
            data-no-swarm
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[98] flex items-center justify-center bg-[#03050f]/92 p-4 backdrop-blur-xl"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="relative flex w-full max-w-3xl flex-col items-center gap-4">
              <div className="flex w-full items-center justify-between">
                <div>
                  <span className="mono-font text-xs uppercase tracking-[0.24em] text-[var(--accent-blue)]">
                    Slot {String(activeVideo.slotNumber).padStart(2, "0")} · {activeVideo.category}
                  </span>
                  <h3 className="display-font text-2xl text-white uppercase">{activeVideo.title}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setMutedModal((m) => !m)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white hover:border-white/30"
                    aria-label="Toggle sound"
                  >
                    {mutedModal ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveVideo(null)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white hover:border-white/30"
                    aria-label="Close player"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="relative flex w-full items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => stepActive(-1)}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white hover:border-[var(--accent-blue)]"
                  aria-label="Previous video"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <div className="aspect-[9/16] max-h-[72vh] w-full max-w-sm overflow-hidden rounded-3xl border border-white/15 bg-black shadow-2xl">
                  <video
                    key={activeVideo.src}
                    src={activeVideo.src}
                    autoPlay
                    loop
                    muted={mutedModal}
                    controls
                    playsInline
                    className="h-full w-full object-contain"
                  >
                    <source src={activeVideo.src} type="video/mp4" />
                  </video>
                </div>
                <button
                  type="button"
                  onClick={() => stepActive(1)}
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white hover:border-[var(--accent-blue)]"
                  aria-label="Next video"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
            </div>
          </motion.div>
        ) : null}
        </AnimatePresence>,
        document.body,
      )}
    </section>
  );
}

function MarqueeRow({ items, reverse = false }: { items: string[]; reverse?: boolean }) {
  const trackItems = [...items, ...items];

  return (
    <div className="marquee-row">
      <div className={cn("marquee-inner", reverse ? "marquee-right" : "marquee-left")}>
        {trackItems.map((item, index) => (
          <span
            key={`${item}-${index}`}
            data-build="text"
            data-build-text={item}
            className={cn(
              "display-font text-[32px] font-medium md:text-[40px]",
              index % 2 === 0 ? "text-white" : "text-[var(--accent-orange)]",
            )}
          >
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

function MarqueeSection() {
  return (
    <section className="overflow-hidden border-y border-white/8 py-10 md:py-14">
      <MarqueeRow items={marqueePrimary} />
      <div className="my-6" />
      <MarqueeRow items={marqueeSecondary} reverse />
    </section>
  );
}

function ContactSection() {
  const buttonRef = useRef<HTMLDivElement>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "Brand Strategy",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMsg("");
    setSubmitting(true);

    try {
      const { submitPortfolioInquiry } = await import("./lib/video-store");
      await submitPortfolioInquiry({
        clientName: formData.name,
        clientEmail: formData.email,
        subject: formData.subject,
        message: formData.message,
      });

      if (buttonRef.current) {
        gsap.to(buttonRef.current, {
          scale: 0.96,
          duration: 0.25,
          yoyo: true,
          repeat: 1,
          ease: "power2.out",
        });
      }

      setSuccess(true);
      setFormData({ name: "", email: "", subject: "Brand Strategy", message: "" });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not send inquiry. Please email directly.");
    } finally {
      setSubmitting(false);
    }
  };

  const socialLinks = [
    {
      label: "LinkedIn",
      href: profile.linkedin,
      svg: (
        <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true">
          <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
        </svg>
      ),
    },
    {
      label: "Instagram",
      href: profile.instagram,
      svg: (
        <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true">
          <path d="M7.8 2H16.2C19.4 2 22 4.6 22 7.8V16.2A5.8 5.8 0 0 1 16.2 22H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2M7.6 4A3.6 3.6 0 0 0 4 7.6V16.4C4 18.39 5.61 20 7.6 20H16.4A3.6 3.6 0 0 0 20 16.4V7.6C20 5.61 18.39 4 16.4 4H7.6M17.25 5.5A1.25 1.25 0 0 1 18.5 6.75A1.25 1.25 0 0 1 17.25 8A1.25 1.25 0 0 1 16 6.75A1.25 1.25 0 0 1 17.25 5.5M12 7A5 5 0 0 1 17 12A5 5 0 0 1 12 17A5 5 0 0 1 7 12A5 5 0 0 1 12 7M12 9A3 3 0 0 0 9 12A3 3 0 0 0 12 15A3 3 0 0 0 15 12A3 3 0 0 0 12 9Z" />
        </svg>
      ),
    },
    {
      label: "Gmail",
      href: "https://mail.google.com/mail/?view=cm&fs=1&to=shiyansab486@gmail.com",
      svg: (
        <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true">
          <path d="M20 18H18V9.25L12 13L6 9.25V18H4V6H5.2L12 10.25L18.8 6H20M20 4H4C2.89 4 2 4.89 2 6V18A2 2 0 0 0 4 20H20A2 2 0 0 0 22 18V6C22 4.89 21.1 4 20 4Z" />
        </svg>
      ),
    },
    {
      label: "GitHub",
      href: profile.github,
      svg: (
        <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true">
          <path d="M12 2A10 10 0 0 0 2 12C2 16.42 4.87 20.17 8.84 21.5C9.34 21.58 9.5 21.27 9.5 21C9.5 20.77 9.5 20.14 9.5 19.31C6.73 19.91 6.14 17.97 6.14 17.97C5.68 16.81 5.03 16.5 5.03 16.5C4.12 15.88 5.1 15.9 5.1 15.9C6.1 15.97 6.63 16.93 6.63 16.93C7.5 18.45 8.97 18 9.54 17.76C9.63 17.11 9.89 16.67 10.17 16.42C7.95 16.17 5.62 15.31 5.62 11.5C5.62 10.39 6 9.5 6.65 8.79C6.55 8.54 6.2 7.5 6.75 6.15C6.75 6.15 7.59 5.88 9.5 7.17C10.29 6.95 11.15 6.84 12 6.84C12.85 6.84 13.71 6.95 14.5 7.17C16.41 5.88 17.25 6.15 17.25 6.15C17.8 7.5 17.45 8.54 17.35 8.79C18 9.5 18.38 10.39 18.38 11.5C18.38 15.32 16.04 16.16 13.81 16.41C14.17 16.72 14.5 17.33 14.5 18.26C14.5 19.6 14.5 20.67 14.5 21C14.5 21.27 14.66 21.59 15.17 21.5C19.14 20.16 22 16.42 22 12A10 10 0 0 0 12 2Z" />
        </svg>
      ),
    },
  ];

  return (
    <section id="contact" className="section-shell section-transition-veil py-20 md:py-28">
      <div className="grid gap-10 lg:grid-cols-[0.42fr_0.58fr] lg:items-start">
        <div>
          <SectionLabel label="06 / Contact" />
          <h2 className="display-font gradient-heading mt-6 text-[length:var(--text-xl)] leading-[0.96] tracking-[-0.03em] uppercase">
            Let&apos;s Build Something
          </h2>
          <p className="mt-5 max-w-md text-base leading-8 text-[var(--text-muted)] uppercase">
            Have a project in mind? Let&apos;s talk.
          </p>
          <div className="mt-10 space-y-5 text-sm text-[var(--text-muted)]">
            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-[var(--accent-orange)]" />
              <a
                href={`mailto:${profile.email}`}
                className="transition hover:text-white"
                data-cursor="link"
                data-cursor-fill="true"
              >
                {profile.email}
              </a>
            </div>
            <div className="flex items-center gap-3">
              <Phone className="h-4 w-4 text-[var(--accent-orange)]" />
              <a
                href={`tel:${resumeData.phone}`}
                className="transition hover:text-white"
                data-cursor="link"
                data-cursor-fill="true"
              >
                {profile.phone}
              </a>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="h-4 w-4 text-[var(--accent-orange)]" />
              <span>Honnavar, Karnataka</span>
            </div>
          </div>
          <div className="mt-8">
            <p className="mono-font mb-4 text-[11px] uppercase tracking-[0.3em] text-[var(--text-muted)]">
              Social Links
            </p>
            <div className="flex flex-wrap gap-3">
              {socialLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target="_blank"
                  rel="noreferrer"
                  className="group relative inline-flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-transparent text-white/85 transition hover:scale-110 hover:border-[var(--accent-blue)] hover:text-white"
                  data-cursor="link"
                  data-cursor-fill="true"
                  aria-label={link.label}
                >
                  <GlassEffect as="div" className="absolute inset-0 z-0 rounded-2xl">
                    {null}
                  </GlassEffect>
                  <span className="relative z-10">{link.svg}</span>
                </a>
              ))}
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="relative rounded-[32px] border border-white/8 bg-[var(--surface)] p-6 md:p-8"
        >
          <GlassEffect as="div" className="absolute inset-0 z-[-1] rounded-[32px]">
            {null}
          </GlassEffect>
          <div className="relative z-10 grid gap-5 md:grid-cols-2">
            <div className="floating-field md:col-span-1">
              <input
                id="name"
                className="input-field"
                placeholder=" "
                value={formData.name}
                onChange={(event) =>
                  setFormData((current) => ({ ...current, name: event.target.value }))
                }
                minLength={2}
                maxLength={120}
                required
              />
              <label htmlFor="name">Name</label>
            </div>
            <div className="floating-field md:col-span-1">
              <input
                id="email"
                type="email"
                className="input-field"
                placeholder=" "
                value={formData.email}
                onChange={(event) =>
                  setFormData((current) => ({ ...current, email: event.target.value }))
                }
                maxLength={160}
                required
              />
              <label htmlFor="email">Email</label>
            </div>
            <div className="floating-field md:col-span-2">
              <select
                id="subject"
                className="input-field"
                value={formData.subject}
                onChange={(event) =>
                  setFormData((current) => ({ ...current, subject: event.target.value }))
                }
                aria-label="Subject"
              >
                <option>Brand Strategy</option>
                <option>Web Dev</option>
                <option>Videography</option>
                <option>Content</option>
                <option>Other</option>
              </select>
              <label htmlFor="subject" className="floating-static">
                Subject
              </label>
            </div>
            <div className="floating-field md:col-span-2">
              <textarea
                id="message"
                className="input-field min-h-[180px] resize-none"
                placeholder=" "
                value={formData.message}
                onChange={(event) =>
                  setFormData((current) => ({ ...current, message: event.target.value }))
                }
                minLength={5}
                maxLength={4000}
                required
              />
              <label htmlFor="message">Message</label>
            </div>
          </div>
          {errorMsg ? (
            <p className="mt-4 rounded-xl border border-red-400/35 bg-red-500/10 px-4 py-2 text-xs text-red-200">
              {errorMsg}
            </p>
          ) : null}
          {success ? (
            <p className="mt-4 rounded-xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-200">
              Inquiry saved to Shiyan&apos;s portfolio inbox. Thank you for reaching out!
            </p>
          ) : null}
          <div className="mt-6" ref={buttonRef}>
            <MagneticButton
              type="submit"
              className="send-btn btn-primary w-full rounded-full px-6 py-4 text-sm font-medium text-white"
            >
              <TextReveal
                text={submitting ? "Sending..." : success ? "Message Sent" : "Send Message"}
                as="span"
                hoverColor="white"
              />
            </MagneticButton>
          </div>
          <p className="mt-4 text-sm leading-7 text-[var(--text-muted)]">
            Your enquiry is saved straight to Shiyan&apos;s database inbox for quick response.
          </p>
        </form>
      </div>
    </section>
  );
}

function Footer({ onOpenStudio }: { onOpenStudio: () => void }) {
  const backToTop = () => {
    gsap.to(window, { duration: 1.2, ease: "expo.inOut", scrollTo: 0 });
  };

  return (
    <footer className="section-shell pb-12 pt-8">
      <div className="rounded-[32px] border border-white/8 bg-[var(--surface)] p-6 backdrop-blur-md md:p-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/60 bg-white">
              <img
                src={profile.photo}
                alt=""
                aria-hidden="true"
                className="h-full w-full object-cover object-[50%_32%]"
              />
            </div>
            <div>
              <div className="display-font text-xl text-white">SHIYAN SAB</div>
              <p className="mt-2 text-sm uppercase text-[var(--text-muted)]">
                © 2025 AHAMMAD SHIYAN SAB
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenStudio}
            data-cursor="link"
            className="inline-flex items-center gap-2 self-start rounded-full border border-white/12 bg-white/5 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.2em] text-white/80 transition hover:border-[var(--accent-blue)] hover:text-white"
          >
            <UploadCloud className="h-4 w-4 text-[var(--accent-blue)]" />
            Manage 31 MP4 Videos
          </button>
        </div>
        <div className="my-8 h-px w-full bg-[linear-gradient(90deg,rgba(59,130,246,1),rgba(139,92,246,0.8),rgba(212,175,55,0.5),transparent)]" />
        <div className="flex justify-center">
          <button
            type="button"
            onClick={backToTop}
            className="mono-font inline-flex items-center gap-2 text-xs uppercase tracking-[0.3em] text-[var(--text-muted)] transition hover:text-white"
            data-cursor="link"
            data-cursor-fill="true"
          >
            <ArrowUpRight className="h-4 w-4 rotate-[-45deg]" />
            <TextReveal text="Back to Top" as="span" hoverColor="white" />
          </button>
        </div>
      </div>
    </footer>
  );
}

export default function App() {
  const reducedMotion = usePrefersReducedMotion();
  const [entered, setEntered] = useState(false);
  const [firstBuildStarted, setFirstBuildStarted] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [videos, setVideos] = useState<VideoExperienceItem[]>(defaultVideoShowcase);

  const enterPortfolio = useCallback(() => {
    setFirstBuildStarted(false);
    setEntered(true);
  }, []);

  const handleFirstBuild = useCallback(() => {
    setFirstBuildStarted(true);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setEntered(true);
      setFirstBuildStarted(true);
    }
  }, [reducedMotion]);

  // Load published reels only when visitors get close to the video section.
  useEffect(() => {
    const section = document.getElementById("videos");
    if (!section) return undefined;

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;
    const loadPublishedVideos = () => {
      void import("./lib/video-store")
        .then(({ mergeWithDefaultSlots, subscribePublishedVideos }) => {
          if (cancelled) return;
          unsubscribe = subscribePublishedVideos(
            (dbList) => {
              setVideos(mergeWithDefaultSlots(dbList));
            },
            () => {
              setVideos(defaultVideoShowcase);
            },
          );
        })
        .catch((error: unknown) => {
          if (!cancelled) {
            console.error("Could not load published portfolio videos:", error);
          }
        });
    };

    if (!("IntersectionObserver" in window)) {
      loadPublishedVideos();
    } else {
      const observer = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        loadPublishedVideos();
      }, { rootMargin: "600px 0px" });
      observer.observe(section);
      return () => {
        cancelled = true;
        observer.disconnect();
        unsubscribe?.();
      };
    }

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  // Lock page scroll until SwarmGate finishes & SwarmEngine starts building
  useEffect(() => {
    const ready = entered && firstBuildStarted;
    document.body.style.overflow = ready ? "" : "hidden";
    if (ready) {
      window.dispatchEvent(new Event("portfolio:entered"));
      window.setTimeout(() => {
        ScrollTrigger.refresh();
      }, 150);
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [entered, firstBuildStarted]);

  // Lenis smooth scroll synced cleanly with GSAP ScrollTrigger
  useEffect(() => {
    if (reducedMotion || window.matchMedia("(pointer: coarse)").matches) {
      return undefined;
    }

    const lenis = new Lenis({
      duration: 1.25,
      lerp: 0.085,
      smoothWheel: true,
      gestureOrientation: "vertical",
    });

    const handleScroll = () => ScrollTrigger.update();
    lenis.on("scroll", handleScroll);

    const update = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(update);
      lenis.destroy();
    };
  }, [reducedMotion]);

  useEffect(() => {
    return () => {
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
      gsap.killTweensOf("*");
    };
  }, []);

  const ready = entered && firstBuildStarted;

  return (
    <PortfolioErrorBoundary>
      <GlassFilter />
      <PrismaBackground />
      <ScrollProgress />
      <Cursor reducedMotion={reducedMotion} />

      {!entered && <SwarmGate onEnter={enterPortfolio} />}
      <SwarmEngine active={entered} onBuildStart={handleFirstBuild} />

      <div className={cn("public-portfolio", !ready ? "invisible" : "")}>
        <Navbar onOpenStudio={() => setStudioOpen(true)} />
        <motion.main
          className="relative z-10 force-caps"
          initial={reducedMotion ? undefined : { opacity: 0, y: 18 }}
          animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
          transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
        >
          <HeroSection reducedMotion={reducedMotion} />
          <ResumeSection />
          <AboutSection reducedMotion={reducedMotion} />
          <SkillsSection reducedMotion={reducedMotion} />
          <ServicesSection />
          <ExperienceSection reducedMotion={reducedMotion} />
          <VideoExperienceSection
            reducedMotion={reducedMotion}
            videos={videos}
            onOpenStudio={() => setStudioOpen(true)}
          />
          <MarqueeSection />
          <ContactSection />
          <Footer onOpenStudio={() => setStudioOpen(true)} />
        </motion.main>
      </div>

      {studioOpen ? (
        <Suspense fallback={null}>
          <VideoStudioModal open onClose={() => setStudioOpen(false)} />
        </Suspense>
      ) : null}
    </PortfolioErrorBoundary>
  );
}
