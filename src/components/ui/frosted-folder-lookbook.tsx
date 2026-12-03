"use client";

import * as React from "react";

/* Frosted Folder Lookbook: a translucent frosted document folder that sits centered,
   tilts smoothly toward the pointer with specular sheen and metallic clip reflections,
   lifts its stacked contents on hover, and when opened: detaches its binder clip,
   slides smoothly directly to the right side of the viewport and docks there, swings
   open its cover, and feeds each of the 31 continuous 9:16 MP4 reels one-by-one out of
   the right-hand folder to center screen as you scroll down (01 -> 02 -> ... -> 31). */

export type FolderSheet = {
  /** Portrait photo, about 3:4. */
  image: string;
  alt?: string;
  /** Small caps label, e.g. "Look 01". */
  code?: string;
  title: string;
  detail?: string;
};

export type FolderReelItem = {
  id: string;
  slotNumber: number;
  title: string;
  category: string;
  src: string;
  fileName: string;
  caption?: string;
};

export type FrostedFolderLookbookProps<T extends FolderReelItem = FolderReelItem> = {
  /** Cover title, set in spaced capitals. */
  title?: string;
  subtitle?: string;
  /** Third cover line, e.g. a place and a year. */
  line?: string;
  /** Small line at the bottom-left of the cover. */
  footer?: string;
  /** Liquid chrome wordmark at the bottom-right of the cover. Keep it short. */
  wordmark?: string;
  /** Generic image sheets (unused when `reels` is provided). */
  sheets?: FolderSheet[];
  /** Continuous MP4 reels inside the folder (no JPG/PNG thumbnails). */
  reels?: T[];
  /** Live float index [0 .. count-1] updated imperatively by ScrollTrigger for zero-lag scrubbing. */
  scrollProgressRef?: React.MutableRefObject<number>;
  /** Trigger to request a kick when external scrollProgressRef updates. */
  onRegisterKick?: (kickFn: () => void) => void;
  /** Called when centered active reel is clicked. */
  onSelectReel?: (item: T) => void;
  /** Called when peeking adjacent reel is clicked to jump to that slot. */
  onJumpToReel?: (index: number) => void;
  openLabel?: string;
  closeLabel?: string;
  /** Plastic colour. */
  tint?: string;
  /** Sheet paper colour. */
  paper?: string;
  /** Stage colour. */
  background?: string;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  height?: string;
  className?: string;
};

// #region geometry
const ASPECT = 0.72;
const SPINE = 0.07;
const HINT_H = 28;
const REEL_RATIO = 16 / 9; // 9:16 portrait video framing
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/* Blank ruled sheets inside the folder sleeve */
const PAPER = [
  { dx: -0.04, dy: -0.035, w: 0.9, h: 0.955, r: -1.6 },
  { dx: -0.055, dy: 0.005, w: 0.93, h: 0.93, r: 1.1 },
  { dx: -0.048, dy: 0.034, w: 0.86, h: 0.955, r: -0.5 },
];

const STACK = [
  { dx: -0.018, r: -2.0 },
  { dx: 0.016, r: 1.3 },
  { dx: -0.01, r: -0.7 },
  { dx: 0.012, r: 0.6 },
];

function layoutFor(W: number, H: number, totalReels: number) {
  const compact = W < 700;
  const g = compact ? 14 : W < 1100 ? 28 : 44;
  const topSpace = compact ? 156 : 148;
  const bottomSpace = compact ? 54 : 62;
  const usableH = Math.max(240, H - topSpace - bottomSpace);
  const cy = topSpace + usableH * 0.5;

  // Closed folder dimensions centered comfortably in the stage
  const fh = Math.max(
    200,
    Math.min(compact ? usableH * 0.78 : usableH * 0.82, compact ? 370 : 440),
  );
  const fw = Math.round(fh * ASPECT);
  const closed = { x: W / 2 - fw / 2, y: cy - fh / 2 };

  // Docked right position once opened: folder moves straight to the right side and stops
  const dockedRightX = compact
    ? W - fw * 0.42
    : Math.max(W * 0.72, W - fw - g);
  const dockedRightY = cy - fh / 2;

  // Center portrait video card dimensions (tall 9:16 framing)
  const ph = Math.max(
    240,
    Math.min(usableH * (compact ? 0.86 : 0.9), compact ? 420 : 500),
  );
  const pw = Math.round(ph / REEL_RATIO);

  const centerX = compact ? W * 0.44 : W * 0.5;
  const centerY = cy;
  const leftExitStep = compact ? pw * 1.12 : pw * 1.34;
  const folderScale = Math.min(0.68, (fw * 0.68) / Math.max(pw, 1));

  // Binder clip on LEFT jaw (so right spine stays hinged on the right edge!)
  const bcW = fw * (compact ? 0.23 : 0.26);
  const jaw = {
    x: closed.x - bcW * 0.16,
    y: closed.y + fh * 0.415,
  };
  const rest = compact
    ? { x: W - fw * 0.28, y: dockedRightY + fh + 24, r: 22 }
    : { x: dockedRightX - bcW * 0.55, y: dockedRightY + fh * 0.94, r: -18 };
  const via = compact
    ? { x: jaw.x - bcW * 0.3, y: jaw.y + (rest.y - jaw.y) * 0.35 }
    : { x: jaw.x + (rest.x - jaw.x) * 0.5, y: jaw.y - 26 };

  return {
    W,
    H,
    compact,
    g,
    bottomSpace,
    cy,
    fw,
    fh,
    closed,
    dockedRightX,
    dockedRightY,
    pw,
    ph,
    centerX,
    centerY,
    leftExitStep,
    folderScale,
    bcW,
    jaw,
    rest,
    via,
    totalReels,
  };
}

type Layout = ReturnType<typeof layoutFor>;
type MotionState = {
  cover: number;
  vc: number;
  clip: number;
  vk: number;
  dock: number;
  vd: number;
  extract: number;
  ve: number;
};

function restState(open: boolean): MotionState {
  const v = open ? 1 : 0;
  return { cover: v, vc: 0, clip: v, vk: 0, dock: v, vd: 0, extract: v, ve: 0 };
}

/* Order of physical spring choreography:
   OPENING:
     1. Clip slides off jaw
     2. Folder translates straight from center to the RIGHT dock & stops
     3. Translucent cover swings open cleanly around right spine
     4. Video 01 extracts from the right-hand folder to the CENTER
   CLOSING:
     1. Centered video slides back into the right folder
     2. Cover closes cleanly
     3. Folder returns to center & binder clip re-attaches */
function step(S: MotionState, open: boolean, ms: number) {
  let left = Math.min(ms, 100) / 1000;
  while (left > 1e-6) {
    const dt = Math.min(left, 0.008);
    left -= dt;

    // 1. Binder clip
    const clipTo = open || S.cover > 0.03 ? 1 : 0;
    S.vk += ((clipTo - S.clip) * 120 - S.vk * 19.5) * dt;
    S.clip += S.vk * dt;

    // 2. Folder travels smoothly to the right dock and stops
    const dockTo = open
      ? S.clip > 0.22 || S.dock > 0.01
        ? 1
        : 0
      : S.cover < 0.25 && S.extract < 0.06
        ? 0
        : 1;
    S.vd += ((dockTo - S.dock) * 85 - S.vd * 16.2) * dt;
    S.dock += S.vd * dt;
    if (S.dock > 1.001 && !open) S.dock = 1;
    if (S.dock < 0) {
      S.dock = 0;
      S.vd = 0;
    }

    // 3. Cover swings open cleanly around right spine
    const coverTo = open
      ? S.dock > 0.45 || S.cover > 0.01
        ? 1.05
        : -0.05
      : S.extract < 0.14
        ? -0.05
        : 1.05;
    S.vc += ((coverTo - S.cover) * 32 - S.vc * 7.2) * dt;
    S.cover += S.vc * dt;
    if (S.cover > 1) {
      S.cover = 1;
      S.vc = S.vc > 0.25 ? -S.vc * 0.25 : 0;
    } else if (S.cover < 0) {
      S.cover = 0;
      S.vc = S.vc < -0.25 ? -S.vc * 0.2 : 0;
    }

    // 4. First reel slides out of right folder to center once cover opens past ~50%
    const extTo = open
      ? S.cover > 0.5 || S.extract > 0.02
        ? 1
        : 0
      : 0;
    S.ve += ((extTo - S.extract) * 78 - S.ve * 15.5) * dt;
    S.extract += S.ve * dt;
  }

  const goal = open ? 1 : 0;
  const still =
    Math.abs(S.clip - goal) < 0.002 &&
    Math.abs(S.vk) < 0.02 &&
    Math.abs(S.dock - goal) < 0.002 &&
    Math.abs(S.vd) < 0.02 &&
    S.cover === goal &&
    S.vc === 0 &&
    Math.abs(S.extract - goal) < 0.002 &&
    Math.abs(S.ve) < 0.02;

  if (still) {
    S.clip = goal;
    S.vk = 0;
    S.dock = goal;
    S.vd = 0;
    S.extract = goal;
    S.ve = 0;
  }
  return still;
}

const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0'/></filter><rect width='160' height='160' filter='url(%23n)'/></svg>\")";

const CSS =
  ".ffl-root{position:relative;overflow:hidden;width:100%;background:var(--ffl-bg);color:#e6f4ff;font-family:var(--font-body,ui-sans-serif,system-ui,-apple-system,sans-serif);-webkit-font-smoothing:antialiased;isolation:isolate}" +
  ".ffl-root img{max-width:none}" +
  ".ffl-glow{position:absolute;inset:0;pointer-events:none;background:radial-gradient(48% 44% at 50% 52%,color-mix(in srgb,var(--ffl-tint) 16%,transparent),transparent 72%)}" +
  ".ffl-rig{position:absolute;inset:0;perspective:1900px}" +
  ".ffl-shell{position:absolute;left:0;top:0;perspective:2600px;cursor:pointer;-webkit-tap-highlight-color:transparent;z-index:20}" +
  ".ffl-back{position:absolute;inset:0;z-index:1;border-radius:11px 3px 3px 11px;background:linear-gradient(180deg,color-mix(in srgb,var(--ffl-tint) 42%,#091836),#0a1d42 36%,#071430 70%,color-mix(in srgb,var(--ffl-tint) 48%,#091836));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ffl-tint) 46%,transparent),0 36px 80px -28px rgba(0,0,0,.85)}" +
  ".ffl-tab{position:absolute;z-index:1;right:100%;top:50%;width:3.8%;height:26%;margin-right:-1px;border-radius:7px 0 0 7px;background:linear-gradient(180deg,color-mix(in srgb,var(--ffl-tint) 64%,#0a1d42),color-mix(in srgb,var(--ffl-tint) 38%,#0a1d42));box-shadow:inset 1px 0 0 color-mix(in srgb,var(--ffl-tint) 70%,#fff)}" +
  ".ffl-paper{position:absolute;z-index:2;border-radius:3px;background:linear-gradient(180deg,#e4eef5,#d2e0ec);box-shadow:0 0 0 1px rgba(10,30,55,.18),0 6px 16px -8px rgba(0,0,0,.5)}" +
  ".ffl-ruled:after{content:'';position:absolute;inset:9% 11% 12%;background:repeating-linear-gradient(180deg,transparent 0 3.2%,rgba(30,64,110,.12) 3.2% 3.5%)}" +
  ".ffl-cover{position:absolute;z-index:6;top:0;bottom:0;left:0;border-radius:11px 2px 2px 11px;" +
  "background:linear-gradient(90deg,color-mix(in srgb,var(--ffl-tint) 28%,transparent),transparent 10%,transparent 91%,color-mix(in srgb,var(--ffl-tint) 32%,transparent))," +
  "linear-gradient(180deg,color-mix(in srgb,var(--ffl-tint) 48%,rgba(11,26,58,.58)),rgba(10,24,56,.92) 18%,rgba(7,16,38,.96) 56%,rgba(9,22,50,.92) 80%,color-mix(in srgb,var(--ffl-tint) 56%,rgba(9,20,46,.72)));" +
  "-webkit-backdrop-filter:blur(8px) saturate(1.2);backdrop-filter:blur(8px) saturate(1.2);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ffl-tint) 62%,transparent),inset 0 0 46px color-mix(in srgb,var(--ffl-tint) 22%,transparent)}" +
  ".ffl-cover:before{content:'';position:absolute;inset:0;border-radius:inherit;background-image:" +
  NOISE +
  ";opacity:.11;mix-blend-mode:overlay;pointer-events:none}" +
  ".ffl-sheen{position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:linear-gradient(100deg,transparent 22%,rgba(226,246,255,var(--ffl-fl)) 50%,transparent 78%),radial-gradient(60% 46% at var(--ffl-lx) var(--ffl-ly),rgba(200,235,255,.26),rgba(180,225,255,.06) 46%,transparent 70%)}" +
  ".ffl-face{position:absolute;inset:0}" +
  ".ffl-head{position:absolute;left:11%;right:14%;top:29%;display:grid;row-gap:.85em;text-transform:uppercase;font-size:var(--ffl-s);letter-spacing:.26em;line-height:1.15;color:rgba(226,242,255,.86)}" +
  ".ffl-title{margin:0 0 .25em;font-size:var(--ffl-t);font-weight:700;letter-spacing:.18em;color:#f5faff}" +
  ".ffl-head p{margin:0}" +
  ".ffl-foot{position:absolute;left:11%;right:12%;bottom:4.8%;display:flex;align-items:center;justify-content:space-between;gap:6%}" +
  ".ffl-foot p{margin:0;flex:none;text-transform:uppercase;font-size:var(--ffl-s);letter-spacing:.26em;line-height:1;color:rgba(226,242,255,.82)}" +
  ".ffl-mark{flex:0 1 52%;min-width:0;height:auto;display:block;overflow:visible}" +
  ".ffl-spine{position:absolute;z-index:7;right:0;top:0;bottom:0;border-radius:0 3px 3px 0;pointer-events:none;background:linear-gradient(270deg,rgba(246,252,255,.92),rgba(186,222,248,.62) 30%,rgba(232,246,255,.74) 34%,rgba(140,194,235,.5) 63%,rgba(224,242,255,.6) 67%,rgba(100,165,220,.36));box-shadow:inset -1px 0 0 rgba(250,254,255,.8),10px 0 26px -12px rgba(130,200,255,.45)}" +
  ".ffl-pclip{position:absolute;right:8%;overflow:visible;pointer-events:none;filter:drop-shadow(0 2px 2px rgba(0,0,0,.45))}" +
  ".ffl-bclip{position:absolute;z-index:28;left:0;top:0;overflow:visible;pointer-events:none;filter:drop-shadow(0 6px 8px rgba(0,0,0,.55))}" +
  ".ffl-reel-stage{position:absolute;inset:0;pointer-events:none;z-index:24}" +
  ".ffl-reel-card{position:absolute;left:0;top:0;will-change:transform,opacity;transform-origin:center center}" +
  ".ffl-reel-frame{position:relative;width:100%;height:100%;display:flex;flex-direction:column;padding:6px;border-radius:22px;background:rgba(12,20,48,0.88);border:1px solid rgba(255,255,255,0.18);box-shadow:0 26px 70px -18px rgba(0,0,0,.8),0 0 0 1px rgba(59,130,246,0.18);backdrop-filter:blur(12px);overflow:hidden;transition:border-color .35s,box-shadow .35s}" +
  ".ffl-reel-card[data-active='true'] .ffl-reel-frame{border-color:rgba(96,165,250,0.75);box-shadow:0 30px 90px -14px rgba(0,0,0,.85),0 0 38px -8px rgba(59,130,246,0.45)}" +
  ".ffl-hint{position:relative;width:max-content;z-index:35;display:flex;align-items:center;gap:.8em;padding:0 16px;border:1px solid rgba(255,255,255,0.12);background:rgba(11,18,41,0.72);backdrop-filter:blur(10px);cursor:pointer;color:rgba(226,242,255,.86);font:inherit;font-size:11px;line-height:1;letter-spacing:.26em;text-transform:uppercase;border-radius:999px;transition:color .25s,border-color .25s}" +
  ".ffl-hint:hover{color:#ffffff;border-color:var(--ffl-tint)}" +
  ".ffl-hint i{display:block;width:6px;height:6px;border-radius:50%;background:var(--ffl-tint);box-shadow:0 0 12px var(--ffl-tint)}";

export function FrostedFolderLookbook<T extends FolderReelItem = FolderReelItem>({
  title = "FILE 01",
  subtitle = "31 MP4 REELS ARCHIVE",
  line = "SHIYAN SAB · HONNAVAR",
  footer = "CLICK TO OPEN",
  wordmark = "SHIYAN",
  reels = [],
  scrollProgressRef,
  onRegisterKick,
  onSelectReel,
  onJumpToReel,
  openLabel = "Click folder to extract reels",
  closeLabel = "Close MP4 folder",
  tint = "#3b82f6",
  paper = "#0b1229",
  background = "transparent",
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  height = "100vh",
  className,
}: FrostedFolderLookbookProps<T>) {
  const n = reels.length;
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, "");
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const open = controlledOpen !== undefined ? controlledOpen : uncontrolledOpen;
  const [L, setL] = React.useState<Layout | null>(null);
  const [activeSlotUi, setActiveSlotUi] = React.useState(0);
  const [missingMap, setMissingMap] = React.useState<Record<string, boolean>>({});

  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const shellRef = React.useRef<HTMLDivElement | null>(null);
  const coverRef = React.useRef<HTMLDivElement | null>(null);
  const faceRef = React.useRef<HTMLDivElement | null>(null);
  const bclipRef = React.useRef<SVGSVGElement | null>(null);
  const reelRefs = React.useRef<Array<HTMLDivElement | null>>([]);
  const videoRefs = React.useRef<Array<HTMLVideoElement | null>>([]);
  const gradRef = React.useRef<SVGLinearGradientElement | null>(null);
  const lightRef = React.useRef<SVGFEDistantLightElement | null>(null);
  const glossRef = React.useRef<SVGRectElement | null>(null);

  const m = React.useRef({
    L: null as Layout | null,
    S: restState(open),
    open,
    raf: 0,
    last: 0,
    reduced: false,
    mx: 0,
    my: 0,
    tx: 0,
    ty: 0,
    vx: 0,
    vy: 0,
    hover: 0,
    lift: 0,
    vl: 0,
    displayScroll: 0,
    lastUiIdx: 0,
  });

  React.useEffect(() => {
    m.current.open = open;
    if (open) m.current.hover = 0;
  }, [open]);

  const paint = React.useCallback(() => {
    const s = m.current;
    const lay = s.L;
    const shell = shellRef.current;
    const cover = coverRef.current;
    if (!lay || !shell || !cover) return;

    const S = s.S;
    const dockEase = S.dock * S.dock * (3 - 2 * S.dock);
    const bx = lay.closed.x + (lay.dockedRightX - lay.closed.x) * dockEase;
    const by = lay.closed.y + (lay.dockedRightY - lay.closed.y) * dockEase;
    const angle = clamp01(S.cover) * 166;
    const front = angle < 90;
    const flash = Math.sin((angle * Math.PI) / 180) * 0.22;

    // 3D pointer tilt fades smoothly once docked right so the dispenser feels steady
    const amp = (10 - 6.5 * clamp01(S.dock)) * (1 - 0.55 * (angle / 166));
    shell.style.transformOrigin = `${(lay.fw * 0.5).toFixed(1)}px ${(lay.fh * 0.5).toFixed(1)}px`;
    shell.style.transform = `translate3d(${bx.toFixed(2)}px,${by.toFixed(2)}px,0) rotateX(${(-s.ty * amp).toFixed(3)}deg) rotateY(${(s.tx * amp).toFixed(3)}deg)`;
    shell.style.setProperty("--ffl-lx", `${(50 + s.tx * 40).toFixed(1)}%`);
    shell.style.setProperty("--ffl-ly", `${(38 + s.ty * 34).toFixed(1)}%`);
    shell.style.setProperty("--ffl-fl", flash.toFixed(3));
    shell.style.zIndex = s.open || S.cover > 0.2 ? "20" : "25";

    // Right-hinged cover opens rightward off the right edge so the inner pocket points left toward center!
    cover.style.transform = `rotateY(${angle.toFixed(2)}deg)`;
    if (faceRef.current) faceRef.current.style.opacity = front ? "1" : "0";
    cover.style.opacity = angle > 100 ? String(Math.max(0.28, 1 - (angle - 100) / 110)) : "1";

    // Binder clip detaches off left jaw and lands on the table next to the docked folder
    const u = Math.max(0, Math.min(1.02, S.clip));
    const jx = (1 - u) * (1 - u) * lay.jaw.x + 2 * (1 - u) * u * lay.via.x + u * u * lay.rest.x;
    const jy = (1 - u) * (1 - u) * lay.jaw.y + 2 * (1 - u) * u * lay.via.y + u * u * lay.rest.y;
    const bc = bclipRef.current;
    if (bc) {
      bc.style.transform = `translate3d(${(jx - lay.jaw.x).toFixed(2)}px,${(jy - lay.jaw.y).toFixed(2)}px,0) rotate(${(lay.rest.r * u).toFixed(2)}deg)`;
      bc.style.opacity = S.dock > 0.85 && s.open ? String(Math.max(0, 1 - (S.dock - 0.85) / 0.15)) : "1";
    }

    // Metallic chrome reflections follow cursor
    if (gradRef.current) {
      gradRef.current.setAttribute(
        "gradientTransform",
        `rotate(${(18 + s.tx * 50 + s.ty * 24).toFixed(1)} .5 .5)`,
      );
    }
    if (lightRef.current) lightRef.current.setAttribute("azimuth", (235 + s.tx * 70).toFixed(1));
    if (glossRef.current) glossRef.current.setAttribute("x", (86 + s.tx * 9).toFixed(1));

    // Position all 31 MP4 reel cards relative to the docked right folder & active scroll index
    const pocketX = bx + lay.fw * 0.44;
    const pocketY = by + lay.fh * 0.5;
    const ext = clamp01(S.extract);
    const activeF = s.displayScroll;

    for (let i = 0; i < lay.totalReels; i += 1) {
      const el = reelRefs.current[i];
      if (!el) continue;

      const k = STACK[i % 4]!;
      const stackedX = bx + lay.fw * (0.48 + k.dx);
      const stackedY =
        by +
        lay.fh * (0.5 - 0.02 + Math.min(i, 3) * 0.014) -
        s.lift * (1 - clamp01(S.cover * 5)) * (0.055 + 0.01 * Math.min(i, 3)) * lay.fh;
      const stackedRot = k.r;

      if (ext <= 0.02) {
        // Inside closed folder: top 4 cards peek smoothly on hover, hidden behind cover
        if (i < 4) {
          el.style.transform = `translate3d(${(stackedX - lay.pw / 2 - s.tx * 2).toFixed(2)}px,${(stackedY - lay.ph / 2 - s.ty * 2).toFixed(2)}px,0) scale(${lay.folderScale.toFixed(3)}) rotate(${stackedRot.toFixed(2)}deg)`;
          el.style.opacity = front ? "0.9" : "0";
          el.style.zIndex = "18";
        } else {
          el.style.opacity = "0";
        }
        el.style.pointerEvents = "none";
        el.dataset.active = "false";
        continue;
      }

      const offset = i - activeF;
      let targetX = pocketX;
      let targetY = pocketY;
      let targetScale = lay.folderScale;
      let targetRot = k.r;
      let alpha = 0;
      let z = 10;
      let interactive = false;
      let isActiveCenter = false;

      if (offset >= 1) {
        // Queued inside the open right-hand folder pocket
        const depth = offset - 1;
        targetX = pocketX + Math.min(depth, 3) * 4;
        targetY = pocketY + Math.min(depth, 3) * 2.5;
        targetScale = lay.folderScale;
        targetRot = k.r + Math.min(depth, 3) * 0.7;
        alpha = depth < 2.3 ? clamp01(1 - depth / 2.3) * 0.85 : 0;
        z = 19 - Math.min(6, Math.round(depth * 2));
        interactive = depth < 0.7;
      } else if (offset >= 0) {
        // Emerging right out of the frosted folder mouth -> CENTER!
        const emerge = 1 - offset; // 0 inside folder -> 1 dead center
        const eased = 1 - Math.pow(1 - emerge, 2.25);
        targetX = pocketX + (lay.centerX - pocketX) * eased;
        targetY = pocketY + (lay.centerY - pocketY) * eased;
        targetScale = lay.folderScale + (1 - lay.folderScale) * eased;
        targetRot = (1 - eased) * 4.5;
        alpha = 0.72 + 0.28 * eased;
        z = 26 + Math.round(eased * 24);
        interactive = true;
        isActiveCenter = offset < 0.35;
      } else if (offset >= -1.45) {
        // Gliding leftward out of center after viewing
        const exitT = -offset;
        targetX = lay.centerX - exitT * lay.leftExitStep;
        targetY = lay.centerY + exitT * 18;
        targetScale = Math.max(0.68, 1 - exitT * 0.22);
        targetRot = -exitT * 5.2;
        alpha = clamp01(1 - exitT * 0.76);
        z = 25 - Math.round(exitT * 10);
        interactive = alpha > 0.2;
        isActiveCenter = exitT < 0.35;
      } else {
        alpha = 0;
        interactive = false;
      }

      // Blend from stacked inside-folder pose to active pose as extract progresses (0 -> 1)
      const fx = stackedX + (targetX - stackedX) * ext;
      const fy = stackedY + (targetY - stackedY) * ext;
      const fs = lay.folderScale + (targetScale - lay.folderScale) * ext;
      const fr = stackedRot + (targetRot - stackedRot) * ext;
      const fa = alpha * ext;

      el.style.transform = `translate3d(${(fx - lay.pw / 2).toFixed(2)}px,${(fy - lay.ph / 2).toFixed(2)}px,0) scale(${fs.toFixed(4)}) rotate(${fr.toFixed(2)}deg)`;
      el.style.opacity = fa.toFixed(3);
      el.style.zIndex = String(z);
      el.style.pointerEvents = interactive && ext > 0.75 ? "auto" : "none";
      el.dataset.active = isActiveCenter && ext > 0.85 ? "true" : "false";

      // Ensure visible emerging / active MP4 keeps playing smoothly
      if (fa > 0.15) {
        const vid = videoRefs.current[i];
        if (vid && vid.paused) {
          vid.play().catch(() => undefined);
        }
      }
    }
  }, []);

  const kick = React.useCallback(() => {
    const s = m.current;
    if (s.raf) return;
    s.last = 0;

    const tick = () => {
      const now = performance.now();
      const dt = s.last ? Math.min(100, now - s.last) : 16;
      s.last = now;
      let still = true;

      const targetScroll = scrollProgressRef?.current ?? 0;

      if (s.reduced) {
        s.S = restState(s.open);
        s.tx = s.ty = s.vx = s.vy = s.lift = s.vl = 0;
        s.displayScroll = targetScroll;
      } else {
        still = step(s.S, s.open, dt);

        // Frame-rate independent smooth chase for 1..31 scroll progression
        const alpha = 1 - Math.exp((-dt / 1000) * 14);
        const diffScroll = targetScroll - s.displayScroll;
        if (Math.abs(diffScroll) > 0.0008) {
          s.displayScroll += diffScroll * alpha;
          still = false;
        } else {
          s.displayScroll = targetScroll;
        }

        let left = dt / 1000;
        while (left > 1e-6) {
          const h = Math.min(left, 0.008);
          left -= h;
          s.vx += ((s.mx - s.tx) * 70 - s.vx * 11.5) * h;
          s.tx += s.vx * h;
          s.vy += ((s.my - s.ty) * 70 - s.vy * 11.5) * h;
          s.ty += s.vy * h;
          s.vl += ((s.hover - s.lift) * 150 - s.vl * 14) * h;
          s.lift += s.vl * h;
        }
        if (
          Math.abs(s.mx - s.tx) > 0.002 ||
          Math.abs(s.my - s.ty) > 0.002 ||
          Math.abs(s.vx) > 0.01 ||
          Math.abs(s.vy) > 0.01 ||
          Math.abs(s.hover - s.lift) > 0.003 ||
          Math.abs(s.vl) > 0.01
        ) {
          still = false;
        }
      }

      const roundedIdx = Math.max(
        0,
        Math.min(Math.max(0, (s.L?.totalReels ?? 1) - 1), Math.round(s.displayScroll)),
      );
      if (roundedIdx !== s.lastUiIdx) {
        s.lastUiIdx = roundedIdx;
        setActiveSlotUi(roundedIdx);
      }

      paint();
      s.raf = still ? 0 : requestAnimationFrame(tick);
    };

    s.raf = requestAnimationFrame(tick);
  }, [paint, scrollProgressRef]);

  React.useEffect(() => {
    onRegisterKick?.(kick);
  }, [kick, onRegisterKick]);

  React.useEffect(() => {
    kick();
  }, [open, n, kick]);

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    m.current.reduced = mq.matches;
    const onMq = () => {
      m.current.reduced = mq.matches;
      kick();
    };
    mq.addEventListener("change", onMq);
    const ro = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (!r || r.width < 10 || r.height < 10) return;
      const lay = layoutFor(r.width, r.height, n);
      m.current.L = lay;
      setL(lay);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", onMq);
      cancelAnimationFrame(m.current.raf);
      m.current.raf = 0;
    };
  }, [n, kick]);

  React.useLayoutEffect(() => {
    paint();
  }, [L, paint]);

  const toggle = React.useCallback(
    (next?: boolean) => {
      const to = next === undefined ? !open : next;
      if (to === open) return;
      if (controlledOpen === undefined) {
        setUncontrolledOpen(to);
      }
      m.current.open = to;
      if (to) m.current.hover = 0;
      onOpenChange?.(to);
      kick();
    },
    [controlledOpen, open, kick, onOpenChange],
  );

  React.useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") toggle(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, toggle]);

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = m.current;
    if (e.pointerType !== "mouse" || s.reduced) return;
    const r = e.currentTarget.getBoundingClientRect();
    s.mx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
    s.my = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
    kick();
  };

  const onPointerLeave = () => {
    const s = m.current;
    s.mx = 0;
    s.my = 0;
    s.hover = 0;
    kick();
  };

  const onHover = (v: number) => (e: React.PointerEvent) => {
    const s = m.current;
    if (e.pointerType !== "mouse" || s.reduced) return;
    s.hover = s.open ? 0 : v;
    kick();
  };

  const fw = L ? L.fw : 0;
  const fh = L ? L.fh : 0;
  const pw = L ? L.pw : 0;
  const ph = L ? L.ph : 0;
  const pcH = fh * 0.17;
  const bcW = L ? L.bcW : 0;

  const vars = {
    "--ffl-bg": background,
    "--ffl-tint": tint,
    "--ffl-paper": paper,
    "--ffl-t": `${(L ? Math.max(12, Math.min(20, fw * 0.068)) : 14).toFixed(2)}px`,
    "--ffl-s": `${(L ? Math.max(8, Math.min(10.5, fw * 0.032)) : 9).toFixed(2)}px`,
    "--ffl-lx": "50%",
    "--ffl-ly": "38%",
    "--ffl-fl": "0",
  } as React.CSSProperties;

  return (
    <div
      ref={rootRef}
      className={`ffl-root${open ? " ffl-open" : ""}${className ? ` ${className}` : ""}`}
      style={{ ...vars, height, minHeight: height }}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="ffl-glow" aria-hidden="true" />

      <div className="ffl-rig" style={{ visibility: L ? "visible" : "hidden" }}>
        {/* Frosted Folder Shell (starts centered, moves directly right and stops when opened) */}
        <div
          ref={shellRef}
          className="ffl-shell"
          style={{ width: fw, height: fh }}
          onClick={() => toggle()}
          onPointerEnter={onHover(1)}
          onPointerLeave={onHover(0)}
          data-cursor="view"
          role="button"
          tabIndex={0}
          aria-expanded={open}
          aria-label={open ? closeLabel : openLabel}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              toggle();
            }
          }}
        >
          <div className="ffl-back" aria-hidden="true" />
          {L && !L.compact ? <div className="ffl-tab" aria-hidden="true" /> : null}
          {PAPER.map((k, i) => (
            <div
              key={i}
              className={`ffl-paper${i === PAPER.length - 1 ? " ffl-ruled" : ""}`}
              aria-hidden="true"
              style={{
                left: `${((0.5 + k.dx - k.w / 2) * 100).toFixed(2)}%`,
                top: `${((0.5 + k.dy - k.h / 2) * 100).toFixed(2)}%`,
                width: `${(k.w * 100).toFixed(2)}%`,
                height: `${(k.h * 100).toFixed(2)}%`,
                transform: `rotate(${k.r}deg)`,
              }}
            />
          ))}

          {/* Right-hinged translucent frosted cover (rotates open around right spine toward right edge) */}
          <div
            ref={coverRef}
            className="ffl-cover"
            style={{ right: `${SPINE * 100}%`, transformOrigin: "100% 50%" }}
          >
            <div className="ffl-sheen" aria-hidden="true" />
            <div ref={faceRef} className="ffl-face">
              <div className="ffl-head">
                <h3 className="ffl-title">{title}</h3>
                {subtitle ? <p>{subtitle}</p> : null}
                {line ? <p>{line}</p> : null}
              </div>
              <div className="ffl-foot">
                {footer ? <p>{footer}</p> : <span />}
                {wordmark ? (
                  <svg className="ffl-mark" viewBox="0 0 300 84" role="img" aria-label={wordmark}>
                    <defs>
                      <linearGradient id={`${uid}c`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0" stopColor="#ffffff" />
                        <stop offset=".42" stopColor="#a9c3ca" />
                        <stop offset=".56" stopColor="#f4fdff" />
                        <stop offset="1" stopColor="#7fa3ad" />
                      </linearGradient>
                      <filter
                        id={`${uid}f`}
                        x="-8%"
                        y="-30%"
                        width="116%"
                        height="160%"
                        colorInterpolationFilters="sRGB"
                      >
                        <feTurbulence
                          type="fractalNoise"
                          baseFrequency="0.016 0.03"
                          numOctaves="2"
                          seed="4"
                          result="n"
                        />
                        <feDisplacementMap
                          in="SourceGraphic"
                          in2="n"
                          scale="24"
                          xChannelSelector="R"
                          yChannelSelector="G"
                          result="d"
                        />
                        <feGaussianBlur in="d" stdDeviation="1.5" result="b" />
                        <feColorMatrix
                          in="b"
                          type="matrix"
                          values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 16 -6"
                          result="goo"
                        />
                        <feGaussianBlur in="goo" stdDeviation="1.6" result="h" />
                        <feSpecularLighting
                          in="h"
                          surfaceScale="4"
                          specularConstant="1.25"
                          specularExponent="18"
                          lightingColor="#ffffff"
                          result="s"
                        >
                          <feDistantLight ref={lightRef} azimuth="235" elevation="44" />
                        </feSpecularLighting>
                        <feComposite in="s" in2="goo" operator="in" result="sp" />
                        <feComposite
                          in="goo"
                          in2="sp"
                          operator="arithmetic"
                          k1="0"
                          k2="0.78"
                          k3="0.7"
                          k4="0"
                        />
                      </filter>
                    </defs>
                    <text
                      x="150"
                      y="60"
                      textAnchor="middle"
                      textLength="270"
                      lengthAdjust="spacingAndGlyphs"
                      fontFamily="'Arial Black','Helvetica Neue',Impact,system-ui,sans-serif"
                      fontWeight="900"
                      fontStyle="italic"
                      fontSize="60"
                      fill="none"
                      stroke={`url(#${uid}c)`}
                      strokeWidth="4.6"
                      strokeLinejoin="round"
                      filter={`url(#${uid}f)`}
                    >
                      {wordmark}
                    </text>
                  </svg>
                ) : null}
              </div>

              {/* Top-right metal paper clip */}
              <svg
                className="ffl-pclip"
                viewBox="0 0 24 94"
                width={pcH * (24 / 94)}
                height={pcH}
                style={{ top: -pcH * 0.13 }}
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    ref={gradRef}
                    id={`${uid}p`}
                    x1="0"
                    y1="0"
                    x2="1"
                    y2="0"
                    gradientTransform="rotate(18 .5 .5)"
                  >
                    <stop offset="0" stopColor="#8fa1a6" />
                    <stop offset=".3" stopColor="#f6fbfc" />
                    <stop offset=".5" stopColor="#7c8d92" />
                    <stop offset=".72" stopColor="#eef6f7" />
                    <stop offset="1" stopColor="#6d7d82" />
                  </linearGradient>
                </defs>
                <path
                  d="M9 26V72a4.5 4.5 0 0 0 9 0V12a8 8 0 0 0-16 0V80a10 10 0 0 0 20 0V30"
                  fill="none"
                  stroke={`url(#${uid}p)`}
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          <div className="ffl-spine" style={{ width: `${SPINE * 100}%` }} aria-hidden="true" />

          {/* Metal binder clip mounted on left jaw (pulls off cleanly on open) */}
          <svg
            ref={bclipRef}
            className="ffl-bclip"
            viewBox="0 0 120 64"
            width={bcW}
            height={bcW * (64 / 120)}
            style={{
              marginLeft: -bcW * (16 / 120),
              marginTop: fh * 0.415 - bcW * (32 / 120),
              transformOrigin: "20% 50%",
              transform: "scaleX(-1)",
            }}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`${uid}w`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#f3f8f9" />
                <stop offset=".5" stopColor="#8b9a9f" />
                <stop offset="1" stopColor="#dfe9eb" />
              </linearGradient>
              <linearGradient id={`${uid}b`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#2c3134" />
                <stop offset=".35" stopColor="#0c0e0f" />
                <stop offset="1" stopColor="#1b1f21" />
              </linearGradient>
              <linearGradient id={`${uid}g`} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0" stopColor="#ffffff" stopOpacity="0" />
                <stop offset=".5" stopColor="#ffffff" stopOpacity=".5" />
                <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
              </linearGradient>
              <clipPath id={`${uid}k`}>
                <path d="M76 5h30a5 5 0 0 1 5 5v44a5 5 0 0 1-5 5H76z" />
              </clipPath>
            </defs>
            <path
              d="M80 15C60 19 46 27 31 23.5a9 9 0 1 0 0 17C46 37 60 45 80 49"
              fill="none"
              stroke={`url(#${uid}w)`}
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path d="M76 5h30a5 5 0 0 1 5 5v44a5 5 0 0 1-5 5H76z" fill={`url(#${uid}b)`} />
            <g clipPath={`url(#${uid}k)`}>
              <rect ref={glossRef} x="86" y="5" width="9" height="54" fill={`url(#${uid}g)`} />
            </g>
            <path d="M76 5v54" stroke="#3b4246" strokeWidth="1.4" />
          </svg>
        </div>

        {/* Continuous 31 MP4 Reel Cards emerging one-by-one from the right folder into center */}
        <div className="ffl-reel-stage">
          {reels.map((item, idx) => {
            const isMissing = Boolean(missingMap[item.id]);
            return (
              <div
                key={item.id}
                ref={(el) => {
                  reelRefs.current[idx] = el;
                }}
                className="ffl-reel-card cursor-pointer"
                style={{ width: pw, height: ph }}
                data-cursor="view"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!open) return;
                  if (idx === activeSlotUi) {
                    onSelectReel?.(item);
                  } else {
                    onJumpToReel?.(idx);
                  }
                }}
              >
                <div className="ffl-reel-frame">
                  <div className="relative flex-1 overflow-hidden rounded-[16px] bg-[#050816]">
                    <video
                      key={item.src}
                      ref={(el) => {
                        videoRefs.current[idx] = el;
                      }}
                      className={`h-full w-full object-contain transition-opacity duration-500 ${
                        isMissing ? "opacity-0" : "opacity-100"
                      }`}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="auto"
                      src={item.src}
                      onLoadedData={(e) => {
                        setMissingMap((prev) =>
                          prev[item.id] ? { ...prev, [item.id]: false } : prev,
                        );
                        e.currentTarget.play().catch(() => undefined);
                      }}
                      onCanPlay={(e) => {
                        e.currentTarget.play().catch(() => undefined);
                      }}
                      onError={() =>
                        setMissingMap((prev) =>
                          prev[item.id] ? prev : { ...prev, [item.id]: true },
                        )
                      }
                    >
                      <source src={item.src} type="video/mp4" />
                    </video>

                    <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.06),transparent_36%,rgba(5,8,22,0.86)_100%)]" />

                    <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <span className="mono-font block text-[10px] uppercase tracking-[0.22em] text-[var(--accent-blue)]">
                          {String(item.slotNumber).padStart(2, "0")} / {String(n).padStart(2, "0")} ·{" "}
                          {item.category}
                        </span>
                        <p className="truncate text-xs font-bold uppercase text-white/95">
                          {item.title}
                        </p>
                      </div>
                      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-[10px] text-white backdrop-blur-md">
                        ▶
                      </span>
                    </div>

                    {isMissing ? (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[linear-gradient(180deg,rgba(8,12,28,0.94),rgba(5,8,22,0.98))] p-5 text-center">
                        <span className="display-font text-5xl text-white/20">
                          {String(item.slotNumber).padStart(2, "0")}
                        </span>
                        <div>
                          <p className="mono-font text-[10px] uppercase tracking-[0.26em] text-[var(--accent-blue)]">
                            MP4 Slot {String(item.slotNumber).padStart(2, "0")}
                          </p>
                          <p className="mt-2 text-xs leading-6 text-[var(--text-muted)] uppercase">
                            Upload <span className="mono-font text-white">{item.fileName}</span> in
                            MP4 Studio
                          </p>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom folder control + active reel indicator */}
      <div
        className="pointer-events-none absolute inset-x-0 z-35 flex items-center justify-center gap-3"
        style={{ bottom: L ? L.bottomSpace * 0.42 : 18 }}
      >
        <button
          type="button"
          className="ffl-hint pointer-events-auto"
          style={{ height: HINT_H }}
          aria-expanded={open}
          onClick={() => toggle()}
          data-cursor="link"
        >
          <i aria-hidden="true" />
          {open ? `${closeLabel} · ${String(activeSlotUi + 1).padStart(2, "0")} / ${n}` : openLabel}
        </button>
      </div>
    </div>
  );
}

export default FrostedFolderLookbook;
