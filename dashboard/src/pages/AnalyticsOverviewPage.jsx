import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { RefreshCw } from 'lucide-react';
import { useDashboardQuery } from '../hooks/useDashboardQuery';
import { clientApi } from '../api/api';
import { useAuth } from '../contexts/AuthContext';
import { PageHeader } from '../components/ui/PageHeader';
import { FilterPanel } from '../components/ui/FilterPanel';
import { Button } from '../components/ui/Button';
import { ExportMenu } from '../components/ui/ExportMenu';
import { PageStatus } from '../components/ui/PageStatus';
import StatsGrid from '../components/StatsGrid';
import {
    ApiHitsChart,
    EndpointPerformanceChart,
    LatencyChart,
    ServiceTrafficChart,
    StatusDistributionChart,
    TrafficTrendChart,
} from '../components/charts';
import { AnalyticsDetailsSection } from '../components/analytics/AnalyticsDetailsSection';
import { buildAnalyticsMarkdown, downloadFile } from '../lib/exportReport';
import { useToast } from '../contexts/ToastContext';
import styles from '../styles/modules/pages/PageComponents.module.scss';
import MetaTags from '../components/MetaTags';


export function AnalyticsOverviewPage() {
    const toast = useToast();
    const { isSuperAdmin, clientId } = useAuth();
    const [dateRange, setDateRange] = useState('24h');
    const [selectedClient, setSelectedClient] = useState('all');
    const [service, setService] = useState('all');

    const { data: clientsResponse } = useQuery({
        queryKey: ['clients'],
        queryFn: clientApi.getClients,
        enabled: isSuperAdmin,
    });

    const clientOptions = useMemo(() => {
        const clients = clientsResponse?.data ?? [];
        return [
            { value: 'all', label: 'All Clients' },
            ...clients.map((c) => ({ value: c._id, label: c.name })),
        ];
    }, [clientsResponse?.data]);

    const handleClientChange = (newClient) => {
        setSelectedClient(newClient);
        setService('all');
    };

    const params = useMemo(() => {
        const p = isSuperAdmin
            ? (selectedClient && selectedClient !== 'all' ? { clientId: selectedClient } : {})
            : { clientId };
        if (dateRange === 'all') {
            p.allTime = 'true';
        } else if (dateRange !== '24h') {
            // Bucket to the current minute so navigating back hits React Query's cache
            const bucketMs = Math.floor(Date.now() / 60000) * 60000;
            const now = new Date(bucketMs);
            const start = new Date(bucketMs);
            if (dateRange === '7d') start.setDate(start.getDate() - 7);
            else if (dateRange === '30d') start.setDate(start.getDate() - 30);
            p.startTime = start.toISOString();
            p.endTime = now.toISOString();
        }
        if (service && service !== 'all') {
            p.service = service;
        }
        return p;
    }, [dateRange, service, selectedClient, isSuperAdmin, clientId]);

    const { data, isPending, error, refetch, isFetching } = useDashboardQuery(params);
    const stats = data?.data?.stats;
    const recentActivity = data?.data?.recentActivity ?? [];
    const topEndpoints = data?.data?.topEndpoints ?? [];
    const services = data?.data?.services ?? [];

    const serviceOptions = useMemo(() => {
        const rawServices = data?.data?.services;
        const fallback = (data?.data?.topEndpoints ?? []).map((e) => e.serviceName);
        const list = Array.isArray(rawServices) && rawServices.length > 0
            ? rawServices
            : [...new Set(fallback)];

        return [
            { value: 'all', label: 'All Services' },
            ...list.filter(Boolean).map((s) => ({ value: s, label: s })),
        ];
    }, [data?.data?.services, data?.data?.topEndpoints]);

    const latencyData = useMemo(() => ({
        categories: recentActivity.map((_, i) => `T${i + 1}`),
        avgLatency: recentActivity.map((a) => parseFloat(a.avgLatency) || 0),
        p95Latency: recentActivity.map((a) => parseFloat(a.maxLatency) || (parseFloat(a.avgLatency) || 0) * 1.5),
    }), [recentActivity]);

    const endpointVolumeData = useMemo(() => {
        const top = topEndpoints.slice(0, 8);
        return {
            endpoints: top.map((e) => `${e.method} ${e.endpoint}`),
            hits: top.map((e) => Number(e.totalHits) || 0),
        };
    }, [topEndpoints]);

    const handleExportJson = () => {
        if (!stats) return;
        downloadFile(
            JSON.stringify({
                stats,
                services,
                topEndpoints,
                recentActivity,
                exportedAt: new Date().toISOString(),
            }, null, 2),
            `analytics-${Date.now()}.json`,
            'application/json'
        );
        toast('Analytics exported as JSON', 'success');
    };

    const handleExportMarkdown = () => {
        if (!stats) return;
        const md = buildAnalyticsMarkdown({
            stats,
            services,
            topEndpoints,
            recentActivity,
            dateRange,
            service,
        });
        downloadFile(md, `analytics-report-${Date.now()}.md`, 'text/markdown;charset=utf-8');
        toast('Analytics exported as Markdown', 'success');
    };

    if (isPending || error) {
        return <PageStatus isLoading={isPending} error={error} onRetry={refetch} />;
    }

    return (
        <div className={styles.pageContainer}>
            <MetaTags
                title="Analytics Overview - ObserveX"
                description="View and analyze detailed API performance analytics, success rates, latency percentiles, and error distributions."
                canonical="/analytics"
                robots="noindex, nofollow"
            />
            <PageHeader
                title="Analytics Overview"
                description="Explore API performance insights"
                breadcrumbs={[{ label: 'Home', href: '/client/dashboard' }, { label: 'Analytics' }]}
                actions={
                    <>
                        <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
                            <RefreshCw size={16} className={isFetching ? styles.iconSm : ''} style={isFetching ? { animation: 'spin 1s linear infinite' } : undefined} /> Refresh
                        </Button>
                        <ExportMenu
                            disabled={!stats}
                            onExportJson={handleExportJson}
                            onExportMarkdown={handleExportMarkdown}
                        />
                    </>
                }
            />
            <FilterPanel filters={[
                { id: 'range', label: 'Date Range', type: 'select', value: dateRange, onChange: setDateRange, options: [
                    { value: '24h', label: 'Last 24 Hours' },
                    { value: '7d', label: 'Last 7 Days' },
                    { value: '30d', label: 'Last 30 Days' },
                    { value: 'all', label: 'All Time' },
                ]},
                ...(isSuperAdmin
                    ? [{ id: 'client', label: 'Client', type: 'select', value: selectedClient, onChange: handleClientChange, options: clientOptions }]
                    : []),
                { id: 'service', label: 'Service', type: 'select', value: service, onChange: setService, options: serviceOptions },
            ]} />
            <StatsGrid stats={stats} recentActivity={recentActivity} showPercentiles />
            <div className={styles.gridTwoCols}>
                <ApiHitsChart stats={stats} />
                <StatusDistributionChart data={{ labels: ['Success (2xx)', 'Errors (4xx/5xx)'], values: [stats?.successHits ?? 0, stats?.errorHits ?? 0] }} />
            </div>
            {(recentActivity.length > 0 || latencyData.avgLatency.length > 0) && (
                <div className={styles.gridTwoCols}>
                    {recentActivity.length > 0 && <TrafficTrendChart recentActivity={recentActivity} />}
                    {latencyData.avgLatency.length > 0 && <LatencyChart data={latencyData} />}
                </div>
            )}
            {topEndpoints.length > 0 && (
                <div className={styles.gridTwoCols}>
                    <ServiceTrafficChart topEndpoints={topEndpoints} />
                    <EndpointPerformanceChart data={endpointVolumeData} />
                </div>
            )}
            <AnalyticsDetailsSection
                stats={stats}
                topEndpoints={topEndpoints}
                recentActivity={recentActivity}
                services={services}
                dateRange={dateRange}
                isSuperAdmin={isSuperAdmin}
            />
        </div>
    );
}
