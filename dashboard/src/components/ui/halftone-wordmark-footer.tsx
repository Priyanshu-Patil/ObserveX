"use client";

import React, { useEffect, useMemo, useRef, useCallback } from "react";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

export type HalftoneFooterPreset =
  | "observex"
  | "night"
  | "slate"
  | "paper"
  | "ember"
  | "cobalt";

export interface FooterNavItem {
  label: string;
  href: string;
  external?: boolean;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

export interface FooterLinkColumn {
  heading: string;
  items: FooterNavItem[];
}

export interface HalftoneWordmarkFooterProps {
  wordmark?: string;
  studioLine?: string;
  brandSlot?: React.ReactNode;
  description?: string;
  columns?: FooterLinkColumn[];
  copyright?: string;
  tagline?: string;
  interactionHint?: string;
  backToTopLabel?: string;
  onBackToTop?: () => void;
  renderLink?: (item: FooterNavItem, className: string) => React.ReactNode;
  preset?: HalftoneFooterPreset;
  dotSpacing?: number;
  repulseRadius?: number;
  repulseStrength?: number;
  showGrain?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

interface PresetPalette {
  background: string;
  border: string;
  glow: string;
  text: string;
  heading: string;
  muted: string;
  link: string;
  linkHover: string;
  accent: string;
  buttonBg: string;
  buttonHoverBg: string;
  buttonBorder: string;
  dotRest: [number, number, number];
  dotMid: [number, number, number];
  dotWarm: [number, number, number];
  dotBaseAlpha: number;
  grainOpacity: number;
}

const PRESETS: Record<HalftoneFooterPreset, PresetPalette> = {
  observex: {
    background: "#050010",
    border: "rgba(255, 255, 255, 0.08)",
    glow: "radial-gradient(62% 52% at 50% 0%, rgba(157, 78, 221, 0.14) 0%, rgba(91, 33, 182, 0.05) 48%, transparent 78%)",
    text: "#f8fafc",
    heading: "#a5b4fc",
    muted: "#94a3b8",
    link: "#cbd5e1",
    linkHover: "#ffffff",
    accent: "#a78bfa",
    buttonBg: "rgba(255, 255, 255, 0.04)",
    buttonHoverBg: "rgba(167, 139, 250, 0.14)",
    buttonBorder: "rgba(255, 255, 255, 0.12)",
    dotRest: [212, 204, 244],
    dotMid: [167, 139, 250],
    dotWarm: [253, 224, 71],
    dotBaseAlpha: 0.72,
    grainOpacity: 0.035,
  },
  night: {
    background: "#09090b",
    border: "rgba(255, 255, 255, 0.09)",
    glow: "radial-gradient(60% 50% at 50% 0%, rgba(255, 255, 255, 0.06) 0%, transparent 75%)",
    text: "#fafafa",
    heading: "#a1a1aa",
    muted: "#a1a1aa",
    link: "#d4d4d8",
    linkHover: "#ffffff",
    accent: "#f59e0b",
    buttonBg: "rgba(255, 255, 255, 0.04)",
    buttonHoverBg: "rgba(255, 255, 255, 0.1)",
    buttonBorder: "rgba(255, 255, 255, 0.14)",
    dotRest: [228, 228, 231],
    dotMid: [251, 191, 36],
    dotWarm: [255, 255, 255],
    dotBaseAlpha: 0.7,
    grainOpacity: 0.04,
  },
  slate: {
    background: "hsl(225 20% 7%)",
    border: "hsl(225 12% 22%)",
    glow: "radial-gradient(60% 50% at 50% 0%, rgba(59, 130, 246, 0.1) 0%, transparent 75%)",
    text: "#f8fafc",
    heading: "#93c5fd",
    muted: "#94a3b8",
    link: "#cbd5e1",
    linkHover: "#ffffff",
    accent: "#60a5fa",
    buttonBg: "rgba(255, 255, 255, 0.04)",
    buttonHoverBg: "rgba(96, 165, 250, 0.14)",
    buttonBorder: "rgba(148, 163, 184, 0.22)",
    dotRest: [203, 213, 225],
    dotMid: [96, 165, 250],
    dotWarm: [253, 230, 138],
    dotBaseAlpha: 0.7,
    grainOpacity: 0.03,
  },
  paper: {
    background: "#f4f1ea",
    border: "rgba(24, 24, 27, 0.12)",
    glow: "none",
    text: "#18181b",
    heading: "#52525b",
    muted: "#52525b",
    link: "#27272a",
    linkHover: "#09090b",
    accent: "#ea580c",
    buttonBg: "rgba(24, 24, 27, 0.04)",
    buttonHoverBg: "rgba(24, 24, 27, 0.09)",
    buttonBorder: "rgba(24, 24, 27, 0.16)",
    dotRest: [39, 39, 42],
    dotMid: [234, 88, 12],
    dotWarm: [220, 38, 38],
    dotBaseAlpha: 0.85,
    grainOpacity: 0.045,
  },
  ember: {
    background: "#130907",
    border: "rgba(251, 146, 60, 0.16)",
    glow: "radial-gradient(60% 50% at 50% 0%, rgba(234, 88, 12, 0.14) 0%, transparent 75%)",
    text: "#fff7ed",
    heading: "#fdba74",
    muted: "#d6b49c",
    link: "#fed7aa",
    linkHover: "#ffffff",
    accent: "#fb923c",
    buttonBg: "rgba(251, 146, 60, 0.08)",
    buttonHoverBg: "rgba(251, 146, 60, 0.18)",
    buttonBorder: "rgba(251, 146, 60, 0.24)",
    dotRest: [254, 215, 170],
    dotMid: [249, 115, 22],
    dotWarm: [254, 240, 138],
    dotBaseAlpha: 0.74,
    grainOpacity: 0.04,
  },
  cobalt: {
    background: "#050b18",
    border: "rgba(96, 165, 250, 0.16)",
    glow: "radial-gradient(60% 50% at 50% 0%, rgba(37, 99, 235, 0.16) 0%, transparent 75%)",
    text: "#eff6ff",
    heading: "#93c5fd",
    muted: "#94a3b8",
    link: "#dbeafe",
    linkHover: "#ffffff",
    accent: "#60a5fa",
    buttonBg: "rgba(59, 130, 246, 0.08)",
    buttonHoverBg: "rgba(59, 130, 246, 0.18)",
    buttonBorder: "rgba(96, 165, 250, 0.24)",
    dotRest: [191, 219, 254],
    dotMid: [59, 130, 246],
    dotWarm: [125, 211, 252],
    dotBaseAlpha: 0.75,
    grainOpacity: 0.035,
  },
};

const GRAIN_SVG_URI =
  "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

interface DotParticle {
  ox: number;
  oy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseRadius: number;
  alpha: number;
}

interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  speed: number;
  bandWidth: number;
  strength: number;
}

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

function mixRgb(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): [number, number, number] {
  return [
    lerpChannel(c1[0], c2[0], t),
    lerpChannel(c1[1], c2[1], t),
    lerpChannel(c1[2], c2[2], t),
  ];
}

export function HalftoneWordmarkFooter({
  wordmark = "OBSERVEX",
  studioLine = "REST INGESTION · MCP NATIVE · REAL-TIME TELEMETRY",
  brandSlot,
  description = "Real-time API monitoring and observability for modern engineering teams. Track every request, every endpoint, every millisecond.",
  columns = [],
  copyright = "© 2026 ObserveX. All rights reserved.",
  tagline = "Built for engineers who ship.",
  interactionHint = "Move pointer or click wordmark",
  backToTopLabel = "Back to top",
  onBackToTop,
  renderLink,
  preset = "observex",
  dotSpacing,
  repulseRadius,
  repulseStrength = 4.2,
  showGrain = true,
  className,
  style,
}: HalftoneWordmarkFooterProps) {
  const palette = useMemo(() => PRESETS[preset] ?? PRESETS.observex, [preset]);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<DotParticle[]>([]);
  const shockRingsRef = useRef<ShockRing[]>([]);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });
  const rafRef = useRef<number | null>(null);
  const isVisibleRef = useRef<boolean>(true);
  const reducedMotionRef = useRef<boolean>(false);
  const stageSizeRef = useRef<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  const handleScrollTop = useCallback(() => {
    if (onBackToTop) {
      onBackToTop();
      return;
    }
    const win = window as Window & {
      __lenis?: { scrollTo: (target: number, opts?: Record<string, unknown>) => void } | null;
    };
    if (win.__lenis && typeof win.__lenis.scrollTo === "function") {
      win.__lenis.scrollTo(0);
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [onBackToTop]);

  const drawFrame = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number, now: number) => {
      ctx.clearRect(0, 0, width, height);

      const particles = particlesRef.current;
      const shockRings = shockRingsRef.current;
      const pointer = pointerRef.current;

      const rRadius = repulseRadius ?? Math.max(88, Math.min(138, width * 0.095));
      const rRadiusSq = rRadius * rRadius;
      const springK = 0.085;
      const damping = 0.83;

      // Advance shock rings and draw subtle wave halos
      for (let i = shockRings.length - 1; i >= 0; i--) {
        const ring = shockRings[i];
        ring.radius += ring.speed;
        const progress = ring.radius / ring.maxRadius;
        if (progress >= 1) {
          shockRings.splice(i, 1);
          continue;
        }
        const ringFade = 1 - progress;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${palette.dotMid[0]}, ${palette.dotMid[1]}, ${palette.dotMid[2]}, ${(
          ringFade * 0.24
        ).toFixed(3)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      let hasMotion = shockRings.length > 0 || pointer.active;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (!reducedMotionRef.current) {
          // Pointer repulsion force
          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < rRadiusSq && distSq > 0.01) {
              const dist = Math.sqrt(distSq);
              const falloff = 1 - dist / rRadius;
              const impulse = falloff * falloff * repulseStrength;
              p.vx += (dx / dist) * impulse;
              p.vy += (dy / dist) * impulse;
            }
          }

          // Expanding shock-ring impulses
          for (let r = 0; r < shockRings.length; r++) {
            const ring = shockRings[r];
            const dx = p.x - ring.x;
            const dy = p.y - ring.y;
            const dist = Math.hypot(dx, dy);
            const delta = Math.abs(dist - ring.radius);
            if (delta < ring.bandWidth && dist > 0.01) {
              const ringFade = 1 - ring.radius / ring.maxRadius;
              const bandFactor = 1 - delta / ring.bandWidth;
              const impulse = bandFactor * ring.strength * ringFade * 0.36;
              p.vx += (dx / dist) * impulse;
              p.vy += (dy / dist) * impulse;
            }
          }

          // Spring return toward rest origin
          p.vx = (p.vx + (p.ox - p.x) * springK) * damping;
          p.vy = (p.vy + (p.oy - p.y) * springK) * damping;
          p.x += p.vx;
          p.y += p.vy;
        } else {
          p.x = p.ox;
          p.y = p.oy;
          p.vx = 0;
          p.vy = 0;
        }

        const disp = Math.hypot(p.x - p.ox, p.y - p.oy);
        const speed = Math.hypot(p.vx, p.vy);

        if (disp > 0.04 || speed > 0.04) {
          hasMotion = true;
        } else if (!pointer.active && shockRings.length === 0) {
          p.x = p.ox;
          p.y = p.oy;
          p.vx = 0;
          p.vy = 0;
        }

        const heat = reducedMotionRef.current
          ? 0
          : Math.min(1, disp / 22 + speed / 7.5);

        let rgb: [number, number, number];
        if (heat < 0.02) {
          rgb = palette.dotRest;
        } else if (heat < 0.48) {
          rgb = mixRgb(palette.dotRest, palette.dotMid, heat / 0.48);
        } else {
          rgb = mixRgb(palette.dotMid, palette.dotWarm, (heat - 0.48) / 0.52);
        }

        const radius = p.baseRadius * (1 + heat * 0.46);
        const alpha = Math.min(1, p.alpha + heat * 0.28);

        ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Subtle ambient shimmer pulse when completely idle is intentionally skipped
      // so idle CPU stays at 0% and dots remain crisply printed.
      void now;
      return hasMotion;
    },
    [palette, repulseRadius, repulseStrength]
  );

  const scheduleLoop = useCallback(() => {
    if (rafRef.current !== null) return;

    const tick = (now: number) => {
      rafRef.current = null;
      if (!isVisibleRef.current) return;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const { width, height } = stageSizeRef.current;
      if (width <= 0 || height <= 0) return;

      const keepRunning = drawFrame(ctx, width, height, now);
      if (keepRunning && !reducedMotionRef.current) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [drawFrame]);

  const buildWordmarkGrid = useCallback(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const rect = stage.getBoundingClientRect();
    const width = Math.floor(rect.width);
    const height = Math.floor(rect.height);
    if (width <= 0 || height <= 0) return;

    stageSizeRef.current = { width, height };

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Offscreen rasterization of the oversized cropped wordmark
    const offscreen = document.createElement("canvas");
    offscreen.width = width;
    offscreen.height = height;
    const offCtx = offscreen.getContext("2d", { willReadFrequently: true });
    if (!offCtx) return;

    const fontFamily = "'Host Grotesk', 'Poppins', -apple-system, BlinkMacSystemFont, sans-serif";
    const refSize = 120;
    offCtx.font = `800 ${refSize}px ${fontFamily}`;
    const refMetrics = offCtx.measureText(wordmark);
    const targetWidth = Math.min(width * 0.94, 1360);
    const fittedByWidth = (targetWidth / Math.max(refMetrics.width, 1)) * refSize;
    const fittedFontSize = Math.min(fittedByWidth, height * 1.38);

    offCtx.clearRect(0, 0, width, height);
    offCtx.font = `800 ${fittedFontSize}px ${fontFamily}`;
    offCtx.textAlign = "center";
    offCtx.textBaseline = "alphabetic";
    offCtx.fillStyle = "#ffffff";

    const finalMetrics = offCtx.measureText(wordmark);
    const ascent = finalMetrics.actualBoundingBoxAscent || fittedFontSize * 0.72;
    // Place baseline intentionally below the bottom edge so ~18% of the wordmark is cleanly cropped
    const cropOffset = ascent * 0.175;
    const baselineY = height + cropOffset;

    offCtx.fillText(wordmark, width / 2, baselineY);

    const imageData = offCtx.getImageData(0, 0, width, height).data;
    const step =
      dotSpacing ??
      (width < 520 ? 5.25 : width < 960 ? 6.75 : width < 1360 ? 8 : 8.8);
    const baseRadius = step * 0.345;
    const nextParticles: DotParticle[] = [];

    for (let y = step * 0.5; y < height; y += step) {
      const rowRatio = y / height;
      // Subtle printed halftone vertical fade: crisp at top, slightly richer ink weight near crop
      const rowModulation = 0.88 + rowRatio * 0.14;

      for (let x = step * 0.5; x < width; x += step) {
        const px = Math.min(width - 1, Math.round(x));
        const py = Math.min(height - 1, Math.round(y));
        const idx = (py * width + px) * 4;
        const alphaByte = imageData[idx + 3];

        if (alphaByte > 36) {
          const coverage = alphaByte / 255;
          const r = baseRadius * (0.55 + 0.45 * coverage) * rowModulation;
          nextParticles.push({
            ox: x,
            oy: y,
            x,
            y,
            vx: 0,
            vy: 0,
            baseRadius: r,
            alpha: palette.dotBaseAlpha * (0.58 + 0.42 * coverage),
          });
        }
      }
    }

    particlesRef.current = nextParticles;
    drawFrame(ctx, width, height, performance.now());
  }, [dotSpacing, drawFrame, palette.dotBaseAlpha, wordmark]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = media.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotionRef.current = e.matches;
      buildWordmarkGrid();
    };
    media.addEventListener("change", onMotionChange);

    buildWordmarkGrid();

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        buildWordmarkGrid();
      });
    }

    const stage = stageRef.current;
    const resizeObserver =
      typeof ResizeObserver !== "undefined" && stage
        ? new ResizeObserver(() => {
            buildWordmarkGrid();
          })
        : null;
    if (resizeObserver && stage) {
      resizeObserver.observe(stage);
    }

    const intersectionObserver =
      typeof IntersectionObserver !== "undefined" && stage
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries.some((entry) => entry.isIntersecting);
              isVisibleRef.current = visible;
              if (visible) {
                scheduleLoop();
              }
            },
            { threshold: 0.01 }
          )
        : null;
    if (intersectionObserver && stage) {
      intersectionObserver.observe(stage);
    }

    return () => {
      media.removeEventListener("change", onMotionChange);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [buildWordmarkGrid, scheduleLoop]);

  const updatePointerFromClient = (clientX: number, clientY: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    pointerRef.current = {
      x: clientX - rect.left,
      y: clientY - rect.top,
      active: true,
    };
    scheduleLoop();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotionRef.current) return;
    updatePointerFromClient(e.clientX, e.clientY);
  };

  const handlePointerLeave = () => {
    pointerRef.current.active = false;
    scheduleLoop();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotionRef.current) return;
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const { width } = stageSizeRef.current;

    shockRingsRef.current.push({
      x,
      y,
      radius: 4,
      maxRadius: Math.max(width * 0.48, 360),
      speed: Math.max(width * 0.011, 8),
      bandWidth: 44,
      strength: 12,
    });
    pointerRef.current = { x, y, active: true };
    scheduleLoop();
  };

  const defaultLinkClass =
    "hf-link group inline-flex items-center gap-1.5 text-[0.82rem] font-normal tracking-[0.01em] hover:translate-x-1 rounded-sm py-0.5";

  return (
    <footer
      className={cn("hf-root relative w-full overflow-hidden", className)}
      style={{
        background: palette.background,
        borderTop: `1px solid ${palette.border}`,
        color: palette.text,
        "--hf-link": palette.link,
        "--hf-link-hover": palette.linkHover,
        "--hf-accent": palette.accent,
        "--hf-text": palette.text,
        "--hf-btn-bg": palette.buttonBg,
        "--hf-btn-hover-bg": palette.buttonHoverBg,
        "--hf-btn-border": palette.buttonBorder,
        ...style,
      } as React.CSSProperties}
    >
      <style>{`
        .hf-root .hf-link,
        .hf-root .hf-link:link,
        .hf-root .hf-link:visited {
          color: var(--hf-link, #cbd5e1);
          transition: color 0.18s ease, transform 0.18s ease;
        }
        .hf-root .hf-link:hover,
        .hf-root .hf-link:focus-visible {
          color: var(--hf-link-hover, #ffffff);
        }
        .hf-root .hf-link:focus-visible,
        .hf-root .hf-top-btn:focus-visible {
          outline: 2px solid var(--hf-accent, #a78bfa);
          outline-offset: 3px;
        }
        .hf-root .hf-top-btn {
          color: var(--hf-text, #f8fafc);
          background: var(--hf-btn-bg, rgba(255, 255, 255, 0.04));
          border: 1px solid var(--hf-btn-border, rgba(255, 255, 255, 0.12));
          transition: background-color 0.2s ease, border-color 0.2s ease, transform 0.2s ease;
        }
        .hf-root .hf-top-btn:hover {
          background: var(--hf-btn-hover-bg, rgba(167, 139, 250, 0.14));
          border-color: var(--hf-accent, #a78bfa);
        }
      `}</style>
      {/* Ambient top lighting wash */}
      {palette.glow !== "none" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-72"
          style={{ background: palette.glow }}
        />
      )}

      {/* Subtle print grain texture */}
      {showGrain && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mix-blend-overlay"
          style={{
            backgroundImage: GRAIN_SVG_URI,
            opacity: palette.grainOpacity,
          }}
        />
      )}

      {/* Upper editorial navigation & studio bar */}
      <div className="relative z-10 mx-auto max-w-[1120px] px-6 pt-12 pb-6 sm:px-10 sm:pt-14 sm:pb-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12 md:gap-8">
          {/* Brand & studio info */}
          <div className="md:col-span-5 flex flex-col justify-between gap-5">
            <div>
              {brandSlot ? (
                <div className="mb-4">{brandSlot}</div>
              ) : (
                <div
                  className="mb-3 text-lg font-bold tracking-tight"
                  style={{ fontFamily: "var(--font-display, 'Host Grotesk', sans-serif)" }}
                >
                  {wordmark}
                </div>
              )}
              <p
                className="max-w-[300px] text-[0.8rem] leading-[1.65]"
                style={{
                  color: palette.muted,
                  fontFamily: "var(--font-body, 'Poppins', sans-serif)",
                }}
              >
                {description}
              </p>
            </div>

            {studioLine && (
              <div
                className="inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-[0.68rem] tracking-[0.09em] uppercase"
                style={{
                  fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
                  color: palette.heading,
                  background: "rgba(255, 255, 255, 0.03)",
                  border: `1px solid ${palette.border}`,
                }}
              >
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: "#34d399" }}
                />
                <span>{studioLine}</span>
              </div>
            )}
          </div>

          {/* Tracked link columns */}
          <div className="md:col-span-7 grid grid-cols-2 gap-8 sm:grid-cols-3">
            {columns.map((col) => (
              <nav
                key={col.heading}
                aria-label={col.heading}
                className="flex flex-col"
              >
                <h3
                  className="mb-3.5 text-[0.68rem] font-semibold tracking-[0.14em] uppercase"
                  style={{
                    fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
                    color: palette.heading,
                  }}
                >
                  {col.heading}
                </h3>
                <ul className="flex list-none flex-col gap-2 m-0 p-0">
                  {col.items.map((item) => (
                    <li key={`${col.heading}-${item.label}`}>
                      {renderLink ? (
                        renderLink(item, defaultLinkClass)
                      ) : (
                        <a
                          href={item.href}
                          onClick={item.onClick}
                          className={defaultLinkClass}
                          style={{
                            fontFamily: "var(--font-body, 'Poppins', sans-serif)",
                          }}
                          {...(item.external
                            ? { target: "_blank", rel: "noopener noreferrer" }
                            : {})}
                        >
                          <span>{item.label}</span>
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        {/* Meta strip + Back to top */}
        <div
          className="mt-10 flex flex-col items-start justify-between gap-4 pt-5 sm:mt-12 sm:flex-row sm:items-center"
          style={{ borderTop: `1px solid ${palette.border}` }}
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <p
              className="m-0 text-[0.74rem]"
              style={{
                color: palette.muted,
                fontFamily: "var(--font-body, 'Poppins', sans-serif)",
              }}
            >
              {copyright}
            </p>
            {tagline && (
              <span
                className="text-[0.72rem] font-medium"
                style={{
                  color: palette.accent,
                  fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
                }}
              >
                {tagline}
              </span>
            )}
          </div>

          <div className="flex w-full items-center justify-between gap-4 sm:w-auto sm:justify-end">
            {interactionHint && (
              <span
                className="hidden lg:inline-block text-[0.68rem] tracking-[0.06em]"
                style={{
                  color: palette.muted,
                  fontFamily: "var(--font-mono, 'JetBrains Mono', monospace)",
                }}
              >
                {interactionHint}
              </span>
            )}
            <button
              type="button"
              onClick={handleScrollTop}
              aria-label={backToTopLabel}
              className="hf-top-btn group inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[0.74rem] font-medium cursor-pointer"
              style={{
                fontFamily: "var(--font-body, 'Poppins', sans-serif)",
              }}
            >
              <span>{backToTopLabel}</span>
              <ArrowUp
                size={13}
                aria-hidden="true"
                className="transition-transform duration-200 group-hover:-translate-y-0.5"
              />
            </button>
          </div>
        </div>
      </div>

      {/* Oversized bottom-cropped interactive halftone wordmark */}
      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onPointerDown={handlePointerDown}
        className="relative z-10 w-full select-none overflow-hidden h-[112px] sm:h-[168px] md:h-[218px] lg:h-[258px]"
        style={{
          cursor: "crosshair",
          touchAction: "pan-y",
        }}
      >
        <span className="sr-only">{wordmark}</span>
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="block h-full w-full"
        />
      </div>
    </footer>
  );
}

export default HalftoneWordmarkFooter;
