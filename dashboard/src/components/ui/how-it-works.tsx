"use client";

import React from "react";
import { motion, MotionConfig, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";

export type WorkflowColorTheme = "purple" | "blue" | "amber" | "emerald";

export interface HowItWorksStep {
  number?: string;
  title: string;
  description: string;
  tag?: string;
  icon?: React.ReactNode;
  colorTheme?: WorkflowColorTheme;
  colors?: {
    bg: string;
    text: string;
    border: string;
    pill?: string;
  };
}

export interface StepPosition {
  className?: string;
  rotate?: string;
}

export interface HowItWorksProps {
  steps?: HowItWorksStep[];
  className?: string;
  stepPositions?: StepPosition[];
}

const THEME_TOKENS: Record<
  WorkflowColorTheme,
  { bg: string; text: string; border: string; pill: string; pin: string }
> = {
  purple: {
    bg: "bg-purple-50/90",
    text: "text-purple-700",
    border: "border-purple-200/80",
    pill: "bg-purple-100/80 text-purple-800 border-purple-200/80",
    pin: "text-purple-600",
  },
  blue: {
    bg: "bg-blue-50/90",
    text: "text-blue-700",
    border: "border-blue-200/80",
    pill: "bg-blue-100/80 text-blue-800 border-blue-200/80",
    pin: "text-blue-600",
  },
  amber: {
    bg: "bg-amber-50/90",
    text: "text-amber-700",
    border: "border-amber-200/80",
    pill: "bg-amber-100/80 text-amber-800 border-amber-200/80",
    pin: "text-amber-600",
  },
  emerald: {
    bg: "bg-emerald-50/90",
    text: "text-emerald-700",
    border: "border-emerald-200/80",
    pill: "bg-emerald-100/80 text-emerald-800 border-emerald-200/80",
    pin: "text-emerald-600",
  },
};

const DEFAULT_POSITIONS: StepPosition[] = [
  {
    className: "md:absolute md:top-0 md:left-[1%] lg:left-[8%]",
    rotate: "md:-rotate-3",
  },
  {
    className: "md:absolute md:top-[115px] md:right-[1%] lg:right-[8%]",
    rotate: "md:rotate-3",
  },
  {
    className: "md:absolute md:top-[340px] md:left-[2%] lg:left-[10%]",
    rotate: "md:rotate-2",
  },
  {
    className: "md:absolute md:top-[460px] md:right-[1%] lg:right-[8%]",
    rotate: "md:-rotate-2",
  },
];

function PushPin({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path stroke="none" d="M0 0h24v24H0z" fill="none" />
      <path d="M16 3a1 1 0 0 1 .117 1.993l-.117 .007v4.764l1.894 3.789a1 1 0 0 1 .1 .331l.006 .116v2a1 1 0 0 1 -.883 .993l-.117 .007h-4v4a1 1 0 0 1 -1.993 .117l-.007 -.117v-4h-4a1 1 0 0 1 -.993 -.883l-.007 -.117v-2a1 1 0 0 1 .06 -.34l.046 -.107l1.894 -3.791v-4.762a1 1 0 0 1 -.117 -1.993l.117 -.007h8z" />
    </svg>
  );
}

interface StepCardProps {
  step: HowItWorksStep;
  index: number;
  position: StepPosition;
}

function StepCard({
  step,
  index,
  position,
  reduceMotion,
}: StepCardProps & { reduceMotion: boolean }) {
  const theme = THEME_TOKENS[step.colorTheme ?? "purple"];
  const bg = step.colors?.bg ?? theme.bg;
  const text = step.colors?.text ?? theme.text;
  const border = step.colors?.border ?? theme.border;
  const pill = step.colors?.pill ?? theme.pill;
  const numberLabel = step.number ?? `0${index + 1}`;
  const swayDir = index % 2 === 0 ? 1 : -1;

  return (
    <motion.div
      initial={{ opacity: 0, y: 26, scale: 0.96 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{
        duration: 0.55,
        delay: index * 0.08,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={cn(
        "group relative z-10 mx-auto w-full max-w-[420px] md:mx-0 md:max-w-none md:w-[272px] lg:w-[315px] transition-all duration-300",
        "hover:z-30 md:hover:rotate-0 md:hover:-translate-y-1.5 hover:scale-[1.02]",
        position.rotate,
        position.className
      )}
    >
      <motion.div
        animate={
          reduceMotion
            ? undefined
            : {
                y: [0, -5, 0],
                rotate: [0, 0.85 * swayDir, 0],
              }
        }
        transition={
          reduceMotion
            ? undefined
            : {
                duration: 4.6 + index * 0.35,
                delay: index * 0.5,
                repeat: Infinity,
                ease: "easeInOut",
              }
        }
        style={{ transformOrigin: "50% 14px" }}
        className="rounded-[22px] border border-slate-200/90 bg-white p-2 shadow-[0_14px_34px_-12px_rgba(16,0,43,0.12)] transition-shadow duration-300 group-hover:shadow-[0_22px_48px_-12px_rgba(124,58,237,0.22)]"
      >
        {/* Pinned header mark */}
        <div className="flex justify-center pt-1 pb-2.5">
          <PushPin
            className={cn(
              "h-6 w-6 transition-transform duration-300 group-hover:scale-110",
              theme.pin
            )}
          />
        </div>

        {/* Tinted inner note card */}
        <div
          className={cn(
            "relative flex flex-col justify-between overflow-hidden rounded-[15px] border p-4 sm:p-5",
            bg,
            border
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={cn(
                "font-mono text-2xl font-bold tracking-tight",
                text
              )}
            >
              {numberLabel}
            </span>
            {step.icon && (
              <span
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-lg border bg-white/80",
                  border,
                  text
                )}
              >
                {step.icon}
              </span>
            )}
          </div>

          <div className="mt-4">
            <h3
              className="text-lg font-bold leading-tight tracking-[-0.02em] text-slate-900"
              style={{ fontFamily: "'Host Grotesk', sans-serif" }}
            >
              {step.title}
            </h3>
            <p className="mt-1.5 text-[13px] leading-[1.55] text-slate-600">
              {step.description}
            </p>
          </div>

          {step.tag && (
            <div className="mt-4 pt-3 border-t border-black/[0.06]">
              <span
                className={cn(
                  "inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold",
                  pill
                )}
              >
                {step.tag}
              </span>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

export function HowItWorks({
  steps = [],
  className,
  stepPositions,
}: HowItWorksProps) {
  const reduceMotion = Boolean(useReducedMotion());
  const positions = stepPositions ?? DEFAULT_POSITIONS;
  const count = steps.length;

  const height =
    count <= 1
      ? 310
      : count === 2
        ? 410
        : count === 3
          ? 620
          : count === 4
            ? 725
            : 980;

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cn("relative overflow-hidden bg-white pt-4 pb-6 md:pt-5 md:pb-8", className)}
        style={{ fontFamily: "'Host Grotesk', sans-serif" }}
      >
        {/* Ruled horizontal blueprint lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.55]"
          style={{
            backgroundImage:
              "linear-gradient(to bottom, rgba(15, 23, 42, 0.05) 1px, transparent 1px)",
            backgroundSize: "100% 32px",
          }}
        />
        {/* Edge vignettes so ruled lines softly dissolve */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-white to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 w-1/4 bg-gradient-to-l from-white to-transparent"
        />

        <div className="relative z-10 mx-auto max-w-5xl px-2 sm:px-6">
          <div
            className="relative mx-auto flex h-auto w-full max-w-[960px] flex-col md:block md:h-[var(--md-height)]"
            style={{ "--md-height": `${height}px` } as React.CSSProperties}
          >
            {/* Animated dashed S-curve connecting pinned cards on desktop/tablet */}
            {count > 1 && (
              <svg
                className="pointer-events-none absolute top-0 left-0 z-0 hidden h-full w-full md:block"
                viewBox={`0 0 1000 ${height}`}
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <motion.path
                  d={
                    count === 2
                      ? "M 240 128 C 470 128, 530 242, 760 242"
                      : count === 3
                        ? "M 240 128 C 470 128, 530 242, 760 242 C 900 242, 120 390, 260 468"
                        : "M 240 128 C 470 128, 530 242, 760 242 C 900 242, 120 390, 260 468 C 480 468, 530 588, 760 588"
                  }
                  stroke="rgba(124, 58, 237, 0.36)"
                  strokeWidth="2.2"
                  strokeDasharray="8 6"
                  fill="none"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  initial={{ strokeDashoffset: 0 }}
                  animate={{ strokeDashoffset: -140 }}
                  transition={{
                    duration: 3.2,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                />
              </svg>
            )}

            {steps.map((step, index) => (
              <React.Fragment key={step.title}>
                <StepCard
                  step={step}
                  index={index}
                  position={positions[index % positions.length]}
                  reduceMotion={reduceMotion}
                />
                {index < steps.length - 1 && (
                  <div
                    aria-hidden="true"
                    className="mx-auto my-2 h-6 w-px border-l-2 border-dashed border-purple-400/50 md:hidden"
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}

export default HowItWorks;
