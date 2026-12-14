import { useState, useEffect, lazy, Suspense } from "react";
import {
  ArrowRight,
  BookOpen,
  Terminal,
  Zap,
  ShieldCheck,
  Layers,
  Copy,
  Check,
  ChevronDown,
  HelpCircle,
  MessageCircle,
  Sparkles,
  Code2,
  KeyRound,
  Activity,
} from "lucide-react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import styles from "../styles/modules/pages/LandingPage.module.scss";
import { Navbar } from "../components/layout/Navbar";
import MetaTags from "../components/MetaTags";
import {
  CodeBlock,
  CodeBlockHeader,
  CodeBlockActions,
  CodeBlockCopyButton,
  CodeBlockContent,
  CodeBlockFooter,
} from "../components/ui/code-block";
import { Button } from "../components/ui/Button";
import { GlowHorizonWelcome } from "../components/ui/glow-horizon";

const Footer = lazy(() => import("../components/layout/Footer").then(m => ({ default: m.Footer })));
const Folder = lazy(() => import("../components/ui/Folder"));
const FeaturesDealSection = lazy(() => import("../components/FeaturesDealSection"));
const AiSearchHero = lazy(() => import("../components/ui/ai-search-hero").then(m => ({ default: m.AiSearchHero })));
const HowItWorks = lazy(() => import("../components/ui/how-it-works").then(m => ({ default: m.HowItWorks })));
const PwaInstallBanner = lazy(() => import("../components/pwa/PwaInstallBanner"));

// ─── ANIMATION VARIANTS ───────────────────────────────────────────────────────

const fadeInUp = {
  hidden: { opacity: 0, y: 28, transition: { duration: 0.35, ease: "easeOut" } },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] },
  },
};

const staggerContainer = {
  hidden: { opacity: 0, transition: { duration: 0.25 } },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
};

const cardScale = {
  hidden: { opacity: 0, scale: 0.95, y: 18, transition: { duration: 0.3, ease: "easeOut" } },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
  },
};

const slideFromLeft = {
  hidden: { opacity: 0, x: -30, transition: { duration: 0.35, ease: "easeOut" } },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
  },
};

const slideFromRight = {
  hidden: { opacity: 0, x: 30, transition: { duration: 0.35, ease: "easeOut" } },
  visible: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] },
  },
};

// ─── MCP LANDING DATA ─────────────────────────────────────────────────────────

const MCP_FOLDER_CARDS = [
  {
    id: "overview",
    tool: "get_overview_stats",
    title: "Workspace Overview",
    prompt: "Give me a monitoring summary of my workspace.",
    metric: "184.9K hits",
    sub: "0.41% err · 68ms",
    bars: [42, 68, 55, 84, 76, 95, 88],
    accent: "#2563eb",
  },
  {
    id: "latency",
    tool: "get_slowest_endpoints",
    title: "Slowest Routes",
    prompt: "Which endpoints had the highest latency today?",
    metric: "412 ms",
    sub: "/api/checkout",
    bars: [92, 74, 58, 41, 29],
    accent: "#f59e0b",
  },
  {
    id: "errors",
    tool: "get_error_breakdown",
    title: "Error Breakdown",
    prompt: "Why did API errors spike in the last 24 hours?",
    metric: "142 errors",
    sub: "502 (98) · 500 (44)",
    bars: [18, 24, 15, 68, 45, 22, 14],
    accent: "#ef4444",
  },
  {
    id: "services",
    tool: "list_services",
    title: "Monitored Services",
    prompt: "List all monitored services and their endpoint counts.",
    metric: "6 services",
    sub: "24 endpoints",
    bars: [65, 80, 72, 90, 85, 78],
    accent: "#10b981",
  },
];

// ─── FAQ DATA ────────────────────────────────────────────────────────────────

const faqs = [
  {
    id: "q1",
    question: "How long does it take to integrate ObserveX into an existing service?",
    answer:
      "Most engineering teams are up and running in under 3 minutes. With zero external SDK dependencies, all you need is a standard HTTP POST request to /api/hit with your x-api-key header, or by dropping a lightweight middleware snippet into Express, FastAPI, Next.js, or Go.",
  },
  {
    id: "q2",
    question: "How does ObserveX monitor APIs without adding latency to requests?",
    answer:
      "ObserveX uses non-blocking asynchronous telemetry dispatching. Telemetry collection runs completely out-of-band and fails open, meaning your application requests are never delayed or blocked even during high traffic or network interruptions.",
  },
  {
    id: "q3",
    question: "Does ObserveX store sensitive payload data, tokens, or PII?",
    answer:
      "No. ObserveX is engineered specifically for performance and observability metadata: HTTP methods, route paths, status codes, roundtrip latency, and system timestamps. Request and response bodies are never ingested or stored unless explicitly configured with customized scrubbing filters.",
  },
  {
    id: "q4",
    question: "Can I use ObserveX across multiple environments and teams?",
    answer:
      "Yes. ObserveX features native multi-tenant architecture. You can generate separate scoped API keys, custom alert thresholds, and segregated telemetry views for development, staging, and production environments, as well as distinct client organizations.",
  },
  {
    id: "q5",
    question: "How does real-time error detection and latency spike alerting work?",
    answer:
      "ObserveX constantly computes sliding-window aggregates for error spikes (e.g. >1% 5xx statuses) and latency anomalies (p95 / p99 degradation). Instant notifications can be dispatched to Webhooks, email, and native mobile/desktop PWA push notifications.",
  },
  {
    id: "q6",
    question: "What frameworks and backend runtimes are supported?",
    answer:
      "Because ObserveX uses a standard, zero-dependency REST Ingestion API (POST /api/hit), it works natively with any language or runtime — Node.js, Express, Next.js, Python (FastAPI, Flask), Go, Spring Boot, Ruby, PHP, and serverless edge functions. If your service can make an HTTP request, it is fully supported.",
  },
  {
    id: "q7",
    question: "Can ObserveX handle sudden traffic spikes and high-throughput workloads?",
    answer:
      "Yes. Our ingestion infrastructure is built to scale horizontally and processes millions of incoming request metrics per second using high-performance queue buffers and distributed timeseries storage.",
  },
];

// ─── DATA ────────────────────────────────────────────────────────────────────

// Live endpoint telemetry items
const endpoints = [
  { method: "GET", path: "/api/users", latency: "82ms", latencyPct: 39, status: 200, service: "auth-core", traceId: "tr_91a4f2" },
  { method: "POST", path: "/api/auth/login", latency: "145ms", latencyPct: 69, status: 200, service: "identity-edge", traceId: "tr_72c8b1" },
  { method: "GET", path: "/api/analytics", latency: "98ms", latencyPct: 47, status: 200, service: "metrics-api", traceId: "tr_38e1d9" },
  { method: "POST", path: "/api/payments", latency: "210ms", latencyPct: 100, status: 201, service: "billing-gw", traceId: "tr_54b0e7" },
  { method: "GET", path: "/api/reports", latency: "76ms", latencyPct: 36, status: 200, service: "export-worker", traceId: "tr_19f6c3" },
];

// 4-step monitoring workflow
const workflow = [
  {
    number: "01",
    title: "Create API Key",
    description:
      "Generate a scoped monitoring key for production, staging, or dev in seconds.",
    tag: "x-api-key: ox_live_•••",
    colorTheme: "purple",
    icon: <KeyRound size={16} />,
  },
  {
    number: "02",
    title: "Integrate Middleware",
    description:
      "Drop a lightweight middleware or fetch hook into Express, FastAPI, Next.js, or Go.",
    tag: "POST /api/hit · async",
    colorTheme: "blue",
    icon: <Terminal size={16} />,
  },
  {
    number: "03",
    title: "Send Telemetry",
    description:
      "ObserveX buffers every request out-of-band via RabbitMQ with zero added latency.",
    tag: "201 Queued · fail-open",
    colorTheme: "amber",
    icon: <Zap size={16} />,
  },
  {
    number: "04",
    title: "Analyze Performance",
    description:
      "Inspect p95 latency curves, error spikes, and live endpoint health in real time.",
    tag: "p95: 68ms · 99.99% up",
    colorTheme: "emerald",
    icon: <Activity size={16} />,
  },
];

// Architecture capabilities
const scaleHighlights = [
  {
    id: "ingestion",
    title: "High-Throughput Ingestion",
    text: "High-throughput ingestion handles millions of API events seamlessly. Non-blocking SDK middlewares batch and stream telemetry with near-zero overhead on your request lifecycle.",
  },
  {
    id: "aggregation",
    title: "Millisecond Analytics",
    text: "Our analytics engine aggregates latency percentiles, status distributions, and error spikes in milliseconds—turning raw request logs into structured, queryable insights.",
  },
  {
    id: "realtime",
    title: "Real-Time Dashboards",
    text: "Real-time dashboards update continuously without a page refresh. Spot endpoint regressions, traffic surges, and failing routes the moment they happen across every service.",
  },
];

function renderCardBackdropSvg(id) {
  switch (id) {
    case "ingestion":
    case "queue":
      return (
        <svg viewBox="0 0 180 120" fill="none" className={styles.scaleCardBackdropSvg}>
          <path d="M12 24 H84 L104 44 H168" stroke="rgba(168,85,247,0.45)" strokeWidth="1" strokeDasharray="3 3" />
          <path d="M28 52 H108 L128 72 H172" stroke="rgba(129,140,248,0.4)" strokeWidth="1" />
          <path d="M52 84 H132 L148 98 H174" stroke="rgba(168,85,247,0.3)" strokeWidth="1" strokeDasharray="2 4" />
          <circle cx="84" cy="24" r="3" fill="#c084fc" />
          <circle cx="108" cy="52" r="3" fill="#818cf8" />
          <circle cx="132" cy="84" r="2.5" fill="#a855f7" />
          <rect x="136" y="16" width="26" height="14" rx="2" stroke="rgba(192,132,252,0.45)" strokeWidth="1" />
          <rect x="142" y="44" width="22" height="14" rx="2" stroke="rgba(129,140,248,0.4)" strokeWidth="1" />
        </svg>
      );
    case "aggregation":
    case "storage":
      return (
        <svg viewBox="0 0 180 120" fill="none" className={styles.scaleCardBackdropSvg}>
          <path d="M20 96 H168 M20 72 H168 M20 48 H168 M20 24 H168" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <path d="M56 12 V108 M96 12 V108 M136 12 V108" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
          <path
            d="M24 92 C 48 88, 62 62, 86 66 C 110 70, 124 34, 162 24"
            stroke="rgba(192,132,252,0.65)"
            strokeWidth="1.5"
          />
          <circle cx="86" cy="66" r="3" fill="#818cf8" />
          <circle cx="162" cy="24" r="3.5" fill="#c084fc" />
        </svg>
      );
    case "universal":
      return (
        <svg viewBox="0 0 180 120" fill="none" className={styles.scaleCardBackdropSvg}>
          <rect x="64" y="18" width="96" height="68" rx="3" stroke="rgba(168,85,247,0.35)" strokeWidth="1" />
          <path d="M64 32 H160" stroke="rgba(255,255,255,0.1)" strokeWidth="1" />
          <path d="M78 48 H124 M78 60 H144 M78 72 H110" stroke="rgba(192,132,252,0.45)" strokeWidth="1.2" strokeLinecap="round" />
          <circle cx="74" cy="25" r="2" fill="#c084fc" />
          <circle cx="82" cy="25" r="2" fill="#818cf8" />
        </svg>
      );
    case "realtime":
    case "security":
    default:
      return (
        <svg viewBox="0 0 180 120" fill="none" className={styles.scaleCardBackdropSvg}>
          <circle cx="136" cy="34" r="16" stroke="rgba(192,132,252,0.45)" strokeWidth="1" />
          <circle cx="136" cy="34" r="32" stroke="rgba(129,140,248,0.3)" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx="136" cy="34" r="48" stroke="rgba(168,85,247,0.2)" strokeWidth="1" />
          <circle cx="136" cy="34" r="3.5" fill="#c084fc" />
          <path d="M136 34 L168 14" stroke="rgba(192,132,252,0.5)" strokeWidth="1" />
        </svg>
      );
  }
}

// ─── INTEGRATIONS ECOSYSTEM DATA ─────────────────────────────────────────────

const ICONS_MAP = {
  express: { src: "/icons/express.png", invert: true, alt: "Express.js" },
  nextjs: { src: "/icons/nextjs.png", invert: false, isNext: true, alt: "Next.js" },
  fastapi: { src: "/icons/FastAPI.webp", invert: false, alt: "FastAPI" },
  nestjs: { src: "/icons/nestjs.png", invert: false, alt: "NestJS" },
  springboot: { src: "/icons/springboot.png", invert: false, alt: "Spring Boot" },
  golang: { src: "/icons/golang.png", invert: false, alt: "Go (Gin)" },
  curl: { src: "/icons/curl.png", invert: true, alt: "cURL / Ingestion API" },
};

const renderTechIcon = (id, extraClass = "") => {
  const meta = ICONS_MAP[id] || { src: `/icons/${id}.png`, invert: false, alt: `${id} icon` };
  const classNames = [
    styles.techIconImg,
    meta.invert ? styles.techIconInvert : "",
    meta.isNext ? styles.techIconNext : "",
    extraClass,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <img
      src={meta.src}
      alt={meta.alt}
      width={18}
      height={18}
      className={classNames}
      loading="lazy"
      decoding="async"
    />
  );
};

const INTEGRATIONS_DATA = [
  {
    id: "express",
    name: "Express.js",
    tag: "Node.js",
    install: "Native fetch or npm install axios",
    lang: "javascript",
    icon: "/icons/express.png",
    code: `// Express.js middleware sending telemetry to ObserveX /api/hit
import express from 'express';

const app = express();

app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    fetch('https://api.observex.dev/api/hit', {
      method: 'POST',
      headers: {
        'x-api-key': process.env.OBSERVEX_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        serviceName: 'user-auth-service',
        endpoint: req.route?.path || req.path,
        method: req.method,
        statusCode: res.statusCode,
        latencyMs: Math.max(0, Date.now() - start),
      }),
    }).catch(() => {}); // Non-blocking fail-open
  });
  next();
});`,
    desc: "Captures request latency, response codes, and uncaught error spikes with zero external package dependencies.",
    accent: "#68a063",
  },
  {
    id: "nextjs",
    name: "Next.js",
    tag: "Edge / Vercel",
    install: "Native Edge Runtime fetch (Zero Dependencies)",
    lang: "typescript",
    icon: "/icons/nextjs.png",
    code: `// middleware.ts (Next.js Edge & Serverless Runtime)
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  const start = Date.now();
  const response = NextResponse.next();

  fetch('https://api.observex.dev/api/hit', {
    method: 'POST',
    headers: {
      'x-api-key': process.env.OBSERVEX_API_KEY!,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      serviceName: 'next-web-app',
      endpoint: request.nextUrl.pathname,
      method: request.method,
      statusCode: response.status,
      latencyMs: Date.now() - start,
    }),
  }).catch(() => {});

  return response;
}

export const config = { matcher: '/api/:path*' };`,
    desc: "Seamless edge and serverless observability logging API routes directly to ObserveX /api/hit.",
    accent: "#ffffff",
  },
  {
    id: "fastapi",
    name: "FastAPI",
    tag: "Python ASGI",
    install: "pip install httpx",
    lang: "python",
    icon: "/icons/FastAPI.png",
    code: `# FastAPI ASGI middleware dispatching to ObserveX /api/hit
import time, httpx
from fastapi import FastAPI, Request

app = FastAPI()

@app.middleware("http")
async def observex_middleware(request: Request, call_next):
    start = time.time()
    response = await call_next(request)
    latency_ms = int((time.time() - start) * 1000)

    async with httpx.AsyncClient() as client:
        await client.post(
            "https://api.observex.dev/api/hit",
            headers={"x-api-key": "ox_live_key"},
            json={
                "serviceName": "payment-gateway",
                "endpoint": request.url.path,
                "method": request.method,
                "statusCode": response.status_code,
                "latencyMs": latency_ms,
            },
            timeout=2.0
        )
    return response`,
    desc: "Asynchronous telemetry collection engineered specifically for high-throughput ASGI event loops.",
    accent: "#009688",
  },
  {
    id: "nestjs",
    name: "NestJS",
    tag: "TypeScript",
    install: "npm install axios",
    lang: "typescript",
    icon: "/icons/nestjs.png",
    code: `// observex.interceptor.ts - NestJS Global Interceptor
import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { tap } from 'rxjs/operators';
import axios from 'axios';

@Injectable()
export class ObservexInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler) {
    const req = context.switchToHttp().getRequest();
    const start = Date.now();

    return next.handle().pipe(
      tap(() => {
        const res = context.switchToHttp().getResponse();
        axios.post('https://api.observex.dev/api/hit', {
          serviceName: 'nest-gateway',
          endpoint: req.route?.path || req.url,
          method: req.method,
          statusCode: res.statusCode,
          latencyMs: Date.now() - start,
        }, {
          headers: { 'x-api-key': process.env.OBSERVEX_API_KEY },
          timeout: 2000,
        }).catch(() => {});
      })
    );
  }
}`,
    desc: "Lightweight interceptor piping request telemetry directly to /api/hit out-of-band.",
    accent: "#e0234e",
  },
  {
    id: "springboot",
    name: "Spring Boot",
    tag: "Java / JVM",
    install: "implementation 'org.springframework.boot:spring-boot-starter-webflux'",
    lang: "java",
    icon: "/icons/springboot.png",
    code: `// WebFilter logging requests to ObserveX /api/hit
@Component
public class ObserveXFilter implements WebFilter {
    private final WebClient client = WebClient.create("https://api.observex.dev");

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        long start = System.currentTimeMillis();
        return chain.filter(exchange).doFinally(signal -> {
            long latency = System.currentTimeMillis() - start;
            client.post().uri("/api/hit")
                .header("x-api-key", System.getenv("OBSERVEX_KEY"))
                .bodyValue(Map.of(
                    "serviceName", "catalog-service",
                    "endpoint", exchange.getRequest().getPath().value(),
                    "method", exchange.getRequest().getMethod().name(),
                    "statusCode", exchange.getResponse().getStatusCode().value(),
                    "latencyMs", latency
                )).retrieve().bodyToMono(Void.class).subscribe();
        });
    }
}`,
    desc: "Non-blocking WebFilter integration dispatching Spring Boot telemetry to ObserveX /api/hit.",
    accent: "#6db33f",
  },
  {
    id: "golang",
    name: "Go (Gin)",
    tag: "Golang",
    install: "Standard net/http (Zero Dependencies)",
    lang: "go",
    icon: "/icons/golang.png",
    code: `package main

import (
    "bytes"
    "encoding/json"
    "net/http"
    "time"
    "github.com/gin-gonic/gin"
)

func ObserveX() gin.HandlerFunc {
    return func(c *gin.Context) {
        start := time.Now()
        c.Next()

        go func(latency int64, status int, path, method string) {
            body, _ := json.Marshal(map[string]interface{}{
                "serviceName": "order-service",
                "endpoint":    path,
                "method":      method,
                "statusCode":  status,
                "latencyMs":   latency,
            })
            req, _ := http.NewRequest("POST", "https://api.observex.dev/api/hit", bytes.NewBuffer(body))
            req.Header.Set("x-api-key", "ox_live_key")
            req.Header.Set("Content-Type", "application/json")
            http.DefaultClient.Do(req)
        }(time.Since(start).Milliseconds(), c.Writer.Status(), c.FullPath(), c.Request.Method)
    }
}`,
    desc: "Ultra-low allocation telemetry dispatcher crafted for maximum Go runtime concurrency.",
    accent: "#00add8",
  },
  {
    id: "curl",
    name: "cURL / HTTP",
    tag: "Universal REST",
    install: "cURL, fetch, requests, or any HTTP client",
    lang: "bash",
    icon: "/icons/curl.png",
    code: `curl -X POST https://api.observex.dev/api/hit \\
  -H "x-api-key: ox_live_a89f217c4e..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "serviceName": "auth-service",
    "endpoint": "/api/v1/oauth/token",
    "method": "POST",
    "statusCode": 200,
    "latencyMs": 38
  }'`,
    desc: "Universal RFC 7231 REST telemetry ingestion endpoint for any language, CLI, or edge worker.",
    accent: "#a855f7",
  },
];

const stats = [
  { val: "10", sup: "M+", label: "Requests Monitored" },
  { val: "99.99", sup: "%", label: "Platform Uptime" },
  { val: "500", sup: "+", label: "Endpoints Tracked" },
  { val: "50", sup: "+", label: "Organizations" },
];

const testimonials = [
  {
    name: "Rahul Sharma",
    role: "Senior Backend Engineer",
    text: "ObserveX helped us identify API bottlenecks within days of deployment.",
  },
  {
    name: "Priya Mehta",
    role: "Engineering Manager",
    text: "The endpoint analytics dashboard gives us visibility we never had before.",
  },
  {
    name: "Arjun Patel",
    role: "CTO",
    text: "Simple setup, powerful insights, and a clean user experience.",
  },
  {
    name: "Sara Lin",
    role: "Site Reliability Engineer",
    text: "We caught a regression in production minutes after deploy. Game changer for our on-call rotation.",
  },
  {
    name: "Marcus Reid",
    role: "Platform Engineer",
    text: "Multi-tenant support let us roll ObserveX out across every team without spinning up extra infra.",
  },
  {
    name: "Aiko Tanaka",
    role: "Full-Stack Developer",
    text: "Integration took under five minutes. The latency breakdowns by endpoint are incredibly clear.",
  },
];

// Real HTTP ingestion examples sending directly to ObserveX /api/hit
const CODE_EXAMPLES = {
  express: {
    label: "Express.js",
    file: "server.js",
    pill: "POST /api/hit",
    status: "200 OK · Ingested",
    icon: "/icons/express.png",
    invert: true,
    code: `const express = require('express');
const axios = require('axios');

const app = express();

// Non-blocking telemetry middleware sending to ObserveX /api/hit
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    axios.post('https://api.observex.dev/api/hit', {
      serviceName: 'payments-api',
      endpoint: req.route?.path || req.path,
      method: req.method,
      statusCode: res.statusCode,
      latencyMs: Date.now() - start,
    }, {
      headers: { 'x-api-key': process.env.OBSERVEX_API_KEY },
      timeout: 2000,
    }).catch(() => {}); // Fails open without interrupting requests
  });
  next();
});

app.get('/api/v1/checkout', (req, res) => {
  res.json({ success: true, processedAt: Date.now() });
});

app.listen(3000);`,
  },
  python: {
    label: "FastAPI / Python",
    file: "main.py",
    pill: "POST /api/hit",
    status: "200 OK · Ingested",
    icon: "/icons/FastAPI.png",
    invert: false,
    code: `import time, httpx
from fastapi import FastAPI, Request

app = FastAPI(title="Billing Service")

# Asynchronous telemetry dispatch to ObserveX /api/hit
@app.middleware("http")
async def observex_telemetry(request: Request, call_next):
    start = time.time()
    response = await call_next(request)
    latency_ms = int((time.time() - start) * 1000)

    async with httpx.AsyncClient() as client:
        await client.post(
            "https://api.observex.dev/api/hit",
            headers={"x-api-key": "ox_live_key"},
            json={
                "serviceName": "billing-api",
                "endpoint": request.url.path,
                "method": request.method,
                "statusCode": response.status_code,
                "latencyMs": latency_ms,
            },
            timeout=2.0
        )
    return response

@app.get("/api/v1/subscriptions")
async def get_subscriptions():
    return {"status": "active", "tier": "enterprise"}`,
  },
  curl: {
    label: "cURL / Ingestion",
    file: "ingest.sh",
    pill: "POST /api/hit",
    status: "201 Queued",
    icon: "/icons/curl.png",
    invert: true,
    code: `curl -X POST https://api.observex.dev/api/hit \\
  -H "x-api-key: ox_live_a89f217c4e..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "serviceName": "auth-service",
    "endpoint": "/api/v1/oauth/token",
    "method": "POST",
    "statusCode": 200,
    "latencyMs": 38
  }'`,
  },
  node: {
    label: "Node.js (Fetch)",
    file: "tracker.ts",
    pill: "fetch('/api/hit')",
    status: "200 OK · Ingested",
    icon: "/icons/express.png",
    invert: true,
    code: `// Native Node.js 18+ fetch — Zero external dependencies
const start = Date.now();

const response = await fetch('https://api.observex.dev/api/hit', {
  method: 'POST',
  headers: {
    'x-api-key': process.env.OBSERVEX_API_KEY,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    serviceName: 'orders-worker',
    endpoint: '/workers/invoice-generate',
    method: 'POST',
    statusCode: 200,
    latencyMs: 84,
  }),
});`,
  },
};

// ─── COMPONENT ───────────────────────────────────────────────────────────────

export function LandingPage() {
  const navigate = useNavigate();
  const [showWelcome, setShowWelcome] = useState(() => {
    if (typeof window === "undefined") return false;
    return !window.location.hash;
  });
  const [activeTab, setActiveTab] = useState("express");
  const [copiedCode, setCopiedCode] = useState(false);
  const [openFaqId, setOpenFaqId] = useState("q1");
  const [selectedIntegrationId, setSelectedIntegrationId] = useState("express");
  const [activeFolderCard, setActiveFolderCard] = useState(0);
  const [isMobileMcp, setIsMobileMcp] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 640 : false
  );
  const [folderScale, setFolderScale] = useState(() =>
    typeof window !== "undefined" ? (window.innerWidth < 640 ? 0.95 : window.innerWidth < 900 ? 1.1 : 1.3) : 1.3
  );
  const [copiedInstallCmd, setCopiedInstallCmd] = useState(false);
  const [endpointFilter, setEndpointFilter] = useState("ALL");
  const [selectedEndpointPath, setSelectedEndpointPath] = useState("/api/users");
  const [heroEnv, setHeroEnv] = useState("prod");

  useEffect(() => {
    const updateScale = () => {
      const mobile = window.innerWidth < 640;
      setIsMobileMcp(mobile);
      if (mobile) setFolderScale(0.95);
      else if (window.innerWidth < 900) setFolderScale(1.1);
      else setFolderScale(1.3);
    };
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, []);

  const selectedIntegration =
    INTEGRATIONS_DATA.find((item) => item.id === selectedIntegrationId) ||
    INTEGRATIONS_DATA[0];

  const handleCopyInstallCmd = (cmd) => {
    navigator.clipboard.writeText(cmd);
    setCopiedInstallCmd(true);
    setTimeout(() => setCopiedInstallCmd(false), 2000);
  };

  const toggleFaq = (id) => {
    setOpenFaqId((prev) => (prev === id ? null : id));
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(CODE_EXAMPLES[activeTab].code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isCoarsePointer = window.matchMedia("(pointer: coarse)").matches;
    if (prefersReducedMotion || isCoarsePointer || window.innerWidth < 768) {
      return undefined;
    }

    let lenis = null;
    let cancelled = false;

    const timer = window.setTimeout(async () => {
      try {
        const [{ default: Lenis }] = await Promise.all([
          import("lenis"),
          import("lenis/dist/lenis.css"),
        ]);
        if (cancelled) return;
        lenis = new Lenis({
          duration: 1.2,
          easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          orientation: "vertical",
          gestureOrientation: "vertical",
          smoothWheel: true,
          wheelMultiplier: 1.0,
          touchMultiplier: 1.5,
          autoRaf: true,
        });
        window.__lenis = lenis;
      } catch {
        // ignore smooth-scroll load failure
      }
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (lenis) {
        lenis.destroy();
        if (window.__lenis === lenis) {
          window.__lenis = null;
        }
      }
    };
  }, []);

  const initials = (name) =>
    name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();

  const goOnboard = () => navigate("/onboard-super-admin");

  return (
    <div className={styles.page}>
      <MetaTags
        title="ObserveX - Real-Time API Monitoring & Observability Platform"
        description="Monitor every API and detect latency, failures, and endpoint performance spikes before users notice. Complete visibility in under 5 minutes."
        keywords="api monitoring, api observability, real-time analytics, latency tracker, error detection, developer tools, system health, uptime monitoring"
        canonical="/"
        ogImage="/1.png"
        robots="index, follow"
      />
      {/* ── WELCOME ANIMATION (Landing page only) ── */}
      <GlowHorizonWelcome
        open={showWelcome}
        onComplete={() => setShowWelcome(false)}
      />

      {!showWelcome && (
        <Suspense fallback={null}>
          <PwaInstallBanner />
        </Suspense>
      )}

      {/* ── NAV ── */}
      <Navbar />

      <main>
      {/* ── HERO ── */}
      <section id="homepage" className={styles.hero}>
        <div className={styles.heroSpotlight} aria-hidden="true" />

        <motion.div
          initial={false}
          animate="visible"
          variants={staggerContainer}
          className={styles.heroInner}
        >
          <motion.div variants={fadeInUp} className={styles.heroEyebrowWrap}>
            <span className={styles.heroEyebrowLineLeft} aria-hidden="true" />
            <div className={styles.heroBadge}>
              <span className={styles.heroBadgeDot} aria-hidden="true" />
              <span>Real-Time API Monitoring Platform</span>
            </div>
            <span className={styles.heroEyebrowLineRight} aria-hidden="true" />
          </motion.div>

          <motion.h1 variants={fadeInUp} className={styles.heroTitle}>
            Monitor Every API.
            <br />
            <em>Detect Problems Before Users Notice.</em>
          </motion.h1>

          <motion.p variants={fadeInUp} className={styles.heroDesc}>
            Track latency, uptime, traffic, failures, and endpoint health across your
            entire infrastructure from a single dashboard.
          </motion.p>

          <motion.div variants={fadeInUp} className={styles.heroActions}>
            <Button
              size="lg"
              onClick={goOnboard}
              className="h-11 px-7 text-[0.9rem]"
            >
              Get Started Free
              <ArrowRight size={16} />
            </Button>
          </motion.div>

          {/* Interactive 21st.dev-inspired Live Telemetry Console */}
          <motion.div variants={cardScale} className={styles.heroConsole}>
            <span className={styles.bpTickTopLeft} aria-hidden="true" />
            <span className={styles.bpTickTopRight} aria-hidden="true" />
            <span className={styles.bpTickBottomLeft} aria-hidden="true" />
            <span className={styles.bpTickBottomRight} aria-hidden="true" />

            <div className={styles.heroConsoleBar}>
              <div className={styles.heroConsoleStatus}>
                <span className={styles.heroConsoleDot} aria-hidden="true" />
                <span>
                  {heroEnv === "prod"
                    ? "observex-prod · us-east-1"
                    : "observex-staging · eu-west-1"}
                </span>
              </div>

              <div className={styles.heroEnvSwitch} role="tablist" aria-label="Environment preview">
                <button
                  type="button"
                  role="tab"
                  aria-selected={heroEnv === "prod"}
                  onClick={() => setHeroEnv("prod")}
                  className={`${styles.heroEnvBtn} ${heroEnv === "prod" ? styles.heroEnvBtnActive : ""}`}
                >
                  Production
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={heroEnv === "staging"}
                  onClick={() => setHeroEnv("staging")}
                  className={`${styles.heroEnvBtn} ${heroEnv === "staging" ? styles.heroEnvBtnActive : ""}`}
                >
                  Staging
                </button>
              </div>
            </div>

            {(() => {
              const isProd = heroEnv === "prod";
              const metrics = isProd
                ? [
                    { label: "TOTAL REQUESTS", value: "2.4M", meta: "↑ +12.5% this week", accent: "purple" },
                    { label: "AVERAGE LATENCY", value: "142ms", meta: "Healthy Performance", accent: "emerald" },
                    { label: "ERROR RATE", value: "0.7%", meta: "Within Threshold", accent: "neutral" },
                    { label: "UPTIME", value: "99.99%", meta: "Last 30 Days", accent: "emerald" },
                  ]
                : [
                    { label: "TOTAL REQUESTS", value: "418K", meta: "↑ +8.2% this week", accent: "purple" },
                    { label: "AVERAGE LATENCY", value: "96ms", meta: "Optimal Response", accent: "emerald" },
                    { label: "ERROR RATE", value: "0.2%", meta: "Zero Regressions", accent: "neutral" },
                    { label: "UPTIME", value: "100%", meta: "Last 30 Days", accent: "emerald" },
                  ];

              const traces = isProd
                ? [
                    { method: "GET", path: "/api/v1/users", status: "200", latency: "38ms" },
                    { method: "POST", path: "/api/v1/checkout", status: "201", latency: "114ms" },
                    { method: "GET", path: "/api/v1/metrics", status: "200", latency: "24ms" },
                  ]
                : [
                    { method: "POST", path: "/api/v2/auth/token", status: "200", latency: "51ms" },
                    { method: "GET", path: "/api/v2/webhooks", status: "200", latency: "29ms" },
                    { method: "GET", path: "/api/v2/health", status: "200", latency: "12ms" },
                  ];

              return (
                <>
                  <div className={styles.heroKpiGrid}>
                    {metrics.map((m) => (
                      <div key={m.label} className={styles.heroKpiCell}>
                        <div className={styles.heroKpiLabel}>{m.label}</div>
                        <div className={styles.heroKpiValue}>{m.value}</div>
                        <div
                          className={`${styles.heroKpiMeta} ${
                            m.accent === "emerald"
                              ? styles.heroKpiMetaEmerald
                              : m.accent === "purple"
                                ? styles.heroKpiMetaPurple
                                : ""
                          }`}
                        >
                          {m.meta}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className={styles.heroConsoleLower}>
                    <div className={styles.heroWaveBox} aria-hidden="true">
                      <svg viewBox="0 0 420 96" fill="none" preserveAspectRatio="none" className={styles.heroWaveSvg}>
                        <defs>
                          <linearGradient id="heroWaveFill" x1="0" y1="0" x2="0" y2="96" gradientUnits="userSpaceOnUse">
                            <stop stopColor="rgba(168,85,247,0.34)" />
                            <stop offset="1" stopColor="rgba(168,85,247,0)" />
                          </linearGradient>
                        </defs>
                        <path
                          d={
                            isProd
                              ? "M0 72 C 38 66, 62 42, 98 48 C 134 54, 158 26, 196 34 C 234 42, 268 18, 308 28 C 348 38, 384 14, 420 20 L 420 96 L 0 96 Z"
                              : "M0 78 C 44 74, 76 58, 114 60 C 152 62, 184 40, 224 44 C 264 48, 304 28, 344 32 C 378 35, 400 22, 420 26 L 420 96 L 0 96 Z"
                          }
                          fill="url(#heroWaveFill)"
                        />
                        <path
                          d={
                            isProd
                              ? "M0 72 C 38 66, 62 42, 98 48 C 134 54, 158 26, 196 34 C 234 42, 268 18, 308 28 C 348 38, 384 14, 420 20"
                              : "M0 78 C 44 74, 76 58, 114 60 C 152 62, 184 40, 224 44 C 264 48, 304 28, 344 32 C 378 35, 400 22, 420 26"
                          }
                          stroke="#c084fc"
                          strokeWidth="1.75"
                        />
                      </svg>
                    </div>

                    <div className={styles.heroTraceList}>
                      {traces.map((t) => (
                        <div key={t.path} className={styles.heroTraceRow}>
                          <span
                            className={`${styles.heroTraceMethod} ${
                              t.method === "GET" ? styles.liveMethodGet : styles.liveMethodPost
                            }`}
                          >
                            {t.method}
                          </span>
                          <span className={styles.heroTracePath}>{t.path}</span>
                          <span className={styles.heroTraceStatus}>{t.status}</span>
                          <span className={styles.heroTraceLatency}>{t.latency}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              );
            })()}
          </motion.div>
        </motion.div>
      </section>

      {/* ── FEATURES (CardDeal Scroll Showcase) ── */}
      <Suspense fallback={null}>
        <FeaturesDealSection />
      </Suspense>

      {/* ── MCP INTEGRATION SHOWCASE ── */}
      <section id="mcp" className={styles.integrationsSection}>
        <div className={styles.integrationsInner} style={{ textAlign: "center" }}>
          <Suspense fallback={null}>
            <AiSearchHero
              theme="dark"
              variant="mcp"
              triggerOnView
              className="bg-transparent py-2 sm:py-4"
              subtitle="Query live API traffic, latency spikes, and error breakdowns directly from Antigravity, Cursor, Claude, ChatGPT, VS Code, Windsurf, Zed, or Cline via ObserveX MCP."
              primaryCtaText="Connect MCP"
              secondaryCtaText="Read MCP Docs"
              onPrimaryClick={() => navigate("/login")}
              onSecondaryClick={() => navigate("/docs")}
            />
          </Suspense>

          {/* Interactive Classic Folder */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "1.75rem",
              padding: isMobileMcp ? "2.75rem 0 1rem" : "2.5rem 0 1rem",
            }}
          >
            <Suspense fallback={null}>
              <Folder
                label="ObserveX MCP"
              mode="flap"
              variant="solid"
              layout="spread"
              color="#3b82f6"
              paperColor="#ffffff"
              size={folderScale}
              theme="dark"
              onItemClick={(_, idx) => setActiveFolderCard(idx)}
            >
              {MCP_FOLDER_CARDS.map((card) => (
                <div
                  key={card.id}
                  style={{
                    height: "100%",
                    boxSizing: "border-box",
                    padding: "14px",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    textAlign: "left",
                    color: "#0f172a",
                    background: "linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)",
                  }}
                >
                  <div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px" }}>
                      <span style={{ fontSize: "9px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: card.accent }}>
                        {card.tool}
                      </span>
                      <span style={{ width: 6, height: 6, borderRadius: "999px", background: card.accent }} />
                    </div>
                    <div style={{ fontSize: "12px", fontWeight: 700, lineHeight: 1.2, color: "#0f172a" }}>
                      {card.title}
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "flex-end", gap: "4px", height: "44px", padding: "4px 0" }}>
                    {card.bars.map((val, i) => (
                      <span
                        key={i}
                        style={{
                          flex: 1,
                          height: `${val}%`,
                          borderRadius: "3px",
                          background: i === card.bars.length - 1 ? card.accent : `${card.accent}55`,
                        }}
                      />
                    ))}
                  </div>

                  <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: "6px" }}>
                    <div style={{ fontSize: "13px", fontWeight: 800, color: "#0f172a", lineHeight: 1.1 }}>
                      {card.metric}
                    </div>
                    <div style={{ fontSize: "9px", fontWeight: 500, color: "#64748b", marginTop: "2px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {card.sub}
                    </div>
                  </div>
                </div>
              ))}
              </Folder>
            </Suspense>

            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.55rem", width: "100%", maxWidth: "100%" }}>
              <div
                style={{
                  padding: isMobileMcp ? "0.4rem 0.8rem" : "0.45rem 0.9rem",
                  borderRadius: isMobileMcp ? "14px" : "999px",
                  border: "1px solid hsl(var(--border) / 0.45)",
                  background: "hsl(var(--card) / 0.6)",
                  fontSize: isMobileMcp ? "0.75rem" : "0.82rem",
                  fontWeight: 500,
                  lineHeight: 1.4,
                  textAlign: "center",
                  textWrap: "balance",
                  color: "hsl(var(--foreground))",
                  maxWidth: "100%",
                }}
              >
                &ldquo;{MCP_FOLDER_CARDS[activeFolderCard]?.prompt}&rdquo;
              </div>
              <span
                style={{
                  fontSize: isMobileMcp ? "0.7rem" : "0.76rem",
                  color: "hsl(var(--muted-foreground))",
                  textAlign: "center",
                  lineHeight: 1.4,
                }}
              >
                Tap folder to open · Drag cards out · Tap any card to zoom
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── LIVE ENDPOINTS ── */}
      <section className={styles.currenciesSection}>
        <div className={styles.liveEndpointsGlow} aria-hidden="true" />
        <div className={styles.currenciesInner}>
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={slideFromLeft}
            className={styles.currenciesContent}
          >
            <div className={styles.sectionLabel}>LIVE ENDPOINTS</div>
            <h2 className={styles.sectionTitle}>
              Every request,<br />every endpoint,<br />
              <span className={styles.liveTitleMuted}>in real time.</span>
            </h2>
            <p className={styles.sectionSub}>
              ObserveX streams live request telemetry from every service so you can
              see latency, throughput, and errors across your APIs the moment they
              happen.
            </p>

            <div className={styles.liveCapabilities}>
              {[
                "Inspect endpoint latency and status codes live",
                "Filter traffic by service, method, or environment",
                "Trace failing requests back to the source instantly",
              ].map((b) => (
                <div key={b} className={styles.liveCapabilityItem}>
                  <span className={styles.liveCapabilityDot} aria-hidden="true" />
                  <span>{b}</span>
                </div>
              ))}
            </div>

            <Button
              size="lg"
              onClick={goOnboard}
              className="h-11 px-6 text-[0.875rem]"
            >
              Get Started <ArrowRight size={16} />
            </Button>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.15 }}
            variants={slideFromRight}
            className={styles.liveInspector}
          >
            <span className={styles.bpTickTopLeft} aria-hidden="true" />
            <span className={styles.bpTickTopRight} aria-hidden="true" />
            <span className={styles.bpTickBottomLeft} aria-hidden="true" />
            <span className={styles.bpTickBottomRight} aria-hidden="true" />

            <div className={styles.liveInspectorHeader}>
              <div className={styles.liveInspectorTitleGroup}>
                <span className={styles.liveStatusIndicator} aria-hidden="true" />
                <span className={styles.liveInspectorTitle}>Telemetry Stream</span>
              </div>

              <div className={styles.liveFilterTabs} role="tablist" aria-label="Filter endpoints by HTTP method">
                {["ALL", "GET", "POST"].map((method) => (
                  <button
                    key={method}
                    type="button"
                    role="tab"
                    aria-selected={endpointFilter === method}
                    onClick={() => {
                      setEndpointFilter(method);
                      const firstMatch = endpoints.find(
                        (ep) => method === "ALL" || ep.method === method
                      );
                      if (firstMatch) setSelectedEndpointPath(firstMatch.path);
                    }}
                    className={`${styles.liveFilterTab} ${
                      endpointFilter === method ? styles.liveFilterTabActive : ""
                    }`}
                  >
                    {method === "ALL" ? "All" : method}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.liveRowsWrap}>
              {endpoints
                .filter((ep) => endpointFilter === "ALL" || ep.method === endpointFilter)
                .map((ep) => {
                  const isActive = selectedEndpointPath === ep.path;
                  return (
                    <button
                      key={ep.path}
                      type="button"
                      onClick={() => setSelectedEndpointPath(ep.path)}
                      className={`${styles.liveRow} ${isActive ? styles.liveRowActive : ""}`}
                    >
                      <span
                        className={`${styles.liveMethodTag} ${
                          ep.method === "GET" ? styles.liveMethodGet : styles.liveMethodPost
                        }`}
                      >
                        {ep.method}
                      </span>

                      <div className={styles.liveEndpointMeta}>
                        <span className={styles.liveEndpointPath}>{ep.path}</span>
                        <span className={styles.liveEndpointSub}>
                          {ep.service} · {ep.status} OK
                        </span>
                      </div>

                      <div className={styles.liveLatencyCol}>
                        <span className={styles.liveLatencyValue}>{ep.latency}</span>
                        <div className={styles.liveLatencyTrack} aria-hidden="true">
                          <span
                            className={styles.liveLatencyFill}
                            style={{ width: `${ep.latencyPct}%` }}
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
            </div>

            {(() => {
              const activeEp =
                endpoints.find((ep) => ep.path === selectedEndpointPath) || endpoints[0];
              return (
                <div className={styles.liveInspectorFooter}>
                  <span className={styles.liveTraceId}>{activeEp.traceId}</span>
                  <span className={styles.liveTraceMeta}>
                    {activeEp.method} {activeEp.path} · p95 {activeEp.latency}
                  </span>
                </div>
              );
            })()}
          </motion.div>
        </div>
      </section>

      {/* ── MONITORING WORKFLOW ── */}
      <section className={styles.workflowSection}>
        <div className={styles.workflowInner}>
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.2 }}
            variants={fadeInUp}
            className={styles.workflowHeader}
          >
            <div className={styles.sectionLabel}>WORKFLOW</div>
            <h2 className={styles.sectionTitle}>Monitor APIs In Minutes</h2>
            <p className={styles.sectionSub} style={{ margin: "0 auto" }}>
              A simple four-step workflow to bring full observability to every
              service in your stack.
            </p>
          </motion.div>

          <Suspense fallback={null}>
            <HowItWorks steps={workflow} />
          </Suspense>
        </div>
      </section>

      {/* ── ARCHITECTURE / BUILT FOR SCALE ── */}
      <section className={styles.scaleSection}>
        <div className={styles.scaleAmbientGlow} aria-hidden="true" />
        {/* Subtle flowing contour wave lines behind cards */}
        <svg
          className={styles.scaleWaves}
          viewBox="0 0 1440 420"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M-60 280 C 220 140, 420 380, 720 240 C 1020 100, 1220 330, 1500 180" stroke="rgba(168,85,247,0.12)" strokeWidth="1" />
          <path d="M-60 300 C 220 160, 420 400, 720 260 C 1020 120, 1220 350, 1500 200" stroke="rgba(168,85,247,0.09)" strokeWidth="1" />
          <path d="M-60 320 C 220 180, 420 420, 720 280 C 1020 140, 1220 370, 1500 220" stroke="rgba(168,85,247,0.07)" strokeWidth="1" />
          <path d="M-60 260 C 240 120, 440 360, 740 220 C 1040 80, 1240 310, 1500 160" stroke="rgba(99,102,241,0.08)" strokeWidth="1" />
          <path d="M-60 240 C 240 100, 440 340, 740 200 C 1040 60, 1240 290, 1500 140" stroke="rgba(99,102,241,0.05)" strokeWidth="1" />
        </svg>

        <div className={styles.scaleInner}>
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.2 }}
            variants={fadeInUp}
            className={styles.scaleHeader}
          >
            <div className={styles.sectionLabel}>ARCHITECTURE</div>
            <h2 className={styles.scaleTitle}>
              Built For Scale.
              <br />
              <span className={styles.scaleTitleMuted}>Engineered For Reliability.</span>
            </h2>
            <p className={styles.scaleSub}>
              ObserveX processes millions of API events and transforms them into
              actionable insights in real time. From ingestion to dashboard, every
              layer is built to scale with your traffic.
            </p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.2 }}
            variants={fadeInUp}
            className={styles.scaleBlueprintGrid}
          >
            {scaleHighlights.map((item) => (
              <div key={item.id} className={styles.scaleBlueprintCard}>
                {/* Extended drafting hairlines */}
                <span className={styles.bpTickTopLeft} aria-hidden="true" />
                <span className={styles.bpTickTopRight} aria-hidden="true" />
                <span className={styles.bpTickBottomLeft} aria-hidden="true" />
                <span className={styles.bpTickBottomRight} aria-hidden="true" />
                <div className={styles.scaleCardBackdrop} aria-hidden="true">
                  {renderCardBackdropSvg(item.id)}
                </div>

                <div className={styles.scaleCardIconWrap} aria-hidden="true">
                  {item.id === "ingestion" && (
                    <svg viewBox="0 0 40 40" fill="none" className={styles.scale3dIcon}>
                      <defs>
                        <linearGradient id="ingGradA" x1="8" y1="4" x2="32" y2="36" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#a855f7" />
                          <stop offset="0.55" stopColor="#6366f1" />
                          <stop offset="1" stopColor="#1e1b4b" />
                        </linearGradient>
                        <linearGradient id="ingRim" x1="10" y1="4" x2="28" y2="34" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#e9d5ff" stopOpacity="0.9" />
                          <stop offset="1" stopColor="#6366f1" stopOpacity="0.25" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M22.5 5L10 21.5H19.5L17 35L30 18H20.5L22.5 5Z"
                        fill="url(#ingGradA)"
                        stroke="url(#ingRim)"
                        strokeWidth="1.25"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                  {item.id === "aggregation" && (
                    <svg viewBox="0 0 40 40" fill="none" className={styles.scale3dIcon}>
                      <defs>
                        <linearGradient id="aggGrad" x1="6" y1="8" x2="34" y2="34" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#c084fc" />
                          <stop offset="0.5" stopColor="#6366f1" />
                          <stop offset="1" stopColor="#1e1b4b" />
                        </linearGradient>
                      </defs>
                      <rect x="6" y="21" width="6" height="12" rx="1.5" fill="url(#aggGrad)" stroke="rgba(233,213,255,0.65)" strokeWidth="1" />
                      <rect x="14" y="14" width="6" height="19" rx="1.5" fill="url(#aggGrad)" stroke="rgba(233,213,255,0.75)" strokeWidth="1" />
                      <rect x="22" y="8" width="6" height="25" rx="1.5" fill="url(#aggGrad)" stroke="rgba(233,213,255,0.85)" strokeWidth="1" />
                      <rect x="30" y="17" width="5" height="16" rx="1.5" fill="url(#aggGrad)" stroke="rgba(233,213,255,0.55)" strokeWidth="1" />
                    </svg>
                  )}
                  {item.id === "realtime" && (
                    <svg viewBox="0 0 40 40" fill="none" className={styles.scale3dIcon}>
                      <defs>
                        <linearGradient id="rtGrad" x1="6" y1="6" x2="34" y2="34" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#a855f7" />
                          <stop offset="0.55" stopColor="#4f46e5" />
                          <stop offset="1" stopColor="#0f172a" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M19 9C11.82 9 6 14.82 6 22C6 29.18 11.82 35 19 35C26.18 35 32 29.18 32 22H19V9Z"
                        fill="url(#rtGrad)"
                        stroke="rgba(233,213,255,0.7)"
                        strokeWidth="1.15"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M22.5 5.5V18.5H35.5C35.2 11.45 29.55 5.8 22.5 5.5Z"
                        fill="url(#rtGrad)"
                        stroke="rgba(233,213,255,0.85)"
                        strokeWidth="1.15"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </div>

                <h3 className={styles.scaleCardHeading}>{item.title}</h3>
                <p className={styles.scaleCardDesc}>{item.text}</p>
              </div>
            ))}
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.2 }}
            variants={fadeInUp}
            className={styles.scaleFooterCta}
          >
            <Button
              size="lg"
              onClick={goOnboard}
              className="h-11 px-6 text-[0.875rem]"
            >
              Get Started <ArrowRight size={16} />
            </Button>
          </motion.div>
        </div>
      </section>

      {/* ── INTEGRATIONS ── */}
      <section id="integrations" className={styles.integrationsSection}>
        <div className={styles.integrationsGlowAmbient} aria-hidden="true" />
        <div className={styles.integrationsInner}>
          {/* Header */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.2 }}
            variants={fadeInUp}
            className={styles.integrationsHeader}
          >
            <div className={styles.sectionLabel}>
              ECOSYSTEM & INTEGRATIONS
            </div>
            <h2 className={styles.sectionTitle}>
              Connect Your Entire Stack <br />
              <span className={styles.integrationsTitleGradient}>In Under 3 Minutes</span>
            </h2>
            <p className={styles.sectionSub} style={{ margin: "0 auto" }}>
              Native drop-in middlewares.
              Zero blocking threads. Zero infrastructure overhaul.
            </p>

          </motion.div>

          {/* Interactive 2-Column Hub */}
          <div className={styles.integrationsHubGrid}>
            {/* Left: Technology Cards Grid */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: false, amount: 0.15 }}
              variants={staggerContainer}
              className={styles.integrationCardsCol}
            >
              <div className={styles.integrationCardsGrid}>
                {INTEGRATIONS_DATA.map((item) => {
                  const isSelected = item.id === selectedIntegration.id;
                  return (
                    <motion.div
                      key={item.id}
                      variants={cardScale}
                      whileHover={{ y: -4, scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setSelectedIntegrationId(item.id)}
                      className={`${styles.integrationCard} ${
                        isSelected ? styles.integrationCardSelected : ""
                      }`}
                      style={{
                        "--tech-accent": item.accent,
                      }}
                    >
                      <div className={styles.cardTopRow}>
                        <div className={styles.cardLogoWrapper}>
                          {renderTechIcon(item.id)}
                        </div>
                        <div className={styles.cardTagBadge}>{item.tag}</div>
                      </div>

                      <div className={styles.cardBottomRow}>
                        <div className={styles.cardName}>{item.name}</div>
                      </div>

                      {isSelected && (
                        <div className={styles.selectedGlowBorder} />
                      )}
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>

            {/* Right: Live Interactive Terminal & Ingestion API Inspector */}
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: false, amount: 0.2 }}
              variants={slideFromRight}
              className={styles.inspectorTerminalWrapper}
            >
              <CodeBlock className={styles.integrationCodeBlock} dots={false}>
                {/* Terminal Window Header */}
                <CodeBlockHeader className={styles.terminalHeader}>
                  <div className={styles.terminalWindowControls}>
                    <span className={`${styles.controlDot} ${styles.redDot}`} />
                    <span className={`${styles.controlDot} ${styles.yellowDot}`} />
                    <span className={`${styles.controlDot} ${styles.greenDot}`} />
                  </div>
                  <div className={styles.terminalTitle}>
                    <span className={styles.terminalLogoMini}>
                      {renderTechIcon(selectedIntegration.id)}
                    </span>
                    <span className={styles.terminalFrameworkName}>
                      {selectedIntegration.name}
                    </span>
                    <span className={styles.terminalLivePill}>POST /api/hit</span>
                  </div>
                  <CodeBlockActions style={{ flexShrink: 0, marginLeft: "auto" }}>
                    <CodeBlockCopyButton
                      value={selectedIntegration.code}
                      className={styles.integrationCopyBtn}
                    />
                  </CodeBlockActions>
                </CodeBlockHeader>

                {/* Package Install Bar */}
                <div className={styles.terminalInstallBar}>
                  <div className={styles.installPrompt}>
                    <Terminal size={14} className={styles.terminalPromptIcon} />
                    <code>{selectedIntegration.install}</code>
                  </div>
                  <button
                    type="button"
                    className={styles.copyInstallBtn}
                    onClick={() => handleCopyInstallCmd(selectedIntegration.install)}
                    title="Copy install command"
                    aria-label="Copy install command"
                  >
                    {copiedInstallCmd ? <Check size={13} /> : <Copy size={13} />}
                  </button>
                </div>

                {/* Code Body with Syntax Tokenization and Line Numbers */}
                <CodeBlockContent
                  lineNumbers
                  language={selectedIntegration.lang || "javascript"}
                  className={styles.integrationCodeContent}
                >
                  {selectedIntegration.code}
                </CodeBlockContent>

                {/* Integration Metadata Card */}
                <CodeBlockFooter className={styles.terminalMetaFooter}>
                  <p className={styles.metaDescription}>
                    {selectedIntegration.desc}
                  </p>
                  <div className={styles.telemetryStatsRow}>
                    <div className={styles.statMetricItem}>
                      <span className={styles.statMetricLabel}>INGESTION ENDPOINT</span>
                      <span className={styles.statMetricValueHighlight}>POST /api/hit</span>
                    </div>
                    <div className={styles.statMetricItem}>
                      <span className={styles.statMetricLabel}>DISPATCH QUEUE</span>
                      <span className={styles.statMetricValue}>Async Non-Blocking</span>
                    </div>
                    <div className={styles.statMetricItem}>
                      <span className={styles.statMetricLabel}>FAIL MODE</span>
                      <span className={styles.statMetricValue}>Fails Open</span>
                    </div>
                  </div>
                </CodeBlockFooter>
              </CodeBlock>
            </motion.div>
          </div>

          {/* Bottom Trust Architecture Pillars */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.2 }}
            variants={fadeInUp}
            className={styles.scaleBlueprintGrid}
            style={{ marginTop: "2.75rem" }}
          >
            {[
              {
                id: "queue",
                title: "Asynchronous Ingestion",
                desc: "Telemetry collection is offloaded via RabbitMQ message queues. Zero CPU blocking or thread stalls.",
              },
              {
                id: "security",
                title: "Zero PII Ingestion",
                desc: "Strict client-side header scrubbing. Authentication tokens and request bodies stay in your VPC.",
              },
              {
                id: "universal",
                title: "Universal Ingestion API",
                desc: "Any language, Lambda, CLI tool, or edge worker can stream telemetry via raw RFC 7231 HTTP POST.",
              },
            ].map((pillar) => (
              <div key={pillar.id} className={styles.scaleBlueprintCard}>
                <span className={styles.bpTickTopLeft} aria-hidden="true" />
                <span className={styles.bpTickTopRight} aria-hidden="true" />
                <span className={styles.bpTickBottomLeft} aria-hidden="true" />
                <span className={styles.bpTickBottomRight} aria-hidden="true" />
                <div className={styles.scaleCardBackdrop} aria-hidden="true">
                  {renderCardBackdropSvg(pillar.id)}
                </div>

                <div className={styles.scaleCardIconWrap} aria-hidden="true">
                  {pillar.id === "queue" && (
                    <svg viewBox="0 0 40 40" fill="none" className={styles.scale3dIcon}>
                      <defs>
                        <linearGradient id="asyncGrad" x1="8" y1="4" x2="32" y2="36" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#a855f7" />
                          <stop offset="0.55" stopColor="#6366f1" />
                          <stop offset="1" stopColor="#1e1b4b" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M22.5 5L10 21.5H19.5L17 35L30 18H20.5L22.5 5Z"
                        fill="url(#asyncGrad)"
                        stroke="rgba(233,213,255,0.8)"
                        strokeWidth="1.2"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                  {pillar.id === "security" && (
                    <svg viewBox="0 0 40 40" fill="none" className={styles.scale3dIcon}>
                      <defs>
                        <linearGradient id="piiGrad" x1="8" y1="5" x2="32" y2="35" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#a855f7" />
                          <stop offset="0.55" stopColor="#4f46e5" />
                          <stop offset="1" stopColor="#0f172a" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M20 5L32 10V19.5C32 27.1 26.85 33.4 20 35.5C13.15 33.4 8 27.1 8 19.5V10L20 5Z"
                        fill="url(#piiGrad)"
                        stroke="rgba(233,213,255,0.8)"
                        strokeWidth="1.2"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M15.5 20.5L18.5 23.5L25 16.5"
                        stroke="#f3e8ff"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                  {pillar.id === "universal" && (
                    <svg viewBox="0 0 40 40" fill="none" className={styles.scale3dIcon}>
                      <defs>
                        <linearGradient id="uniGrad" x1="6" y1="8" x2="34" y2="32" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#c084fc" />
                          <stop offset="0.55" stopColor="#6366f1" />
                          <stop offset="1" stopColor="#1e1b4b" />
                        </linearGradient>
                      </defs>
                      <rect
                        x="6"
                        y="8"
                        width="28"
                        height="24"
                        rx="4"
                        fill="url(#uniGrad)"
                        stroke="rgba(233,213,255,0.8)"
                        strokeWidth="1.2"
                      />
                      <path
                        d="M15 16L11 20L15 24M25 16L29 20L25 24M21.5 14.5L18.5 25.5"
                        stroke="#f3e8ff"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </div>

                <h3 className={styles.scaleCardHeading}>{pillar.title}</h3>
                <p className={styles.scaleCardDesc}>{pillar.desc}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── STATS BAR ── */}
      <div className={styles.statsBar}>
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: false, amount: 0.3 }}
          variants={staggerContainer}
          className={styles.statsBarInner}
        >
          {stats.map((s) => (
            <motion.div key={s.label} variants={fadeInUp} className={styles.statItem}>
              <div className={styles.statVal}>
                {s.val}
                <sup>{s.sup}</sup>
              </div>
              <div className={styles.statLabel}>{s.label}</div>
            </motion.div>
          ))}
        </motion.div>
      </div>

      {/* ── DEVELOPER FRIENDLY ── */}
      <section id="docs" className={styles.smartSection}>
        <div className={styles.smartSectionInner}>
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.2 }}
            variants={fadeInUp}
            className={styles.smartHeader}
          >
            <div className={styles.sectionLabel}>UNIVERSAL INGESTION API</div>
            <h2 className={styles.sectionTitle}>
              Zero Dependency Monitoring.<br />
              Production Ready Insights.
            </h2>
            <p className={styles.sectionSub}>
              No proprietary SDK required. Stream API hit metrics directly to the high-throughput{" "}
              <code>/api/hit</code> ingestion endpoint using native HTTP requests, axios, or minimal middleware wrappers.
            </p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.2 }}
            variants={fadeInUp}
            className={styles.smartCodeWrapper}
          >
            <div className={styles.codeGlow} />
            <CodeBlock className={styles.codeVisual} dots={false}>
              <CodeBlockHeader className={styles.codeHeader}>
                <div className={styles.codeDots} aria-hidden="true">
                  <span /> <span /> <span />
                </div>
                <div className={styles.codeTabs}>
                  {Object.entries(CODE_EXAMPLES).map(([key, item]) => (
                    <button
                      key={key}
                      type="button"
                      className={`${styles.codeTab} ${activeTab === key ? styles.codeTabActive : ""}`}
                      onClick={() => setActiveTab(key)}
                    >
                      {item.icon && (
                        <img
                          src={item.icon}
                          alt=""
                          width={16}
                          height={16}
                          decoding="async"
                          className={`${styles.codeTabIcon} ${item.invert ? styles.techIconInvert : ""}`}
                        />
                      )}
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
                <CodeBlockActions style={{ flexShrink: 0, marginLeft: "auto" }}>
                  <CodeBlockCopyButton
                    value={CODE_EXAMPLES[activeTab].code}
                    className={styles.codeCopyBtn}
                  />
                </CodeBlockActions>
              </CodeBlockHeader>

              <div className={styles.codeSubBar}>
                <span className={styles.codeFileIndicator}>
                  {CODE_EXAMPLES[activeTab].icon ? (
                    <img
                      src={CODE_EXAMPLES[activeTab].icon}
                      alt=""
                      width={14}
                      height={14}
                      decoding="async"
                      className={`${styles.codeFileMiniIcon} ${
                        CODE_EXAMPLES[activeTab].invert ? styles.techIconInvert : ""
                      }`}
                    />
                  ) : (
                    <Terminal size={12} className={styles.fileIcon} />
                  )}
                  {CODE_EXAMPLES[activeTab].file}
                </span>
                <span className={styles.codeLangPill}>{CODE_EXAMPLES[activeTab].label}</span>
              </div>

              <CodeBlockContent
                lineNumbers
                language={CODE_EXAMPLES[activeTab].label.toLowerCase()}
                className={styles.landingCodeBlockContent}
              >
                {CODE_EXAMPLES[activeTab].code}
              </CodeBlockContent>

              <CodeBlockFooter className={styles.codeFooter}>
                <div className={styles.codePillGroup}>
                  <span className={styles.livePulseDot} />
                  <span className={styles.codePill}>{CODE_EXAMPLES[activeTab].pill}</span>
                </div>
                <div className={styles.codeStatusGroup}>
                  <span className={styles.codeStatusBadge}>
                    {CODE_EXAMPLES[activeTab].status}
                  </span>
                </div>
              </CodeBlockFooter>
            </CodeBlock>
          </motion.div>

          {/* Blueprint 3-Column Architecture Cards */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.15 }}
            variants={staggerContainer}
            className={styles.scaleBlueprintGrid}
            style={{ maxWidth: "1060px", margin: "2.25rem auto 0" }}
          >
            {[
              {
                id: "queue",
                title: "Asynchronous Queue Pipeline",
                desc: "Ingested hits are offloaded directly to RabbitMQ message queues with publisher confirms, eliminating database write latency on your server.",
              },
              {
                id: "storage",
                title: "Dual Store Persistence",
                desc: "Raw transaction records are stored in MongoDB while PostgreSQL maintains hourly time-bucketed aggregates for millisecond dashboard reads.",
              },
              {
                id: "security",
                title: "Scoped API Key Security",
                desc: "Generate granular keys with allowed service names, IP/origin restrictions, and isolated development, staging, or production environments.",
              },
            ].map((sf) => (
              <motion.div
                key={sf.title}
                variants={cardScale}
                className={styles.scaleBlueprintCard}
              >
                <span className={styles.bpTickTopLeft} aria-hidden="true" />
                <span className={styles.bpTickTopRight} aria-hidden="true" />
                <span className={styles.bpTickBottomLeft} aria-hidden="true" />
                <span className={styles.bpTickBottomRight} aria-hidden="true" />
                <div className={styles.scaleCardBackdrop} aria-hidden="true">
                  {renderCardBackdropSvg(sf.id)}
                </div>

                <div className={styles.scaleCardIconWrap} aria-hidden="true">
                  {sf.id === "queue" && (
                    <svg viewBox="0 0 40 40" fill="none" className={styles.scale3dIcon}>
                      <defs>
                        <linearGradient id="queueGrad" x1="8" y1="4" x2="32" y2="36" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#a855f7" />
                          <stop offset="0.55" stopColor="#6366f1" />
                          <stop offset="1" stopColor="#1e1b4b" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M22.5 5L10 21.5H19.5L17 35L30 18H20.5L22.5 5Z"
                        fill="url(#queueGrad)"
                        stroke="rgba(233,213,255,0.8)"
                        strokeWidth="1.2"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                  {sf.id === "storage" && (
                    <svg viewBox="0 0 40 40" fill="none" className={styles.scale3dIcon}>
                      <defs>
                        <linearGradient id="storeGrad" x1="6" y1="6" x2="34" y2="34" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#c084fc" />
                          <stop offset="0.55" stopColor="#6366f1" />
                          <stop offset="1" stopColor="#1e1b4b" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M20 6L34 13L20 20L6 13L20 6Z"
                        fill="url(#storeGrad)"
                        stroke="rgba(233,213,255,0.85)"
                        strokeWidth="1.15"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M6 20L20 27L34 20"
                        stroke="rgba(233,213,255,0.7)"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M6 27L20 34L34 27"
                        stroke="rgba(168,85,247,0.65)"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                  {sf.id === "security" && (
                    <svg viewBox="0 0 40 40" fill="none" className={styles.scale3dIcon}>
                      <defs>
                        <linearGradient id="secGrad" x1="8" y1="5" x2="32" y2="35" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#a855f7" />
                          <stop offset="0.55" stopColor="#4f46e5" />
                          <stop offset="1" stopColor="#0f172a" />
                        </linearGradient>
                      </defs>
                      <path
                        d="M20 5L32 10V19.5C32 27.1 26.85 33.4 20 35.5C13.15 33.4 8 27.1 8 19.5V10L20 5Z"
                        fill="url(#secGrad)"
                        stroke="rgba(233,213,255,0.8)"
                        strokeWidth="1.2"
                        strokeLinejoin="round"
                      />
                      <path
                        d="M15.5 20.5L18.5 23.5L25 16.5"
                        stroke="#f3e8ff"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </div>

                <h3 className={styles.scaleCardHeading}>{sf.title}</h3>
                <p className={styles.scaleCardDesc}>{sf.desc}</p>
              </motion.div>
            ))}
          </motion.div>

          <div className={styles.docsActionRowCentered}>
            <Link to="/docs" className={styles.readDocsBtn}>
              <BookOpen size={16} />
              <span>Read Full Documentation</span>
              <ArrowRight size={16} className={styles.readDocsArrow} />
            </Link>
            <Link to="/docs#quickstart" className={styles.quickstartBtn}>
              <span>Quickstart Guide</span>
              <span className={styles.quickstartPill}>5 min</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ── TESTIMONIALS ── */}
      <section className={styles.testimonialsSection}>
        <div className={styles.testimonialsInner}>
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.2 }}
            variants={fadeInUp}
            className={styles.testimonialHeader}
          >
            <div className={styles.sectionLabel}>TESTIMONIALS</div>
            <h2 className={styles.sectionTitle}>
              Loved By<br />Developers
            </h2>
            <p className={styles.sectionSub} style={{ margin: "0 auto" }}>
              Engineering teams use ObserveX to ship more reliable APIs every day.
            </p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.1 }}
            variants={staggerContainer}
            className={styles.testimonialGrid}
          >
            {testimonials.map((t) => (
              <motion.div
                key={t.name}
                variants={cardScale}
                whileHover={{ y: -6, scale: 1.02 }}
                className={styles.testimonialCard}
              >
                <div className={styles.starsRow}>★★★★★</div>
                <p className={styles.testimonialText}>"{t.text}"</p>
                <div className={styles.testimonialAuthor}>
                  <div className={styles.testimonialAvatar}>{initials(t.name)}</div>
                  <div>
                    <div className={styles.testimonialName}>{t.name}</div>
                    <div className={styles.testimonialRole}>{t.role}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ── FAQ SECTION ── */}
      <section id="faq" className={styles.faqSection}>
        <div className={styles.faqInner}>
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.2 }}
            variants={fadeInUp}
            className={styles.faqHeader}
          >
            <div className={styles.sectionLabel}>FAQ</div>
            <h2 className={styles.sectionTitle}>
              Frequently Asked Questions
            </h2>
            <p className={styles.sectionSub}>
              Everything you need to know about ObserveX architecture, REST API ingestion, and telemetry security.
            </p>
          </motion.div>

          {/* FAQ Accordion List */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.1 }}
            variants={staggerContainer}
            className={styles.faqList}
          >
            {faqs.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <motion.div
                  key={faq.id}
                  variants={cardScale}
                  layout
                  className={`${styles.faqCard} ${isOpen ? styles.faqCardOpen : ""}`}
                >
                  <button
                    type="button"
                    className={styles.faqTrigger}
                    onClick={() => toggleFaq(faq.id)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-answer-${faq.id}`}
                  >
                    <span className={styles.faqQuestionText}>{faq.question}</span>
                    <div
                      className={`${styles.faqChevron} ${
                        isOpen ? styles.faqChevronOpen : ""
                      }`}
                      aria-hidden="true"
                    >
                      <ChevronDown />
                    </div>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`faq-answer-${faq.id}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                        style={{ overflow: "hidden" }}
                      >
                        <div className={styles.faqAnswer}>{faq.answer}</div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}
          </motion.div>

          {/* FAQ Footer Card */}
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.2 }}
            variants={fadeInUp}
            className={styles.faqFooterCard}
          >
            <div className={styles.faqFooterText}>
              <h3>Still have questions?</h3>
              <p>
                Can't find the answer you're looking for? Reach out to our engineering team or explore the docs.
              </p>
            </div>
            <div className={styles.faqFooterActions}>
              <Link to="/docs" className={styles.btnPrimary} style={{ display: "inline-flex" }}>
                <BookOpen size={16} />
                <span>Documentation</span>
              </Link>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={goOnboard}
              >
                <span>Get Started</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── CTA ── */}
      <section className={styles.ctaSection}>
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
          variants={fadeInUp}
          className={styles.ctaInner}
        >
          <div className={styles.sectionLabel} style={{ color: "#6ee7a0" }}>
            GET STARTED
          </div>
          <h2 className={styles.ctaTitle}>
            Start Monitoring Your<br />APIs Today
          </h2>
          <p className={styles.ctaSub}>
            Join teams using ObserveX to improve reliability, detect failures
            faster, and gain complete visibility into API performance.
          </p>
          <div className={styles.ctaActions}>
            <Button
              size="lg"
              onClick={goOnboard}
              className="h-11 px-7 text-[0.9rem]"
            >
              Get Started Free <ArrowRight size={16} />
            </Button>
          </div>
        </motion.div>
      </section>
      </main>

      {/* ── FOOTER ── */}
      <Suspense fallback={null}>
        <Footer />
      </Suspense>
    </div>
  );
}

export default LandingPage;
