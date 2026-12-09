import { useCallback, useMemo } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { HalftoneWordmarkFooter } from "../ui/halftone-wordmark-footer";

export function Footer({ style, preset }) {
  const navigate = useNavigate();
  const location = useLocation();

  const scrollToTarget = useCallback((elementId) => {
    const scrollTop = () => {
      if (window.__lenis && typeof window.__lenis.scrollTo === "function") {
        window.__lenis.scrollTo(0);
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    };

    if (!elementId) {
      scrollTop();
      return;
    }

    const el = document.getElementById(elementId);
    if (el) {
      if (window.__lenis && typeof window.__lenis.scrollTo === "function") {
        window.__lenis.scrollTo(el);
      } else {
        el.scrollIntoView({ behavior: "smooth" });
      }
    } else {
      scrollTop();
    }
  }, []);

  const handleAnchorNav = useCallback(
    (e, anchorId) => {
      e.preventDefault();
      if (location.pathname === "/") {
        scrollToTarget(anchorId);
      } else {
        navigate("/");
        setTimeout(() => {
          scrollToTarget(anchorId);
        }, 120);
      }
    },
    [location.pathname, navigate, scrollToTarget]
  );

  const handleLogoClick = useCallback(
    (e) => {
      handleAnchorNav(e, "homepage");
    },
    [handleAnchorNav]
  );

  const resolvedPreset = useMemo(() => {
    if (preset) return preset;
    if (
      typeof style?.background === "string" &&
      style.background.includes("225")
    ) {
      return "slate";
    }
    return "observex";
  }, [preset, style]);

  const columns = useMemo(
    () => [
      {
        heading: "Product",
        items: [
          {
            label: "Home",
            href: "/#homepage",
            onClick: (e) => handleAnchorNav(e, "homepage"),
          },
          {
            label: "MCP Server",
            href: "/#mcp",
            onClick: (e) => handleAnchorNav(e, "mcp"),
          },
          {
            label: "Integrations",
            href: "/#integrations",
            onClick: (e) => handleAnchorNav(e, "integrations"),
          },
          {
            label: "FAQ",
            href: "/#faq",
            onClick: (e) => handleAnchorNav(e, "faq"),
          },
          {
            label: "Documentation",
            href: "/docs",
          },
        ],
      },
      {
        heading: "Platform",
        items: [
          {
            label: "Login",
            href: "/login",
          },
          {
            label: "Get Started",
            href: "/onboard-super-admin",
          },
        ],
      },
      {
        heading: "Explore",
        items: [
          {
            label: "About",
            href: "/about",
          },
          {
            label: "Privacy Policy",
            href: "/privacy",
          },
          {
            label: "Terms",
            href: "/terms",
          },
        ],
      },
    ],
    [handleAnchorNav]
  );

  const renderLink = useCallback((item, className) => {
    if (item.href.startsWith("/#") || item.onClick) {
      return (
        <a
          href={item.href}
          onClick={item.onClick}
          className={className}
          style={{ fontFamily: "var(--font-body, 'Poppins', sans-serif)" }}
        >
          <span>{item.label}</span>
        </a>
      );
    }

    return (
      <Link
        to={item.href}
        viewTransition
        className={className}
        style={{ fontFamily: "var(--font-body, 'Poppins', sans-serif)" }}
      >
        <span>{item.label}</span>
      </Link>
    );
  }, []);

  const brandSlot = (
    <Link
      to="/"
      onClick={handleLogoClick}
      className="inline-block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 rounded-sm"
      aria-label="ObserveX Home"
    >
      <img
        src="/Logo-Dark.webp"
        alt="ObserveX"
        width={146}
        height={32}
        loading="lazy"
        decoding="async"
        className="w-[146px] max-w-full h-auto object-contain opacity-95 hover:opacity-100 transition-opacity duration-200"
        style={{ filter: "brightness(0) invert(1)" }}
      />
    </Link>
  );

  return (
    <HalftoneWordmarkFooter
      wordmark="ObserveX"
      studioLine="REST INGESTION · MCP NATIVE · REAL-TIME TELEMETRY"
      brandSlot={brandSlot}
      description="Real-time API monitoring and observability for modern engineering teams. Track every request, every endpoint, every millisecond."
      columns={columns}
      copyright="© 2026 ObserveX. All rights reserved."
      tagline="Built for engineers who ship."
      interactionHint="Move pointer or click wordmark"
      backToTopLabel="Back to top"
      onBackToTop={() => scrollToTarget()}
      renderLink={renderLink}
      preset={resolvedPreset}
      style={style}
    />
  );
}

export default Footer;
