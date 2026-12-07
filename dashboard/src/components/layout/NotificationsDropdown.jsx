import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, AlertOctagon, AlertTriangle, BarChart3, Bell, CheckCircle, Info, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useDashboardQuery } from '../../hooks/useDashboardQuery';
import styles from '../../styles/modules/layout/NotificationsDropdown.module.scss';

const READ_STORAGE_KEY = 'observex_read_notifications';
const DISMISSED_STORAGE_KEY = 'observex_dismissed_notifications';

function loadStoredSet(key) {
    try {
        const raw = localStorage.getItem(key);
        const parsed = raw ? JSON.parse(raw) : [];
        return new Set(Array.isArray(parsed) ? parsed : []);
    } catch {
        return new Set();
    }
}

function saveStoredSet(key, set) {
    try {
        localStorage.setItem(key, JSON.stringify([...set]));
    } catch {
        // Ignore storage quota errors
    }
}

function getTypeBadge(type) {
    switch (type) {
        case 'error':
            return (
                <span className={`${styles.iconOrb} ${styles.orbError}`} aria-hidden="true">
                    <AlertOctagon size={15} />
                </span>
            );
        case 'warning':
            return (
                <span className={`${styles.iconOrb} ${styles.orbWarning}`} aria-hidden="true">
                    <AlertTriangle size={15} />
                </span>
            );
        case 'success':
            return (
                <span className={`${styles.iconOrb} ${styles.orbSuccess}`} aria-hidden="true">
                    <CheckCircle size={15} />
                </span>
            );
        default:
            return (
                <span className={`${styles.iconOrb} ${styles.orbInfo}`} aria-hidden="true">
                    <Info size={15} />
                </span>
            );
    }
}

export function NotificationsDropdown() {
    const [open, setOpen] = useState(false);
    const [readIds, setReadIds] = useState(() => loadStoredSet(READ_STORAGE_KEY));
    const [dismissedIds, setDismissedIds] = useState(() => loadStoredSet(DISMISSED_STORAGE_KEY));
    const ref = useRef(null);
    const navigate = useNavigate();
    const { isSuperAdmin, clientId } = useAuth();

    const queryParams = useMemo(() => (isSuperAdmin ? {} : { clientId }), [isSuperAdmin, clientId]);
    const { data } = useDashboardQuery(queryParams);

    const stats = data?.data?.stats;
    const topEndpoints = data?.data?.topEndpoints ?? [];

    const liveNotifications = useMemo(() => {
        const items = [];
        if (!stats) return items;

        const totalHits = stats.totalHits ?? 0;
        const errorRate = Number(stats.errorRate ?? 0);
        const errorHits = stats.errorHits ?? 0;
        const avgLatency = Number(stats.avgLatency ?? 0);

        if (errorRate >= 5) {
            items.push({
                id: `err-rate-${errorRate.toFixed(1)}-${errorHits}`,
                type: 'error',
                title: `Critical error rate (${errorRate.toFixed(1)}%)`,
                detail: `${errorHits.toLocaleString()} failed requests out of ${totalHits.toLocaleString()} total.`,
                time: 'Last 24h',
                href: '/analytics',
            });
        } else if (errorRate >= 1) {
            items.push({
                id: `warn-rate-${errorRate.toFixed(1)}-${errorHits}`,
                type: 'warning',
                title: `Elevated error rate (${errorRate.toFixed(1)}%)`,
                detail: `${errorHits.toLocaleString()} failed requests detected.`,
                time: 'Last 24h',
                href: '/analytics',
            });
        }

        const failingEndpoints = topEndpoints.filter((ep) => Number(ep.errorHits) > 0).slice(0, 2);
        for (const ep of failingEndpoints) {
            items.push({
                id: `ep-err-${ep.serviceName}-${ep.method}-${ep.endpoint}-${ep.errorHits}`,
                type: parseFloat(ep.errorRate) >= 25 ? 'error' : 'warning',
                title: `${ep.method} ${ep.endpoint}`,
                detail: `${ep.errorRate}% error rate (${ep.errorHits} failed) on ${ep.serviceName}.`,
                time: 'Endpoint alert',
                href: '/analytics/endpoints',
            });
        }

        const slowest = topEndpoints.reduce((best, ep) => {
            if (!best) return ep;
            return (parseFloat(ep.avgLatency) || 0) > (parseFloat(best.avgLatency) || 0) ? ep : best;
        }, null);

        if (slowest && parseFloat(slowest.avgLatency) >= 1000) {
            items.push({
                id: `ep-slow-${slowest.serviceName}-${slowest.method}-${slowest.endpoint}`,
                type: 'warning',
                title: `High latency on ${slowest.method} ${slowest.endpoint}`,
                detail: `Averaging ${Number(slowest.avgLatency).toFixed(0)} ms (${slowest.serviceName}).`,
                time: 'Latency alert',
                href: '/analytics/endpoints',
            });
        } else if (avgLatency >= 800) {
            items.push({
                id: `avg-slow-${avgLatency.toFixed(0)}`,
                type: 'warning',
                title: `High average latency (${avgLatency.toFixed(0)} ms)`,
                detail: 'Overall API response time is above 800 ms.',
                time: 'Last 24h',
                href: '/analytics',
            });
        }

        if (totalHits > 0 && errorHits === 0) {
            items.push({
                id: `healthy-${totalHits}`,
                type: 'success',
                title: 'All monitored APIs healthy',
                detail: `${totalHits.toLocaleString()} requests processed with 0 errors.`,
                time: 'Last 24h',
                href: '/analytics',
            });
        } else if (totalHits === 0) {
            items.push({
                id: 'no-traffic-24h',
                type: 'info',
                title: 'No API traffic in last 24h',
                detail: 'Send requests with your SDK or middleware to see live telemetry.',
                time: 'System',
                href: '/docs',
            });
        }

        return items;
    }, [stats, topEndpoints]);

    const visibleNotifications = useMemo(
        () => liveNotifications.filter((n) => !dismissedIds.has(n.id)),
        [liveNotifications, dismissedIds]
    );

    const unreadCount = useMemo(
        () => visibleNotifications.filter((n) => !readIds.has(n.id)).length,
        [visibleNotifications, readIds]
    );

    useEffect(() => {
        if (!open) return;

        const handleClick = (e) => {
            if (ref.current && !ref.current.contains(e.target)) setOpen(false);
        };
        const handleEscape = (e) => {
            if (e.key === 'Escape') setOpen(false);
        };

        document.addEventListener('mousedown', handleClick);
        document.addEventListener('keydown', handleEscape);
        return () => {
            document.removeEventListener('mousedown', handleClick);
            document.removeEventListener('keydown', handleEscape);
        };
    }, [open]);

    const markRead = (id) => {
        setReadIds((prev) => {
            if (prev.has(id)) return prev;
            const next = new Set(prev);
            next.add(id);
            saveStoredSet(READ_STORAGE_KEY, next);
            return next;
        });
    };

    const markAllRead = () => {
        setReadIds((prev) => {
            const next = new Set(prev);
            for (const n of visibleNotifications) next.add(n.id);
            saveStoredSet(READ_STORAGE_KEY, next);
            return next;
        });
    };

    const dismissOne = (e, id) => {
        e.stopPropagation();
        setDismissedIds((prev) => {
            const next = new Set(prev);
            next.add(id);
            saveStoredSet(DISMISSED_STORAGE_KEY, next);
            return next;
        });
    };

    const clearAll = () => {
        setDismissedIds((prev) => {
            const next = new Set(prev);
            for (const n of visibleNotifications) next.add(n.id);
            saveStoredSet(DISMISSED_STORAGE_KEY, next);
            return next;
        });
    };

    const handleItemClick = (notification) => {
        markRead(notification.id);
        setOpen(false);
        if (notification.href) {
            navigate(notification.href);
        }
    };

    return (
        <div className={styles.wrapper} ref={ref}>
            <button
                type="button"
                className={styles.trigger}
                onClick={() => setOpen((prev) => !prev)}
                aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
                aria-expanded={open}
            >
                <Bell size={18} aria-hidden="true" />
                {unreadCount > 0 && (
                    <span className={styles.badge}>{unreadCount > 9 ? '9+' : unreadCount}</span>
                )}
            </button>

            {open && (
                <div className={styles.dropdown} role="menu" aria-label="Notifications">
                    <div className={styles.header}>
                        <h3>
                            Notifications
                            {unreadCount > 0 && (
                                <span className={styles.unreadCount}>{unreadCount} new</span>
                            )}
                        </h3>
                        <div className={styles.headerActions}>
                            {unreadCount > 0 && (
                                <button type="button" className={styles.textAction} onClick={markAllRead}>
                                    Mark all read
                                </button>
                            )}
                            {visibleNotifications.length > 0 && (
                                <button type="button" className={styles.textAction} onClick={clearAll}>
                                    Clear
                                </button>
                            )}
                        </div>
                    </div>

                    <div className={styles.list}>
                        {visibleNotifications.length === 0 ? (
                            <p className={styles.empty}>You&apos;re all caught up, no active alerts.</p>
                        ) : (
                            visibleNotifications.map((n) => {
                                const isUnread = !readIds.has(n.id);
                                return (
                                    <div
                                        key={n.id}
                                        className={`${styles.item} ${isUnread ? styles.itemUnread : ''}`}
                                        role="menuitem"
                                        tabIndex={0}
                                        onClick={() => handleItemClick(n)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === ' ') {
                                                e.preventDefault();
                                                handleItemClick(n);
                                            }
                                        }}
                                    >
                                        <div className={styles.itemLeft}>
                                            {getTypeBadge(n.type)}
                                            <div className={styles.itemBody}>
                                                <p className={styles.itemTitle}>{n.title}</p>
                                                {n.detail && <p className={styles.itemDetail}>{n.detail}</p>}
                                                <span className={styles.itemMeta}>{n.time}</span>
                                            </div>
                                        </div>

                                        <div className={styles.itemActions}>
                                            {isUnread && <span className={styles.unreadDot} title="Unread" />}
                                            <button
                                                type="button"
                                                className={styles.dismissBtn}
                                                onClick={(e) => dismissOne(e, n.id)}
                                                aria-label="Dismiss notification"
                                                title="Dismiss"
                                            >
                                                <X size={13} />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>

                    <div className={styles.footer}>
                        <button
                            type="button"
                            className={styles.footerLink}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={() => {
                                setOpen(false);
                                navigate('/activity');
                            }}
                        >
                            <Activity size={13} aria-hidden="true" />
                            <span>Activity Logs</span>
                        </button>
                        <button
                            type="button"
                            className={styles.footerLink}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={() => {
                                setOpen(false);
                                navigate('/analytics');
                            }}
                        >
                            <BarChart3 size={13} aria-hidden="true" />
                            <span>Open Analytics</span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
