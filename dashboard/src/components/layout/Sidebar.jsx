import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { cn } from "../../lib/utils";
import { useAuth } from "../../contexts/AuthContext";
import {
  LayoutDashboard,
  Settings,
  BarChart3,
  LineChart,
  Building2,
  Users,
  Key,
  ScrollText,
  BookOpen,
  Plus,
  Download,
  Bot,
} from "lucide-react";
import { useTheme } from "../../contexts/ThemeContext";
import { usePwa } from "../../contexts/PwaContext";
import styles from "../../styles/modules/layout/Sidebar.module.scss";

function NavSection({ title, items, onClose }) {
  const location = useLocation();
  return (
    <div className={styles.navSection}>
      {title && <p className={styles.sectionTitle}>{title}</p>}
      <div className={styles.navList}>
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={`${item.title}-${item.href}`}
              to={item.href}
              end={item.end}
              viewTransition
              onClick={onClose}
              className={({ isActive }) => {
                const active = item.matchActive
                  ? item.matchActive(location.pathname)
                  : isActive;
                return cn(styles.navLink, active && styles.active);
              }}
            >
              <Icon aria-hidden="true" />
              <div className={styles.navItem}>
                <div>{item.title}</div>
              </div>
            </NavLink>
          );
        })}
      </div>
    </div>
  );
}

export function Sidebar({ isOpen, onClose, onOpenRegisterModal }) {
  const { currentTheme } = useTheme();
  const navigate = useNavigate();
  const { isSuperAdmin, isClientAdmin, clientId } = useAuth();
  const { isInstallable, isInstalled, installPwa } = usePwa();
  const logoSrc =
    currentTheme === "dark" ? "/Logo-Dark.webp" : "/Logo-Light.webp";

  const dashboardItems = [
    {
      title: "Overview",
      href: "/client/dashboard",
      icon: LayoutDashboard,
      end: true,
    },
  ];

  const analyticsItems = [
    {
      title: "Analytics Overview",
      href: "/analytics",
      icon: BarChart3,
      end: true,
    },
    {
      title: "Endpoint Analytics",
      href: "/analytics/endpoints",
      icon: LineChart,
      end: true,
    },
  ];

  const adminItems = isSuperAdmin
    ? [
        {
          title: "All Clients",
          href: "/admin/clients",
          icon: Building2,
          end: true,
        },
        {
          title: "Create Client",
          href: "/admin/clients/create",
          icon: Plus,
          end: true,
        },
      ]
    : [];

  const location = useLocation();
  const matchedClientId = location.pathname.match(/^\/admin\/clients\/([0-9a-fA-F]{24})/)?.[1];

  const apiKeysHref = isSuperAdmin
    ? (matchedClientId ? `/admin/clients/${matchedClientId}/api-keys` : "/admin/clients")
    : clientId
      ? `/admin/clients/${clientId}/api-keys`
      : "/settings";

  const bottomItems = [
    ...(!isSuperAdmin && isClientAdmin && clientId
      ? [
          {
            title: "Team Members",
            href: `/admin/clients/${clientId}`,
            icon: Users,
            end: true,
          },
        ]
      : []),
    {
      title: "API Keys",
      href: apiKeysHref,
      icon: Key,
      end: true,
      matchActive: (pathname) => /\/api-keys$/.test(pathname),
    },
    { title: "Activity Logs", href: "/activity", icon: ScrollText, end: true },
    { title: "Documentation", href: "/docs", icon: BookOpen, end: true },
    { title: "AI & MCP", href: "/integrations/mcp", icon: Bot, end: true },
    { title: "Settings", href: "/settings", icon: Settings, end: true },
  ];

  return (
    <>
      {isOpen && (
        <div
          className={styles.mobileOverlay}
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        className={cn(styles.sidebar, !isOpen && styles.closed)}
        aria-label="Sidebar"
        aria-expanded={isOpen}
      >
        <div className={styles.sidebarContainer}>
          <div
            className={styles.logoSection}
            onClick={() => {
              navigate("/client/dashboard", { viewTransition: true });
              onClose?.();
            }}
            role="button"
            tabIndex={0}
            style={{ cursor: "pointer" }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                navigate("/client/dashboard", { viewTransition: true });
                onClose?.();
              }
            }}
          >
            <div className={styles.logoIcon}>
              <img
                src={logoSrc}
                alt="ObserveX logo"
                decoding="async"
                className={styles.logoImage}
              />
            </div>
          </div>

          <nav className={styles.navigation} aria-label="Main navigation">
            <NavSection
              title="Dashboard"
              items={dashboardItems}
              onClose={onClose}
            />
            <NavSection
              title="Analytics"
              items={analyticsItems}
              onClose={onClose}
            />
            {isSuperAdmin && adminItems.length > 0 && (
              <NavSection
                title="Clients"
                items={adminItems}
                onClose={onClose}
              />
            )}
            {isSuperAdmin && (
              <div className={styles.navSection}>
                <p className={styles.sectionTitle}>Users</p>

                <button
                  type="button"
                  className={styles.navActionButton}
                  onClick={() => {
                    onOpenRegisterModal?.();
                    onClose?.();
                  }}
                >
                  <Users size={18} />

                  <div className={styles.navItem}>
                    <div>Register User</div>
                  </div>
                </button>
              </div>
            )}
          </nav>

          <div className={styles.bottomNavigation}>
            <NavSection items={bottomItems} onClose={onClose} />
            {!isInstalled && (
              <button
                type="button"
                className={styles.navActionButton}
                onClick={() => {
                  installPwa();
                  onClose?.();
                }}
                style={{
                  marginTop: '0.5rem',
                }}
                aria-label="Install ObserveX App"
              >
                <Download size={18} />
                <div className={styles.navItem}>
                  <div>Install App</div>
                </div>
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
