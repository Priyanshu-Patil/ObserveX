import { useMemo } from 'react';
import { useDashboardQuery } from '../hooks/useDashboardQuery';
import StatsGrid from '../components/StatsGrid';
import TopEndpoints from '../components/TopEndpoints';
import { ApiHitsChart, StatusDistributionChart } from '../components/charts';
import { PageStatus } from '../components/ui/PageStatus';
import styles from '../styles/modules/pages/PageComponents.module.scss';
import MetaTags from '../components/MetaTags';

export function OverviewPage() {
    const { data, isPending, error, refetch } = useDashboardQuery();

    const stats = data?.data?.stats ?? null;
    const topEndpoints = data?.data?.topEndpoints ?? [];

    const statusData = useMemo(() => {
        if (!stats) return null;
        return {
            labels: ['Success (2xx)', 'Errors (4xx/5xx)'],
            values: [stats.successHits, stats.errorHits],
        };
    }, [stats]);

    if (isPending || error || !data) {
        return (
            <PageStatus
                isLoading={isPending || !data}
                error={error}
                onRetry={refetch}
                loadingText="Loading dashboard..."
                errorText="Failed to load dashboard data"
            />
        );
    }

    return (
        <div className={styles.pageContainer}>
            <MetaTags
                title="Overview - ObserveX"
                description="Overview of API metrics, hits, status distribution, and top monitored endpoints in real time."
                canonical="/client/dashboard"
                robots="noindex, nofollow"
            />
            <div className={styles.pageHeader}>
                <h2>Overview</h2>
                <p>Welcome to your ObserveX dashboard</p>
            </div>

            <StatsGrid stats={stats} recentActivity={data?.data?.recentActivity ?? []} />

            <div className={styles.gridTwoCols}>
                <ApiHitsChart stats={stats} />
                <StatusDistributionChart data={statusData} />
            </div>

            <TopEndpoints endpoints={topEndpoints} limit={7} />
        </div>
    );
}
