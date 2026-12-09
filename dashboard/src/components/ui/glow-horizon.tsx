"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { Portal } from "./Portal";

export type GlowHorizonVariant = "top" | "bottom" | "left" | "right";

export interface GlowHorizonProps {
  className?: string;
  variant?: GlowHorizonVariant;
}

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const DURATION = 2;

const VARIANTS: Record<
  GlowHorizonVariant,
  { axis: "x" | "y"; scaleAxis: "scaleX" | "scaleY"; enterPct: string; restPct: string }
> = {
  top: { axis: "y", scaleAxis: "scaleY", enterPct: "-100%", restPct: "-50%" },
  bottom: { axis: "y", scaleAxis: "scaleY", enterPct: "100%", restPct: "50%" },
  left: { axis: "x", scaleAxis: "scaleX", enterPct: "100%", restPct: "50%" },
  right: { axis: "x", scaleAxis: "scaleX", enterPct: "-100%", restPct: "-50%" },
};

interface ArcProps {
  variant: GlowHorizonVariant;
  color: string;
  size: string;
  initialOffset?: string;
  blur?: number;
  boxShadow?: string;
  delay: number;
  reducedMotion?: boolean;
}

function Arc({
  variant,
  color,
  size,
  initialOffset,
  blur,
  boxShadow,
  delay,
  reducedMotion = false,
}: ArcProps) {
  const scale = parseFloat(size) / 100;
  const { axis, enterPct } = VARIANTS[variant];
  const sign = enterPct.startsWith("-") ? -1 : 1;
  const offset =
    !reducedMotion && initialOffset
      ? `${sign * Math.abs(parseFloat(initialOffset) - 50)}%`
      : undefined;

  return (
    <motion.div
      aria-hidden={true}
      className="absolute inset-0 rounded-[100%]"
      style={{
        scale,
        background: color,
        ...(blur !== undefined && { filter: `blur(${blur}px)` }),
        ...(boxShadow && { boxShadow }),
      }}
      initial={offset ? { [axis]: offset } : false}
      animate={offset ? { [axis]: 0 } : undefined}
      transition={{ duration: DURATION, ease: EASE, delay }}
    />
  );
}

export function GlowHorizon({ className, variant = "top" }: GlowHorizonProps) {
  const shouldReduceMotion = useReducedMotion() ?? false;
  const { axis, scaleAxis, enterPct, restPct } = VARIANTS[variant];
  const isVertical = variant === "top" || variant === "bottom";

  return (
    <div
      className={cn(
        isVertical
          ? "absolute top-0 left-1/2 -translate-x-1/2 h-full w-[max(100%,110vh)] pointer-events-none"
          : "absolute inset-0 w-full h-full pointer-events-none",
        className
      )}
    >
      <motion.div
        className="relative w-full h-full"
        style={{ isolation: "isolate" }}
        initial={
          shouldReduceMotion
            ? { [axis]: restPct, [scaleAxis]: 1, opacity: 0 }
            : {
                [axis]: enterPct,
                [scaleAxis]: 1.5,
                opacity: 0,
                filter: "blur(15px)",
              }
        }
        animate={{
          [axis]: restPct,
          [scaleAxis]: 1,
          opacity: 1,
          filter: "blur(0px)",
        }}
        transition={
          shouldReduceMotion
            ? { duration: 0.35, ease: "easeOut" }
            : { duration: DURATION, ease: EASE }
        }
      >
        <Arc
          variant={variant}
          color="#FFFFFF"
          size="132%"
          boxShadow="0px -4px 23px 0px #ffffffb5"
          delay={1.2}
          reducedMotion={shouldReduceMotion}
        />
        <Arc
          variant={variant}
          color="#A558FB"
          size="120%"
          initialOffset="10%"
          blur={31}
          delay={0.6}
          reducedMotion={shouldReduceMotion}
        />
        <Arc
          variant={variant}
          color="#4922E5"
          size="124%"
          initialOffset="10%"
          blur={21}
          delay={0}
          reducedMotion={shouldReduceMotion}
        />
        <Arc
          variant={variant}
          color="#000"
          size="120%"
          initialOffset="10%"
          blur={51}
          delay={0}
          reducedMotion={shouldReduceMotion}
        />
      </motion.div>
    </div>
  );
}

function centerDelay(index: number, length: number, step: number) {
  return Math.abs(index - (length - 1) / 2) * step;
}

export interface AnimatedTitleProps {
  open: boolean;
  line1?: string;
  line2?: string;
  line1Color?: string;
  line2Color?: string;
  className?: string;
}

export function AnimatedTitle({
  open,
  line1 = "Welcome to the",
  line2 = "AI-Powered World",
  line1Color = "#ffffff",
  line2Color = "#4922E5",
  className,
}: AnimatedTitleProps) {
  const shouldReduceMotion = useReducedMotion() ?? false;
  const chars1 = useMemo(() => line1.split(""), [line1]);
  const chars2 = useMemo(() => line2.split(""), [line2]);

  if (shouldReduceMotion) {
    return (
      <motion.p
        className={cn(
          "text-[clamp(2.5rem,7.2vw,5.25rem)] font-extrabold text-center leading-[1.08] tracking-[-0.01em] px-4",
          className
        )}
        style={{ fontFamily: "'Host Grotesk', 'Poppins', sans-serif" }}
        initial={{ opacity: 0 }}
        animate={open ? { opacity: 1 } : { opacity: 0 }}
        transition={{ duration: 0.35, ease: "easeOut" }}
      >
        <span className="block" style={{ color: line1Color }}>
          {line1}
        </span>
        <span className="block" style={{ color: line2Color }}>
          {line2}
        </span>
      </motion.p>
    );
  }

  return (
    <p
      className={cn(
        "text-[clamp(2.5rem,7.2vw,5.25rem)] font-extrabold text-center leading-[1.08] tracking-[-0.01em] px-4",
        className
      )}
      style={{ fontFamily: "'Host Grotesk', 'Poppins', sans-serif" }}
    >
      <span className="block">
        {chars1.map((char, idx) => (
          <motion.span
            key={`l1-${idx}`}
            style={{ display: "inline-block", whiteSpace: "pre", transition: "none" }}
            initial={{
              opacity: 0,
              scale: 4,
              filter: "blur(10px)",
              color: "#b1b1b1",
            }}
            animate={
              open
                ? {
                    opacity: 1,
                    scale: 1,
                    filter: "blur(0px)",
                    color: line1Color,
                  }
                : {}
            }
            transition={{
              duration: 2,
              ease: EASE,
              delay: centerDelay(idx, chars1.length, 0.04),
            }}
          >
            {char}
          </motion.span>
        ))}
      </span>
      <span className="block">
        {chars2.map((char, idx) => (
          <motion.span
            key={`l2-${idx}`}
            style={{ display: "inline-block", whiteSpace: "pre", transition: "none" }}
            initial={{
              opacity: 0,
              scale: 4,
              filter: "blur(12px)",
              color: "#b1b1b1",
            }}
            animate={
              open
                ? {
                    opacity: 1,
                    scale: 1,
                    filter: "blur(0px)",
                    color: line2Color,
                  }
                : {}
            }
            transition={{
              duration: 2,
              ease: EASE,
              delay: 0.3 + centerDelay(idx, chars2.length, 0.04),
            }}
          >
            {char}
          </motion.span>
        ))}
      </span>
    </p>
  );
}

export interface GlowHorizonWelcomeProps {
  open: boolean;
  onComplete: () => void;
  durationMs?: number;
  line1?: string;
  line2?: string;
}

export function GlowHorizonWelcome({
  open,
  onComplete,
  durationMs = 3400,
  line1 = "Welcome to",
  line2 = "ObserveX",
}: GlowHorizonWelcomeProps) {
  const location = useLocation();
  const { isLoading, isAuthenticated } = useAuth();
  const shouldReduceMotion = useReducedMotion() ?? false;
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const isLandingRoute = location.pathname === "/" && !isLoading && !isAuthenticated;

  const finish = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current();
  };

  useEffect(() => {
    if (!open) return;
    completedRef.current = false;

    if (!isLandingRoute) {
      finish();
      return;
    }

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const activeDuration = shouldReduceMotion ? Math.min(durationMs, 1200) : durationMs;
    const timer = window.setTimeout(finish, activeDuration);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        finish();
      }
    };

    let wheelArmed = false;
    const armTimer = window.setTimeout(() => {
      wheelArmed = true;
    }, 300);

    const handleScrollIntent = () => {
      if (wheelArmed) finish();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("wheel", handleScrollIntent, { passive: true });
    window.addEventListener("touchmove", handleScrollIntent, { passive: true });

    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(timer);
      window.clearTimeout(armTimer);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("wheel", handleScrollIntent);
      window.removeEventListener("touchmove", handleScrollIntent);
    };
  }, [open, isLandingRoute, shouldReduceMotion, durationMs]);

  if (!isLandingRoute) {
    return null;
  }

  return (
    <Portal>
      <AnimatePresence>
        {open && (
          <motion.div
            key="landing-glow-horizon-welcome"
            role="dialog"
            aria-label="Welcome animation"
            className="fixed inset-0 z-[1200] h-[100dvh] w-screen overflow-hidden bg-[#050507] cursor-pointer select-none"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{
              opacity: 0,
              filter: shouldReduceMotion ? "none" : "blur(8px)",
              pointerEvents: "none",
              transition: { duration: shouldReduceMotion ? 0.25 : 0.55, ease: EASE },
            }}
            onClick={finish}
          >
            <GlowHorizon variant="top" />

            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <AnimatedTitle
                open={true}
                line1={line1}
                line2={line2}
                line1Color="#ffffff"
                line2Color="#4922E5"
              />
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                finish();
              }}
              className="absolute bottom-7 right-7 z-10 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-white/60 backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white"
              aria-label="Skip welcome animation"
            >
              Skip
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </Portal>
  );
}

export default GlowHorizon;
