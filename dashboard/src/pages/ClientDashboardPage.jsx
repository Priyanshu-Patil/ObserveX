import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Key, BarChart3, UserPlus, ChevronRight } from 'lucide-react';
import { useDashboardQuery } from '../hooks/useDashboardQuery';
import { useAuth } from '../contexts/AuthContext';
import { PageHeader } from '../components/ui/PageHeader';
import StatsGrid from '../components/StatsGrid';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card';
import { PageStatus } from '../components/ui/PageStatus';
import { ActivityTimeline } from '../components/ui/ActivityTimeline';
import TopEndpoints from '../components/TopEndpoints';
import { ApiHitsChart } from '../components/charts';
import styles from '../styles/modules/pages/PageComponents.module.scss';
import dashStyles from '../styles/modules/pages/ClientDashboard.module.scss';
import MetaTags from '../components/MetaTags';
import { SuperAdminOnboardingChecklist } from '../components/onboarding/SuperAdminOnboardingChecklist';


export function ClientDashboardPage() {
    const navigate = useNavigate();
    const { user, clientId, isSuperAdmin } = useAuth();
    const params = isSuperAdmin ? {} : { clientId };
    const { data, isPending, error, refetch } = useDashboardQuery(params);

    const stats = data?.data?.stats;
    const topEndpoints = data?.data?.topEndpoints ?? [];
    const recentActivity = data?.data?.recentActivity ?? [];

    const timelineEvents = useMemo(() =>
        recentActivity.slice(0, 8).map((item, i) => ({
            id: i,
            title: `${item.method} ${item.endpoint}`,
            timestamp: item.timeBucket,
            detail: `${item.totalHits} hits · ${item.avgLatency}ms avg`,
        })),
    [recentActivity]);

    if (isPending || error) {
        return <PageStatus isLoading={isPending} error={error} onRetry={refetch} loadingText="Loading dashboard..." errorText="Failed to load dashboard" />;
    }

    const apiKeysPath = clientId ? `/admin/clients/${clientId}/api-keys` : '/admin/clients';

    return (
        <div className={styles.pageContainer}>
            <MetaTags
                title="Dashboard - ObserveX"
                description="ObserveX real-time API monitoring dashboard. Track latency, status codes, request volumes, and system performance in real time."
                canonical="/client/dashboard"
                robots="noindex, nofollow"
            />
            <PageHeader
                title={`Welcome back${user?.username ? `, ${user.username}` : ''}`}
                description="Monitor your API traffic, performance, and health in real time"
            />
            {isSuperAdmin && <SuperAdminOnboardingChecklist stats={stats} />}
            <StatsGrid stats={stats} recentActivity={recentActivity} />

            <div className={styles.gridTwoCols}>
                <ApiHitsChart stats={stats} />
                <Card className={styles.sectionCard}>
                    <CardHeader>
                        <CardTitle>Quick Actions</CardTitle>
                        <CardDescription>Jump directly to common workflows</CardDescription>
                    </CardHeader>
                    <CardContent className={dashStyles.quickActionsList}>
                        <button
                            type="button"
                            className={dashStyles.actionTile}
                            onClick={() => navigate(apiKeysPath)}
                        >
                            <div className={dashStyles.actionLeft}>
                                <span className={`${dashStyles.actionOrb} ${dashStyles.orbBlue}`} aria-hidden="true">
                                    <Key size={17} />
                                </span>
                                <div className={dashStyles.actionText}>
                                    <strong>Generate API Key</strong>
                                    <span>Create or rotate SDK ingestion credentials</span>
                                </div>
                            </div>
                            <ChevronRight size={17} className={dashStyles.actionArrow} aria-hidden="true" />
                        </button>

                        <button
                            type="button"
                            className={dashStyles.actionTile}
                            onClick={() => navigate('/analytics')}
                        >
                            <div className={dashStyles.actionLeft}>
                                <span className={`${dashStyles.actionOrb} ${dashStyles.orbEmerald}`} aria-hidden="true">
                                    <BarChart3 size={17} />
                                </span>
                                <div className={dashStyles.actionText}>
                                    <strong>View Analytics</strong>
                                    <span>Inspect traffic, latency, and error trends</span>
                                </div>
                            </div>
                            <ChevronRight size={17} className={dashStyles.actionArrow} aria-hidden="true" />
                        </button>

                        {isSuperAdmin && (
                            <button
                                type="button"
                                className={dashStyles.actionTile}
                                onClick={() => navigate('/admin/clients')}
                            >
                                <div className={dashStyles.actionLeft}>
                                    <span className={`${dashStyles.actionOrb} ${dashStyles.orbIndigo}`} aria-hidden="true">
                                        <UserPlus size={17} />
                                    </span>
                                    <div className={dashStyles.actionText}>
                                        <strong>Manage Clients</strong>
                                        <span>Onboard organizations and configure access</span>
                                    </div>
                                </div>
                                <ChevronRight size={17} className={dashStyles.actionArrow} aria-hidden="true" />
                            </button>
                        )}
                    </CardContent>
                </Card>
            </div>

            <TopEndpoints endpoints={topEndpoints} limit={7} />

            {timelineEvents.length > 0 && (
                <Card className={styles.sectionCard}>
                    <CardHeader><CardTitle>Recent Activity</CardTitle></CardHeader>
                    <CardContent><ActivityTimeline events={timelineEvents} /></CardContent>
                </Card>
            )}
        </div>
    );
}
