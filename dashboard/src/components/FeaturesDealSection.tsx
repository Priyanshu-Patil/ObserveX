"use client";

import type { ReactNode } from "react";
import { CardDeal, type DealCard } from "@/components/ui/card-deal";

type FeatureItem = {
  title: string;
  desc: string;
  svg: ReactNode;
};

const INK_LINE = "color-mix(in srgb, var(--deal-ink, #0a0a0b) 22%, transparent)";
const INK_SOFT = "color-mix(in srgb, var(--deal-ink, #0a0a0b) 8%, transparent)";
const ACCENT = "color-mix(in srgb, var(--deal-ink, #5b21b6) 86%, #7c3aed)";
const ACCENT_FILL = "color-mix(in srgb, var(--deal-ink, #6d28d9) 13%, transparent)";
const ACCENT_MID = "color-mix(in srgb, var(--deal-ink, #6d28d9) 34%, transparent)";

const OBSERVEX_FEATURES: FeatureItem[] = [
  {
    title: "Real-Time Monitoring",
    desc: "Track requests, latency, traffic spikes, and failures as they happen.",
    svg: (
      <svg viewBox="0 0 240 84" fill="none" className="h-full w-full" aria-hidden="true">
        <line x1="8" y1="22" x2="232" y2="22" stroke={INK_SOFT} strokeWidth="1" strokeDasharray="3 4" />
        <line x1="8" y1="44" x2="232" y2="44" stroke={INK_SOFT} strokeWidth="1" strokeDasharray="3 4" />
        <line x1="8" y1="66" x2="232" y2="66" stroke={INK_LINE} strokeWidth="1" />
        <path
          d="M8 60 H46 L58 38 L70 64 L84 18 L98 68 L112 42 L126 56 H162 L174 28 L186 60 H232 V66 H8 Z"
          fill={ACCENT_FILL}
        />
        <path
          d="M8 60 H46 L58 38 L70 64 L84 18 L98 68 L112 42 L126 56 H162 L174 28 L186 60 H232"
          stroke={ACCENT}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="84" cy="18" r="5" fill={ACCENT_FILL} />
        <circle cx="84" cy="18" r="2.5" fill={ACCENT} />
        <circle cx="174" cy="28" r="6" fill={ACCENT_FILL} />
        <circle cx="174" cy="28" r="2.75" fill={ACCENT} />
      </svg>
    ),
  },
  {
    title: "Error Detection",
    desc: "Identify failing endpoints early and trace issues before users notice.",
    svg: (
      <svg viewBox="0 0 240 84" fill="none" className="h-full w-full" aria-hidden="true">
        {/* Upstream request lanes */}
        <path d="M14 22 H74 C92 22, 96 42, 114 42 H148" stroke={INK_LINE} strokeWidth="1.6" strokeLinecap="round" />
        <path d="M14 42 H148" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" />
        <path d="M14 62 H74 C92 62, 96 42, 114 42" stroke={INK_LINE} strokeWidth="1.6" strokeLinecap="round" />
        {/* Healthy pass-through node */}
        <circle cx="54" cy="22" r="4" fill={INK_SOFT} stroke={INK_LINE} strokeWidth="1.4" />
        <circle cx="54" cy="62" r="4" fill={INK_SOFT} stroke={INK_LINE} strokeWidth="1.4" />
        {/* Isolated anomaly radar */}
        <circle cx="174" cy="42" r="26" fill={ACCENT_FILL} />
        <circle cx="174" cy="42" r="18" stroke={ACCENT_MID} strokeWidth="1.2" strokeDasharray="3 3" />
        <circle cx="174" cy="42" r="10" fill={ACCENT} />
        <path d="M174 37 V43" stroke="var(--deal-bg,#ffffff)" strokeWidth="2" strokeLinecap="round" />
        <circle cx="174" cy="46.5" r="1.2" fill="var(--deal-bg,#ffffff)" />
        {/* Outbound trace */}
        <path d="M200 42 H226" stroke={INK_LINE} strokeWidth="1.6" strokeLinecap="round" strokeDasharray="3 3" />
      </svg>
    ),
  },
  {
    title: "Endpoint Analytics",
    desc: "Inspect response times, p95 latency curves, and request volume trends.",
    svg: (
      <svg viewBox="0 0 240 84" fill="none" className="h-full w-full" aria-hidden="true">
        <line x1="12" y1="68" x2="228" y2="68" stroke={INK_LINE} strokeWidth="1.2" />
        {/* p99 soft band */}
        <path
          d="M12 58 C 44 54, 62 30, 94 34 C 126 38, 146 14, 178 22 C 202 28, 214 16, 228 18 V68 H12 Z"
          fill={ACCENT_FILL}
        />
        {/* p50 baseline curve */}
        <path
          d="M12 62 C 48 60, 74 52, 108 54 C 142 56, 170 46, 228 48"
          stroke={INK_LINE}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray="4 4"
        />
        {/* p95 primary curve */}
        <path
          d="M12 56 C 44 52, 62 28, 94 32 C 126 36, 146 14, 178 22 C 202 28, 214 16, 228 18"
          stroke={ACCENT}
          strokeWidth="2.3"
          strokeLinecap="round"
        />
        {/* Peak measurement marker */}
        <line x1="164" y1="18" x2="164" y2="68" stroke={ACCENT_MID} strokeWidth="1.2" strokeDasharray="2 3" />
        <circle cx="164" cy="18" r="5" fill={ACCENT_FILL} />
        <circle cx="164" cy="18" r="2.6" fill={ACCENT} />
      </svg>
    ),
  },
  {
    title: "API Key Management",
    desc: "Generate, scope, and rotate monitoring keys safely across environments.",
    svg: (
      <svg viewBox="0 0 240 84" fill="none" className="h-full w-full" aria-hidden="true">
        {/* Key ring + shaft */}
        <circle cx="52" cy="42" r="20" fill={ACCENT_FILL} stroke={ACCENT} strokeWidth="2" />
        <circle cx="52" cy="42" r="8" fill="var(--deal-bg,#ffffff)" stroke={ACCENT} strokeWidth="1.8" />
        <path d="M72 42 H138 V52 M118 42 V50 M128 42 V48" stroke={ACCENT} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        {/* Scoped environment nodes */}
        <path d="M148 42 H166 M166 20 V64 M166 20 H184 M166 42 H184 M166 64 H184" stroke={INK_LINE} strokeWidth="1.5" strokeLinecap="round" />
        <rect x="184" y="12" width="40" height="16" rx="8" fill={ACCENT_FILL} stroke={ACCENT_MID} strokeWidth="1.3" />
        <circle cx="194" cy="20" r="2.5" fill={ACCENT} />
        <rect x="184" y="34" width="40" height="16" rx="8" fill={INK_SOFT} stroke={INK_LINE} strokeWidth="1.3" />
        <circle cx="194" cy="42" r="2.5" fill={INK_LINE} />
        <rect x="184" y="56" width="40" height="16" rx="8" fill={INK_SOFT} stroke={INK_LINE} strokeWidth="1.3" />
        <circle cx="194" cy="64" r="2.5" fill={INK_LINE} />
      </svg>
    ),
  },
  {
    title: "Multi-Tenant Core",
    desc: "Organize multiple teams, services, and environments from one workspace.",
    svg: (
      <svg viewBox="0 0 240 84" fill="none" className="h-full w-full" aria-hidden="true">
        {/* Hub connectors */}
        <path d="M76 42 L114 20 M76 42 L114 42 M76 42 L114 64" stroke={INK_LINE} strokeWidth="1.6" strokeLinecap="round" />
        <path d="M150 20 L188 20 M150 42 L188 42 M150 64 L188 64" stroke={INK_LINE} strokeWidth="1.5" strokeLinecap="round" strokeDasharray="3 3" />
        {/* Central core */}
        <rect x="26" y="22" width="50" height="40" rx="10" fill={ACCENT_FILL} stroke={ACCENT} strokeWidth="2" />
        <circle cx="51" cy="42" r="7" fill={ACCENT} />
        {/* Tenant lanes */}
        <rect x="114" y="11" width="38" height="18" rx="6" fill={ACCENT_FILL} stroke={ACCENT} strokeWidth="1.5" />
        <rect x="114" y="33" width="38" height="18" rx="6" fill={INK_SOFT} stroke={INK_LINE} strokeWidth="1.5" />
        <rect x="114" y="55" width="38" height="18" rx="6" fill={INK_SOFT} stroke={INK_LINE} strokeWidth="1.5" />
        {/* Downstream service nodes */}
        <circle cx="198" cy="20" r="6" fill={ACCENT} />
        <circle cx="198" cy="42" r="6" fill={INK_SOFT} stroke={INK_LINE} strokeWidth="1.5" />
        <circle cx="198" cy="64" r="6" fill={INK_SOFT} stroke={INK_LINE} strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    title: "Observability Hub",
    desc: "See system-wide health, uptime, and throughput in a single view.",
    svg: (
      <svg viewBox="0 0 240 84" fill="none" className="h-full w-full" aria-hidden="true">
        {/* Outer dashboard frame */}
        <rect x="16" y="8" width="208" height="68" rx="10" fill={INK_SOFT} stroke={INK_LINE} strokeWidth="1.4" />
        {/* Left gauge pane */}
        <rect x="24" y="16" width="66" height="52" rx="7" fill="var(--deal-bg,#ffffff)" stroke={INK_LINE} strokeWidth="1.2" />
        <path d="M39 50 A 18 18 0 1 1 75 50" stroke={INK_LINE} strokeWidth="3.5" strokeLinecap="round" />
        <path d="M39 50 A 18 18 0 0 1 70 30" stroke={ACCENT} strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="57" cy="46" r="3" fill={ACCENT} />
        {/* Right upper bar pane */}
        <rect x="98" y="16" width="118" height="24" rx="6" fill="var(--deal-bg,#ffffff)" stroke={INK_LINE} strokeWidth="1.2" />
        <rect x="108" y="25" width="10" height="9" rx="2" fill={ACCENT_MID} />
        <rect x="122" y="21" width="10" height="13" rx="2" fill={ACCENT} />
        <rect x="136" y="24" width="10" height="10" rx="2" fill={ACCENT_MID} />
        <rect x="150" y="20" width="10" height="14" rx="2" fill={ACCENT} />
        <rect x="164" y="23" width="10" height="11" rx="2" fill={ACCENT_MID} />
        <rect x="178" y="19" width="10" height="15" rx="2" fill={ACCENT} />
        <rect x="192" y="24" width="10" height="10" rx="2" fill={ACCENT_MID} />
        {/* Right lower uptime track */}
        <rect x="98" y="46" width="118" height="22" rx="6" fill="var(--deal-bg,#ffffff)" stroke={INK_LINE} strokeWidth="1.2" />
        <rect x="108" y="54" width="68" height="6" rx="3" fill={ACCENT_FILL} />
        <rect x="108" y="54" width="54" height="6" rx="3" fill={ACCENT} />
        <circle cx="200" cy="57" r="3.5" fill={ACCENT} />
      </svg>
    ),
  },
];

const FEATURE_CARDS: DealCard[] = OBSERVEX_FEATURES.map((feature) => ({
  label: `${feature.title}: ${feature.desc}`,
  content: (
    <div
      className="h-full w-full bg-[var(--deal-bg,#ffffff)] text-[var(--deal-ink,#0a0a0b)] [container-type:size]"
      style={{ fontFamily: "'Host Grotesk', sans-serif" }}
    >
      <div className="flex h-full flex-col justify-between p-[6.5cqw]">
        <div
          className="flex h-[32cqw] w-full items-center justify-center rounded-[3.2cqw] px-[3cqw] py-[2cqw]"
          style={{
            background: "color-mix(in srgb, var(--deal-ink, #5b21b6) 4%, transparent)",
            border: "1px solid color-mix(in srgb, var(--deal-ink, #0a0a0b) 8%, transparent)",
          }}
        >
          {feature.svg}
        </div>
        <div>
          <h3 className="text-[6.8cqw] font-semibold leading-[1.08] tracking-[-0.03em] text-[var(--deal-ink,#0a0a0b)]">
            {feature.title}
          </h3>
          <p className="mt-[2.4cqw] max-w-[92%] text-[3.7cqw] leading-[1.38] text-[var(--deal-mute,#6e6e73)]">
            {feature.desc}
          </p>
        </div>
      </div>
    </div>
  ),
}));

export function FeaturesDealSection() {
  return (
    <CardDeal
      id="features"
      cards={FEATURE_CARDS}
      columns={3}
      aspect={0.75}
      radius={24}
      length={3.6}
      tint="#5b21b6"
      tintInk="#ffffff"
      shade="#080212"
      curl={100}
      headroom={0.24}
      footroom={0.08}
      className="text-white"
    >
      {/* Night canvas matching Hero (#10002b) above and MCP (#05010c) below */}
      <div
        className="absolute inset-0 bg-[#080212]"
        style={{ fontFamily: "'Host Grotesk', sans-serif" }}
      />

      {/* Violet-indigo bloom rising behind the dealt cards */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[-20%] bottom-0 h-[108svh]"
        style={{
          opacity: "calc(0.08 + var(--form) * 0.92)",
          translate: "0 calc((1 - var(--form)) * 18svh)",
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(55% 62% at 50% 100%, #ddd6fe 0%, #a78bfa 16%, #7c3aed 32%, #5b21b6 48%, #2e1065 68%, #10002b 84%, transparent 96%)",
          }}
        />
      </div>

      {/* Seamless edge transitions */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-[#080212] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#05010c] to-transparent"
      />

      {/* Opening hero headline + description: lifts, blurs and fades out as cards start dealing */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 sm:px-6 pb-[6svh] text-center"
        style={{ fontFamily: "'Host Grotesk', sans-serif" }}
      >
        <div
          className="max-w-2xl"
          style={{
            opacity: "clamp(0, 1 - (var(--p) - 0.01) * 11, 1)",
            translate: "0 calc(clamp(0, var(--p) - 0.01, 0.1) * -60svh)",
            filter: "blur(calc(clamp(0, var(--p) - 0.01, 0.1) * 60px))",
          }}
        >
          <h2 className="text-[clamp(1.85rem,6.5vw,4.15rem)] font-semibold leading-[1.04] tracking-[-0.035em] text-balance">
            <span className="block text-white">Everything You Need</span>
            <span className="block text-white/55">To Monitor APIs.</span>
          </h2>
          <p className="mx-auto mt-3.5 sm:mt-4 max-w-lg text-[clamp(0.88rem,1.4vw,1.08rem)] leading-relaxed text-white/70">
            Built for engineering teams that need complete visibility into API
            performance, latency curves, and reliability.
          </p>
        </div>
      </div>

      {/* Persistent section headline + description in top headroom once cards settle */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 flex flex-col items-center px-4 sm:px-6 pt-[clamp(4.25rem,8.5svh,5.5rem)] text-center"
        style={{
          fontFamily: "'Host Grotesk', sans-serif",
          opacity:
            "calc(clamp(0, (var(--p) - 0.08) * 8, 1) * max(0, 1 - var(--pan) / 60))",
          translate: "0 calc((1 - clamp(0, (var(--p) - 0.08) * 8, 1)) * 12px)",
        }}
      >
        <h2 className="text-[clamp(1.2rem,3.6vw,2.1rem)] font-semibold leading-[1.12] tracking-[-0.03em] text-white">
          Everything You Need To Monitor APIs
        </h2>
        <p className="mt-1 sm:mt-1.5 max-w-xl text-[clamp(0.74rem,1.15vw,0.92rem)] leading-snug text-white/65">
          Built for engineering teams that need complete visibility into API
          performance and reliability.
        </p>
      </div>
    </CardDeal>
  );
}

export default FeaturesDealSection;
