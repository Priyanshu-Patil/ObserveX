import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Activity,
    AlertTriangle,
    ArrowUpRight,
    CheckCircle2,
    Clock,
    Gauge,
    Layers,
    Server,
    ShieldCheck,
    Zap,
} from 'lucide-react';
import { Badge } from '../ui/Badge';
import { CopyButton } from '../ui/CopyButton';
import { DataTable } from '../ui/DataTable';
import { SearchInput } from '../ui/SearchInput';
import { Tabs } from '../ui/Tabs';
import { getMethodColor } from '../../lib/utils';
import styles from '../../styles/modules/pages/AnalyticsOverview.module.scss';

function formatTimestamp(value) {
    if (!value) return '—';
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

function getErrorVariant(rate) {
    if (rate >= 5) return 'destructive';
    if (rate > 0) return 'warning';
    return 'success';
}

function HealthBadge({ errorRate }) {
    if (errorRate >= 5) {
        return <Badge variant="destructive">Critical ({errorRate.toFixed(2)}% errors)</Badge>;
    }
    if (errorRate >= 1) {
        return <Badge variant="warning">Degraded ({errorRate.toFixed(2)}% errors)</Badge>;
    }
    return <Badge variant="success">Healthy ({(100 - errorRate).toFixed(2)}% success)</Badge>;
}

/**
 * Renders operational insights, service/method/endpoint breakdowns,
 * and recent time-bucket logs for the Analytics Overview page.
 */
export function AnalyticsDetailsSection({
    stats,
    topEndpoints = [],
    recentActivity = [],
    services = [],
    dateRange,
    isSuperAdmin = false,
}) {
    const [endpointQuery, setEndpointQuery] = useState('');
    const [serviceQuery, setServiceQuery] = useState('');

    const totalHits = stats?.totalHits ?? 0;
    const errorRate = stats?.errorRate ?? 0;

    // Aggregate per-service metrics from topEndpoints and include idle registered services
    const serviceRows = useMemo(() => {
        const map = new Map();

        for (const ep of topEndpoints) {
            const name = ep.serviceName || 'unknown';
            const existing = map.get(name) ?? {
                serviceName: name,
                endpointCount: 0,
                totalHits: 0,
                errorHits: 0,
                weightedLatencySum: 0,
            };
            const hits = Number(ep.totalHits) || 0;
            const errors = Number(ep.errorHits) || 0;
            const avgLat = parseFloat(ep.avgLatency) || 0;

            existing.endpointCount += 1;
            existing.totalHits += hits;
            existing.errorHits += errors;
            existing.weightedLatencySum += avgLat * hits;
            map.set(name, existing);
        }

        for (const svc of services) {
            if (svc && !map.has(svc)) {
                map.set(svc, {
                    serviceName: svc,
                    endpointCount: 0,
                    totalHits: 0,
                    errorHits: 0,
                    weightedLatencySum: 0,
                });
            }
        }

        const totalAcrossServices = Array.from(map.values()).reduce((sum, s) => sum + s.totalHits, 0) || totalHits || 1;

        return Array.from(map.values())
            .map((s) => {
                const successHits = Math.max(0, s.totalHits - s.errorHits);
                const errRate = s.totalHits > 0 ? (s.errorHits / s.totalHits) * 100 : 0;
                const avgLatency = s.totalHits > 0 ? s.weightedLatencySum / s.totalHits : 0;
                const trafficShare = s.totalHits > 0 ? (s.totalHits / totalAcrossServices) * 100 : 0;

                return {
                    ...s,
                    successHits,
                    errorRate: Number(errRate.toFixed(2)),
                    avgLatency: Number(avgLatency.toFixed(2)),
                    trafficShare: Number(trafficShare.toFixed(1)),
                };
            })
            .sort((a, b) => b.totalHits - a.totalHits);
    }, [topEndpoints, services, totalHits]);

    // Aggregate HTTP method distribution from topEndpoints
    const methodDistribution = useMemo(() => {
        const map = new Map();
        for (const ep of topEndpoints) {
            const method = (ep.method || 'OTHER').toUpperCase();
            const hits = Number(ep.totalHits) || 0;
            const errors = Number(ep.errorHits) || 0;
            const existing = map.get(method) ?? { method, totalHits: 0, errorHits: 0 };
            existing.totalHits += hits;
            existing.errorHits += errors;
            map.set(method, existing);
        }
        const sum = Array.from(map.values()).reduce((acc, m) => acc + m.totalHits, 0) || 1;
        return Array.from(map.values())
            .map((m) => ({
                ...m,
                share: Number(((m.totalHits / sum) * 100).toFixed(1)),
                errorRate: m.totalHits > 0 ? Number(((m.errorHits / m.totalHits) * 100).toFixed(2)) : 0,
            }))
            .sort((a, b) => b.totalHits - a.totalHits);
    }, [topEndpoints]);

    // Derive operational insights from real stats, topEndpoints, and recentActivity
    const insights = useMemo(() => {
        const busiest = topEndpoints[0] ?? null;

        const slowest = topEndpoints.reduce((best, ep) => {
            if (!best) return ep;
            return (parseFloat(ep.avgLatency) || 0) > (parseFloat(best.avgLatency) || 0) ? ep : best;
        }, null);

        const errorHotspot = topEndpoints
            .filter((ep) => (Number(ep.errorHits) || 0) > 0)
            .reduce((worst, ep) => {
                if (!worst) return ep;
                return (parseFloat(ep.errorRate) || 0) > (parseFloat(worst.errorRate) || 0) ? ep : worst;
            }, null);

        const peakBucket = recentActivity.reduce((peak, bucket) => {
            if (!peak) return bucket;
            return (parseFloat(bucket.maxLatency) || 0) > (parseFloat(peak.maxLatency) || 0) ? bucket : peak;
        }, null);

        const topService = serviceRows[0] ?? null;

        return { busiest, slowest, errorHotspot, peakBucket, topService };
    }, [topEndpoints, recentActivity, serviceRows]);

    const filteredServices = useMemo(() => {
        const q = serviceQuery.trim().toLowerCase();
        if (!q) return serviceRows;
        return serviceRows.filter((s) => s.serviceName.toLowerCase().includes(q));
    }, [serviceRows, serviceQuery]);

    const endpointRows = useMemo(() => {
        const q = endpointQuery.trim().toLowerCase();
        const filtered = !q
            ? topEndpoints
            : topEndpoints.filter(
                  (ep) =>
                      ep.endpoint?.toLowerCase().includes(q) ||
                      ep.serviceName?.toLowerCase().includes(q) ||
                      ep.method?.toLowerCase().includes(q) ||
                      ep.clientName?.toLowerCase().includes(q)
              );
        return filtered.map((ep, idx) => ({
            ...ep,
            _rowKey: `${ep.clientId ?? 'all'}-${ep.serviceName}-${ep.method}-${ep.endpoint}-${idx}`,
        }));
    }, [topEndpoints, endpointQuery]);

    const activityRows = useMemo(
        () =>
            recentActivity.map((bucket, idx) => ({
                ...bucket,
                _rowKey: `${bucket.timeBucket}-${bucket.serviceName}-${bucket.method}-${bucket.endpoint}-${idx}`,
            })),
        [recentActivity]
    );

    const serviceColumns = useMemo(
        () => [
            {
                key: 'serviceName',
                header: 'Service',
                render: (row) => (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem', fontWeight: 500 }}>
                        <Server size={14} style={{ opacity: 0.7 }} />
                        {row.serviceName}
                    </span>
                ),
            },
            {
                key: 'endpointCount',
                header: 'Endpoints',
                render: (row) => row.endpointCount.toLocaleString(),
            },
            {
                key: 'totalHits',
                header: 'Requests',
                render: (row) => row.totalHits.toLocaleString(),
            },
            {
                key: 'trafficShare',
                header: 'Traffic Share',
                render: (row) => (
                    <div className={styles.shareCell}>
                        <div className={styles.shareTrack}>
                            <div className={styles.shareFill} style={{ width: `${Math.min(100, row.trafficShare)}%` }} />
                        </div>
                        <span className={styles.sharePct}>{row.trafficShare}%</span>
                    </div>
                ),
            },
            {
                key: 'avgLatency',
                header: 'Avg Latency',
                render: (row) => <span className={styles.monoText}>{row.avgLatency} ms</span>,
            },
            {
                key: 'errorHits',
                header: 'Errors',
                render: (row) => row.errorHits.toLocaleString(),
            },
            {
                key: 'errorRate',
                header: 'Error Rate',
                render: (row) => <Badge variant={getErrorVariant(row.errorRate)}>{row.errorRate}%</Badge>,
            },
        ],
        []
    );

    const endpointColumns = useMemo(() => {
        const cols = [
            {
                key: 'method',
                header: 'Method',
                render: (row) => {
                    const palette = getMethodColor(row.method);
                    return (
                        <span className={styles.methodBadge} style={palette}>
                            {row.method}
                        </span>
                    );
                },
            },
            {
                key: 'endpoint',
                header: 'Endpoint',
                render: (row) => (
                    <div className={styles.endpointCell}>
                        <code className={styles.endpointCode} title={row.endpoint}>
                            {row.endpoint}
                        </code>
                        <CopyButton text={row.endpoint} />
                    </div>
                ),
            },
            {
                key: 'serviceName',
                header: 'Service',
                render: (row) => <Badge variant="outline">{row.serviceName || '—'}</Badge>,
            },
        ];

        if (isSuperAdmin) {
            cols.push({
                key: 'clientName',
                header: 'Client',
                render: (row) => row.clientName || '—',
            });
        }

        cols.push(
            {
                key: 'totalHits',
                header: 'Hits',
                render: (row) => Number(row.totalHits || 0).toLocaleString(),
            },
            {
                key: 'avgLatency',
                header: 'Avg Latency',
                render: (row) => <span className={styles.monoText}>{row.avgLatency} ms</span>,
            },
            {
                key: 'errorHits',
                header: 'Errors',
                render: (row) => Number(row.errorHits || 0).toLocaleString(),
            },
            {
                key: 'errorRate',
                header: 'Error Rate',
                sortValue: (row) => parseFloat(row.errorRate) || 0,
                render: (row) => {
                    const rate = parseFloat(row.errorRate) || 0;
                    return <Badge variant={getErrorVariant(rate)}>{rate}%</Badge>;
                },
            }
        );

        return cols;
    }, [isSuperAdmin]);

    const activityColumns = useMemo(
        () => [
            {
                key: 'timeBucket',
                header: 'Time Bucket',
                sortValue: (row) => new Date(row.timeBucket).getTime() || 0,
                render: (row) => <span className={styles.monoText}>{formatTimestamp(row.timeBucket)}</span>,
            },
            {
                key: 'serviceName',
                header: 'Service',
                render: (row) => <Badge variant="outline">{row.serviceName || '—'}</Badge>,
            },
            {
                key: 'endpoint',
                header: 'Endpoint',
                render: (row) => (
                    <div className={styles.endpointCell}>
                        <span className={styles.methodBadge} style={getMethodColor(row.method)}>
                            {row.method}
                        </span>
                        <code className={styles.endpointCode} title={row.endpoint}>
                            {row.endpoint}
                        </code>
                    </div>
                ),
            },
            {
                key: 'totalHits',
                header: 'Hits',
                render: (row) => Number(row.totalHits || 0).toLocaleString(),
            },
            {
                key: 'errorHits',
                header: 'Errors',
                render: (row) => {
                    const errs = Number(row.errorHits || 0);
                    return (
                        <Badge variant={errs > 0 ? 'destructive' : 'success'}>
                            {errs.toLocaleString()}
                        </Badge>
                    );
                },
            },
            {
                key: 'avgLatency',
                header: 'Avg / Min / Max',
                sortValue: (row) => parseFloat(row.avgLatency) || 0,
                render: (row) => (
                    <span className={styles.monoText}>
                        {row.avgLatency} / {row.minLatency} / {row.maxLatency} ms
                    </span>
                ),
            },
        ],
        []
    );

    const windowLabel =
        dateRange === 'all'
            ? 'All recorded history'
            : `${formatTimestamp(stats?.timeRange?.start)} — ${formatTimestamp(stats?.timeRange?.end)}`;

    const tabs = [
        {
            id: 'services',
            label: `Services (${serviceRows.length})`,
            content: (
                <div>
                    <div className={styles.tabToolbar}>
                        <div className={styles.searchWrap}>
                            <SearchInput
                                value={serviceQuery}
                                onChange={setServiceQuery}
                                placeholder="Filter services..."
                            />
                        </div>
                        <span className={styles.toolbarSummary}>
                            Showing {filteredServices.length} of {serviceRows.length} services
                        </span>
                    </div>
                    <DataTable
                        columns={serviceColumns}
                        data={filteredServices}
                        getRowId={(row) => row.serviceName}
                        pageSize={8}
                        emptyTitle="No service metrics found"
                        emptyDescription="Adjust the date range or service filter to inspect traffic per service."
                    />
                </div>
            ),
        },
        {
            id: 'endpoints',
            label: `Endpoints & Methods (${topEndpoints.length})`,
            content: (
                <div>
                    {methodDistribution.length > 0 && (
                        <div className={styles.methodStrip}>
                            {methodDistribution.map((m) => (
                                <div key={m.method} className={styles.methodItem}>
                                    <span className={styles.methodBadge} style={getMethodColor(m.method)}>
                                        {m.method}
                                    </span>
                                    <span className={styles.methodStats}>
                                        <strong>{m.totalHits.toLocaleString()}</strong> ({m.share}%)
                                        {m.errorHits > 0 ? ` · ${m.errorRate}% err` : ''}
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                    <div className={styles.tabToolbar}>
                        <div className={styles.searchWrap}>
                            <SearchInput
                                value={endpointQuery}
                                onChange={setEndpointQuery}
                                placeholder="Search path, method, service..."
                            />
                        </div>
                        <span className={styles.toolbarSummary}>
                            Showing {endpointRows.length} of {topEndpoints.length} endpoints
                        </span>
                    </div>
                    <DataTable
                        columns={endpointColumns}
                        data={endpointRows}
                        getRowId={(row) => row._rowKey}
                        pageSize={10}
                        emptyTitle="No endpoint metrics found"
                        emptyDescription="No endpoints matched your current filter."
                    />
                </div>
            ),
        },
        {
            id: 'buckets',
            label: `Time-Bucket Log (${recentActivity.length})`,
            content: (
                <div>
                    <div className={styles.tabToolbar}>
                        <span className={styles.toolbarSummary}>
                            Latest {recentActivity.length} aggregated time buckets with min/avg/max latency
                        </span>
                    </div>
                    <DataTable
                        columns={activityColumns}
                        data={activityRows}
                        getRowId={(row) => row._rowKey}
                        pageSize={10}
                        emptyTitle="No recent time-bucket activity"
                        emptyDescription="Time-series buckets will appear here as API traffic is ingested."
                    />
                </div>
            ),
        },
    ];

    return (
        <div className={styles.detailsRoot}>
            {/* Automated Operational Insights */}
            <section className={styles.insightsPanel} aria-label="Operational Summary">
                <div className={styles.insightsHeader}>
                    <div className={styles.insightsTitleGroup}>
                        <span className={styles.insightsIcon}>
                            <ShieldCheck size={17} />
                        </span>
                        <div>
                            <h3>Operational Summary &amp; Hotspots</h3>
                            <p>Key reliability, latency, and traffic takeaways for the selected window</p>
                        </div>
                    </div>
                    <div className={styles.headerMeta}>
                        <span className={styles.windowTag}>
                            <Clock size={13} />
                            {windowLabel}
                        </span>
                        <HealthBadge errorRate={errorRate} />
                    </div>
                </div>

                <div className={styles.insightsList}>
                    <div className={styles.insightRow}>
                        <div className={styles.insightTop}>
                            <span className={styles.insightLabelGroup}>
                                <CheckCircle2 size={15} className={styles.insightRowIcon} />
                                <span className={styles.insightLabel}>Reliability</span>
                            </span>
                            <span className={styles.insightValue}>{(100 - errorRate).toFixed(2)}%</span>
                        </div>
                        <div className={styles.insightDetail}>
                            {(stats?.successHits ?? 0).toLocaleString()} succeeded · {(stats?.errorHits ?? 0).toLocaleString()} failed
                        </div>
                        <div className={styles.insightSubtle}>
                            {stats?.uniqueServices ?? 0} services · {stats?.uniqueEndpoints ?? 0} endpoints
                        </div>
                    </div>

                    <div className={styles.insightRow}>
                        <div className={styles.insightTop}>
                            <span className={styles.insightLabelGroup}>
                                <Zap size={15} className={styles.insightRowIcon} />
                                <span className={styles.insightLabel}>Busiest Endpoint</span>
                            </span>
                            <span className={styles.insightValue}>
                                {insights.busiest ? `${insights.busiest.totalHits.toLocaleString()} hits` : '—'}
                            </span>
                        </div>
                        <div className={styles.insightDetail}>
                            {insights.busiest ? (
                                <>
                                    <span className={styles.methodBadge} style={getMethodColor(insights.busiest.method)}>
                                        {insights.busiest.method}
                                    </span>
                                    <code className={styles.monoText}>{insights.busiest.endpoint}</code>
                                </>
                            ) : (
                                'No endpoint traffic recorded'
                            )}
                        </div>
                        <div className={styles.insightSubtle}>
                            {insights.busiest
                                ? `${insights.busiest.serviceName} · ${totalHits > 0 ? ((insights.busiest.totalHits / totalHits) * 100).toFixed(1) : 0}% of traffic`
                                : 'Waiting for incoming requests'}
                        </div>
                    </div>

                    <div className={styles.insightRow}>
                        <div className={styles.insightTop}>
                            <span className={styles.insightLabelGroup}>
                                <Gauge size={15} className={styles.insightRowIcon} />
                                <span className={styles.insightLabel}>Slowest Endpoint</span>
                            </span>
                            <span className={styles.insightValue}>
                                {insights.slowest ? `${Number(insights.slowest.avgLatency).toFixed(1)} ms` : '—'}
                            </span>
                        </div>
                        <div className={styles.insightDetail}>
                            {insights.slowest ? (
                                <>
                                    <span className={styles.methodBadge} style={getMethodColor(insights.slowest.method)}>
                                        {insights.slowest.method}
                                    </span>
                                    <code className={styles.monoText}>{insights.slowest.endpoint}</code>
                                </>
                            ) : (
                                'No latency data available'
                            )}
                        </div>
                        <div className={styles.insightSubtle}>
                            {insights.slowest
                                ? `Overall avg ${(stats?.avgLatency ?? 0).toFixed(1)} ms${insights.peakBucket ? ` · Peak ${Number(insights.peakBucket.maxLatency).toFixed(1)} ms` : ''}`
                                : 'Latency metrics appear after requests arrive'}
                        </div>
                    </div>

                    <div className={styles.insightRow}>
                        <div className={styles.insightTop}>
                            <span className={styles.insightLabelGroup}>
                                <AlertTriangle size={15} className={styles.insightRowIcon} />
                                <span className={styles.insightLabel}>Error Hotspot</span>
                            </span>
                            <span className={styles.insightValue}>
                                {insights.errorHotspot ? `${insights.errorHotspot.errorRate}%` : '0%'}
                            </span>
                        </div>
                        <div className={styles.insightDetail}>
                            {insights.errorHotspot ? (
                                <>
                                    <span className={styles.methodBadge} style={getMethodColor(insights.errorHotspot.method)}>
                                        {insights.errorHotspot.method}
                                    </span>
                                    <code className={styles.monoText}>{insights.errorHotspot.endpoint}</code>
                                </>
                            ) : (
                                'Zero endpoint errors in this window'
                            )}
                        </div>
                        <div className={styles.insightSubtle}>
                            {insights.errorHotspot
                                ? `${insights.errorHotspot.errorHits.toLocaleString()} failed on ${insights.errorHotspot.serviceName}`
                                : insights.topService
                                    ? `Top service: ${insights.topService.serviceName} (${insights.topService.totalHits.toLocaleString()} hits)`
                                    : 'All monitored endpoints returning 2xx/3xx'}
                        </div>
                    </div>
                </div>
            </section>

            {/* Detailed Tabbed Tables */}
            <section className={styles.breakdownPanel} aria-label="Detailed Traffic Breakdown">
                <div className={styles.breakdownHeader}>
                    <div className={styles.breakdownTitle}>
                        <h3>Detailed Breakdown</h3>
                        <p>Per-service health, HTTP methods, endpoints, and time buckets</p>
                    </div>
                    <div className={styles.quickLinks}>
                        <Link to="/analytics/endpoints" className={styles.quickLink}>
                            <Layers size={14} />
                            Endpoint Explorer
                            <ArrowUpRight size={13} />
                        </Link>
                        <Link to="/activity" className={styles.quickLink}>
                            <Activity size={14} />
                            Activity Logs
                            <ArrowUpRight size={13} />
                        </Link>
                    </div>
                </div>

                <Tabs tabs={tabs} defaultTab="services" />
            </section>
        </div>
    );
}
