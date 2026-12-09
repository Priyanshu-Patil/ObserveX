import { useMemo, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
    Activity,
    ArrowUpRight,
    BarChart3,
    Building2,
    Calendar,
    Check,
    CheckCircle2,
    Copy,
    ExternalLink,
    Eye,
    FileText,
    Gauge,
    Globe,
    Hash,
    Key,
    KeyRound,
    Mail,
    Plus,
    Shield,
    ShieldCheck,
    Trash2,
    Users,
} from 'lucide-react';

import { clientApi } from '../api/api';
import { useAuth } from '../contexts/AuthContext';
import { QUERY_KEYS } from '../constants';

import { PageHeader } from '../components/ui/PageHeader';
import { Tabs } from '../components/ui/Tabs';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SearchInput } from '../components/ui/SearchInput';
import { useToast } from '../contexts/ToastContext';
import { ApiKeyCard } from '../components/ui/ApiKeyCard';
import { EmptyState } from '../components/ui/EmptyState';
import { CardGridSkeleton } from '../components/ui/LoadingSkeleton';
import { DeleteClientModal } from '../components/ui/DeleteClientModal';
import { ResetUserPasswordModal } from '../components/ui/ResetUserPasswordModal';

import { useDashboardQuery } from '../hooks/useDashboardQuery';
import { getMethodColor } from '../lib/utils';

import {
    ApiHitsChart,
    StatusDistributionChart,
} from '../components/charts';

import pageStyles from '../styles/modules/pages/PageComponents.module.scss';
import styles from '../styles/modules/pages/ClientDetails.module.scss';
import MetaTags from '../components/MetaTags';

function InlineCopyButton({ text, label = 'Copy' }) {
    const [copied, setCopied] = useState(false);
    const toast = useToast();

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            toast('Copied to clipboard', 'success');
            setTimeout(() => setCopied(false), 1800);
        } catch {
            toast('Failed to copy', 'error');
        }
    };

    return (
        <button
            type="button"
            className={styles.iconCopyBtn}
            onClick={handleCopy}
            title={copied ? 'Copied' : label}
            aria-label={label}
        >
            {copied ? <Check size={13} /> : <Copy size={13} />}
        </button>
    );
}

function formatRoleLabel(role) {
    if (!role) return 'Member';
    return String(role)
        .split('_')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
}

function getInitials(name) {
    if (!name) return '?';
    const parts = String(name).trim().split(/[\s_-]+/).filter(Boolean);
    if (parts.length >= 2) {
        return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    }
    return String(name).slice(0, 2).toUpperCase();
}

export function ClientDetailsPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { isSuperAdmin, isClientAdmin, user: currentUser } = useAuth();
    const canManageUsers = isSuperAdmin || isClientAdmin || Boolean(currentUser?.permissions?.canManageUsers);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [resetTargetUser, setResetTargetUser] = useState(null);
    const [userSearch, setUserSearch] = useState('');

    const {
        data: usersData,
        isLoading: usersLoading,
    } = useQuery({
        queryKey: ['client-users', id],
        queryFn: () => clientApi.getClientUsers(id),
        enabled: !!id,
    });

    const users = usersData?.data ?? [];

    const {
        data: clientResponse,
        isLoading: clientLoading,
        error: clientError,
    } = useQuery({
        queryKey: ['client', id],
        queryFn: () => clientApi.getClient(id),
        enabled: !!id,
    });

    const client = clientResponse?.data;

    const {
        data: keysData,
        isLoading: keysLoading,
    } = useQuery({
        queryKey: QUERY_KEYS.API_KEYS(id),
        queryFn: () => clientApi.getClientApiKeys(id),
        enabled: !!id,
    });

    const { data: dashData } = useDashboardQuery({
        clientId: id,
        allTime: 'true',
    });

    const stats = dashData?.data?.stats;
    const topEndpoints = dashData?.data?.topEndpoints ?? [];
    const services = dashData?.data?.services ?? [];
    const apiKeys = keysData?.data ?? [];

    const activeKeysCount = useMemo(
        () => apiKeys.filter((k) => !k.isRevoked && k.status !== 'revoked' && k.isActive !== false).length,
        [apiKeys]
    );

    const filteredUsers = useMemo(() => {
        const q = userSearch.trim().toLowerCase();
        if (!q) return users;
        return users.filter(
            (u) =>
                u.username?.toLowerCase().includes(q) ||
                u.email?.toLowerCase().includes(q) ||
                u.role?.toLowerCase().includes(q)
        );
    }, [users, userSearch]);

    if (clientLoading) {
        return (
            <div className={pageStyles.pageContainer}>
                <CardGridSkeleton count={4} />
            </div>
        );
    }

    if (clientError) {
        return (
            <div className={pageStyles.pageContainer}>
                <EmptyState
                    title="Failed to load client"
                    description="Unable to fetch client information."
                />
            </div>
        );
    }

    const totalHits = stats?.totalHits ?? 0;
    const successRate = (100 - (stats?.errorRate ?? 0)).toFixed(1);
    const avgLatency = Number(stats?.avgLatency ?? 0);
    const formattedLatency = avgLatency > 0 ? avgLatency.toFixed(1) : '0';

    const overviewTab = (
        <div className={styles.page}>
            {/* Top KPI Strip */}
            <div className={styles.kpiGrid}>
                <div className={styles.kpiCard}>
                    <div className={styles.kpiHeader}>
                        <span className={styles.kpiLabel}>Total Requests</span>
                        <span className={styles.kpiIcon}><BarChart3 size={16} /></span>
                    </div>
                    <div className={styles.kpiValue}>{totalHits.toLocaleString()}</div>
                    <div className={styles.kpiSub}>
                        Across {stats?.uniqueEndpoints ?? topEndpoints.length} monitored endpoints
                    </div>
                </div>

                <div className={styles.kpiCard}>
                    <div className={styles.kpiHeader}>
                        <span className={styles.kpiLabel}>Success Rate</span>
                        <span className={styles.kpiIcon}><CheckCircle2 size={16} /></span>
                    </div>
                    <div className={styles.kpiValue}>{successRate}%</div>
                    <div className={styles.kpiSub}>
                        {(stats?.errorHits ?? 0).toLocaleString()} failed requests
                    </div>
                </div>

                <div className={styles.kpiCard}>
                    <div className={styles.kpiHeader}>
                        <span className={styles.kpiLabel}>Avg Latency</span>
                        <span className={styles.kpiIcon}><Gauge size={15} /></span>
                    </div>
                    <div className={styles.kpiValue}>
                        <span>{formattedLatency}</span>
                        <span className={styles.kpiUnit}>ms</span>
                    </div>
                    <div className={styles.kpiSub}>Mean response time</div>
                </div>

                <div className={styles.kpiCard}>
                    <div className={styles.kpiHeader}>
                        <span className={styles.kpiLabel}>API Keys</span>
                        <span className={styles.kpiIcon}><Key size={16} /></span>
                    </div>
                    <div className={styles.kpiValue}>{apiKeys.length}</div>
                    <div className={styles.kpiSub}>
                        {activeKeysCount} active · {apiKeys.length - activeKeysCount} inactive
                    </div>
                </div>
            </div>

            {/* Bento Grid: Organization Profile + Workspace Snapshot */}
            <div className={styles.bentoGrid}>
                <section className={styles.panel}>
                    <div className={styles.panelHeader}>
                        <div className={styles.panelTitleGroup}>
                            <div className={styles.clientAvatar} aria-hidden="true">
                                {getInitials(client?.name)}
                            </div>
                            <div>
                                <h3>Organization Profile</h3>
                                <p>Primary metadata and contact details</p>
                            </div>
                        </div>
                        <StatusBadge status={client?.isActive ? 'active' : 'disabled'} />
                    </div>

                    <div className={styles.metaList}>
                        <div className={styles.metaItem}>
                            <span className={styles.metaLabel}><Building2 size={12} /> Company</span>
                            <span className={styles.metaValue}>{client?.name || '—'}</span>
                        </div>

                        <div className={styles.metaItem}>
                            <span className={styles.metaLabel}><Mail size={12} /> Contact Email</span>
                            <span className={styles.metaValue}>
                                <span>{client?.email || '—'}</span>
                                {client?.email && <InlineCopyButton text={client.email} label="Copy email" />}
                            </span>
                        </div>

                        <div className={styles.metaItem}>
                            <span className={styles.metaLabel}><Hash size={12} /> Slug</span>
                            <span className={styles.metaValue}>
                                <code className={styles.monoCode}>{client?.slug || '—'}</code>
                                {client?.slug && <InlineCopyButton text={client.slug} label="Copy slug" />}
                            </span>
                        </div>

                        <div className={styles.metaItem}>
                            <span className={styles.metaLabel}><Calendar size={12} /> Onboarded</span>
                            <span className={styles.metaValue}>
                                {client?.createdAt
                                    ? new Date(client.createdAt).toLocaleDateString(undefined, {
                                          year: 'numeric',
                                          month: 'short',
                                          day: 'numeric',
                                      })
                                    : '—'}
                            </span>
                        </div>

                        <div className={`${styles.metaItem} ${styles.metaFull}`}>
                            <span className={styles.metaLabel}><Globe size={12} /> Website</span>
                            <span className={styles.metaValue}>
                                {client?.website && /^https?:\/\//i.test(client.website) ? (
                                    <a
                                        href={client.website}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={styles.externalLink}
                                    >
                                        {client.website}
                                        <ExternalLink size={13} />
                                    </a>
                                ) : (
                                    client?.website || '—'
                                )}
                            </span>
                        </div>

                        <div className={`${styles.metaItem} ${styles.metaFull}`}>
                            <span className={styles.metaLabel}><FileText size={12} /> Description</span>
                            <span className={styles.metaValue}>
                                {client?.description || 'No description provided for this client.'}
                            </span>
                        </div>
                    </div>
                </section>

                <section className={styles.panel}>
                    <div className={styles.panelHeader}>
                        <div className={styles.panelTitleGroup}>
                            <div>
                                <h3>Workspace Snapshot</h3>
                                <p>Access, credentials, and monitored services</p>
                            </div>
                        </div>
                    </div>

                    <div className={styles.snapshotBody}>
                        <div className={styles.snapshotRow}>
                            <div className={styles.snapshotInfo}>
                                <strong>Team Members</strong>
                                <span>{users.length} {users.length === 1 ? 'user' : 'users'} with dashboard access</span>
                            </div>
                            <div className={styles.avatarStack}>
                                {users.slice(0, 4).map((u) => (
                                    <span key={u._id} className={styles.miniAvatar} title={u.username}>
                                        {getInitials(u.username)}
                                    </span>
                                ))}
                            </div>
                        </div>

                        <div className={styles.snapshotRow}>
                            <div className={styles.snapshotInfo}>
                                <strong>API Credentials</strong>
                                <span>{activeKeysCount} active {activeKeysCount === 1 ? 'key' : 'keys'} configured</span>
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => navigate(`/admin/clients/${id}/api-keys`)}
                            >
                                Manage
                            </Button>
                        </div>

                        <div className={styles.snapshotRow} style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
                            <div className={styles.snapshotInfo}>
                                <strong>Monitored Services ({services.length})</strong>
                                <span>Services reporting telemetry under this client</span>
                            </div>
                            {services.length > 0 ? (
                                <div className={styles.servicesWrap}>
                                    {services.map((svc) => (
                                        <Badge key={svc} variant="outline">{svc}</Badge>
                                    ))}
                                </div>
                            ) : (
                                <span style={{ fontSize: '0.78rem', color: 'hsl(var(--muted-foreground))' }}>
                                    No services detected yet
                                </span>
                            )}
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );

    const usersTab = usersLoading ? (
        <CardGridSkeleton count={2} />
    ) : users.length === 0 ? (
        <EmptyState
            title="No users found"
            description={canManageUsers ? "Invite users to access this client." : "No team members have been added to this client yet."}
            actionLabel={canManageUsers ? "Invite User" : undefined}
            onAction={canManageUsers ? () => navigate(`/admin/clients/${id}/users/create`) : undefined}
        />
    ) : (
        <section className={styles.panel}>
            <div className={styles.panelHeader}>
                <div className={styles.panelTitleGroup}>
                    <div>
                        <h3>Team Members ({users.length})</h3>
                        <p>Users with access to {client?.name || 'this client'}</p>
                    </div>
                </div>
                <div className={styles.panelActions}>
                    <div className={styles.searchWrap}>
                        <SearchInput
                            value={userSearch}
                            onChange={setUserSearch}
                            placeholder="Search members..."
                        />
                    </div>
                    {canManageUsers && (
                        <Button
                            size="sm"
                            onClick={() => navigate(`/admin/clients/${id}/users/create`)}
                            style={{ gap: '0.35rem', whiteSpace: 'nowrap', flexShrink: 0 }}
                        >
                            <Plus size={15} />
                            Invite User
                        </Button>
                    )}
                </div>
            </div>

            <div className={styles.panelBody}>
                {filteredUsers.length === 0 ? (
                    <EmptyState
                        title="No matching users"
                        description="Try a different username, email, or role."
                    />
                ) : (
                    <div className={styles.userList}>
                        {filteredUsers.map((user) => {
                            const isAdminRole = String(user.role || '').toLowerCase().includes('admin');
                            return (
                                <div key={user._id} className={styles.userRow}>
                                    <div className={styles.userIdentity}>
                                        <div className={styles.userAvatar} aria-hidden="true">
                                            {getInitials(user.username)}
                                        </div>
                                        <div>
                                            <h4 className={styles.userName}>{user.username}</h4>
                                            <p className={styles.userEmail}>{user.email}</p>
                                        </div>
                                    </div>

                                    <div className={styles.userMeta}>
                                        <span className={`${styles.roleBadge} ${isAdminRole ? styles.roleAdmin : ''}`}>
                                            {isAdminRole ? <ShieldCheck size={13} /> : <Eye size={13} />}
                                            {formatRoleLabel(user.role)}
                                        </span>
                                        {canManageUsers && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => setResetTargetUser(user)}
                                                style={{ gap: '0.35rem', whiteSpace: 'nowrap' }}
                                                title={`Reset password for ${user.username}`}
                                            >
                                                <KeyRound size={13} />
                                                Reset Password
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </section>
    );

    const apiKeysTab = keysLoading ? (
        <CardGridSkeleton count={2} />
    ) : apiKeys.length === 0 ? (
        <EmptyState
            title="No API keys"
            description="Create an API key for this client to start monitoring."
            actionLabel="Create Key"
            onAction={() => navigate(`/admin/clients/${id}/api-keys`)}
        />
    ) : (
        <section className={styles.panel}>
            <div className={styles.panelHeader}>
                <div className={styles.panelTitleGroup}>
                    <div>
                        <h3>API Credentials ({apiKeys.length})</h3>
                        <p>{activeKeysCount} active · {apiKeys.length - activeKeysCount} revoked or inactive</p>
                    </div>
                </div>
                <div className={styles.panelActions}>
                    <Button
                        size="sm"
                        onClick={() => navigate(`/admin/clients/${id}/api-keys`)}
                        style={{ gap: '0.35rem' }}
                    >
                        <Key size={14} />
                        Manage API Keys
                    </Button>
                </div>
            </div>

            <div className={styles.panelBody}>
                <div className={styles.keysGrid}>
                    {apiKeys.map((key) => (
                        <ApiKeyCard
                            key={key._id ?? key.keyId}
                            apiKey={key}
                        />
                    ))}
                </div>
                <div className={styles.securityNote}>
                    <Shield size={14} />
                    <span>
                        Secret values are hashed at rest. Open <strong>Manage API Keys</strong> to create, regenerate, or revoke keys.
                    </span>
                </div>
            </div>
        </section>
    );

    const activityTab = (
        <section className={styles.panel}>
            <div className={styles.panelHeader}>
                <div className={styles.panelTitleGroup}>
                    <div>
                        <h3>Recent Activity &amp; Top Traffic</h3>
                        <p>Onboarding milestone and highest-volume endpoints</p>
                    </div>
                </div>
                <div className={styles.panelActions}>
                    <Button variant="outline" size="sm" onClick={() => navigate('/activity')} style={{ gap: '0.35rem' }}>
                        View Activity Logs
                        <ArrowUpRight size={14} />
                    </Button>
                </div>
            </div>

            <div className={styles.activityList}>
                <div className={styles.activityRow}>
                    <div className={styles.activityLeft}>
                        <span className={styles.activityDot} aria-hidden="true" />
                        <div>
                            <div className={styles.activityTitleRow}>
                                <strong style={{ fontSize: '0.86rem' }}>Client onboarded</strong>
                                <Badge variant="secondary">System</Badge>
                            </div>
                            <div className={styles.activitySub}>
                                {client?.createdAt ? new Date(client.createdAt).toLocaleString() : '—'}
                            </div>
                        </div>
                    </div>
                    <div className={styles.activityRight}>
                        <StatusBadge status={client?.isActive ? 'active' : 'disabled'} />
                    </div>
                </div>

                {topEndpoints.slice(0, 8).map((ep, idx) => {
                    const hits = Number(ep.totalHits || 0);
                    const errRate = parseFloat(ep.errorRate || 0);
                    return (
                        <div key={`${ep.serviceName}-${ep.method}-${ep.endpoint}-${idx}`} className={styles.activityRow}>
                            <div className={styles.activityLeft}>
                                <span className={styles.activityDot} aria-hidden="true" />
                                <div>
                                    <div className={styles.activityTitleRow}>
                                        <span className={styles.methodBadge} style={getMethodColor(ep.method)}>
                                            {ep.method}
                                        </span>
                                        <code className={styles.activityEndpoint}>{ep.endpoint}</code>
                                        <InlineCopyButton text={ep.endpoint} label="Copy endpoint" />
                                    </div>
                                    <div className={styles.activitySub}>
                                        Service: {ep.serviceName || '—'} · Avg latency: {ep.avgLatency} ms
                                    </div>
                                </div>
                            </div>
                            <div className={styles.activityRight}>
                                <Badge variant="outline">
                                    {hits.toLocaleString()} {hits === 1 ? 'hit' : 'hits'}
                                </Badge>
                                <Badge variant={errRate >= 5 ? 'destructive' : errRate > 0 ? 'warning' : 'success'}>
                                    {errRate}% err
                                </Badge>
                            </div>
                        </div>
                    );
                })}
            </div>
        </section>
    );

    const analyticsTab = stats ? (
        <div className={styles.analyticsWrap}>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate('/analytics')}
                    style={{ gap: '0.35rem' }}
                >
                    <BarChart3 size={14} />
                    Open Full Analytics
                    <ArrowUpRight size={14} />
                </Button>
            </div>
            <div className={styles.chartsGrid}>
                <ApiHitsChart stats={stats} />
                <StatusDistributionChart
                    data={{
                        labels: ['Success', 'Errors'],
                        values: [stats.successHits, stats.errorHits],
                    }}
                />
            </div>
        </div>
    ) : (
        <EmptyState
            title="No analytics data"
            description="Analytics will appear once API traffic is recorded."
        />
    );

    return (
        <div className={pageStyles.pageContainer}>
            <MetaTags
                title={`${client?.name ? `${client.name} - ` : ''}Client Details - ObserveX`}
                description={`View organization details, API keys, active client users, performance analytics, and audit logs for ${client?.name || 'this client'}.`}
                canonical={`/admin/clients/${id}`}
                robots="noindex, nofollow"
            />
            <PageHeader
                title={client?.name ?? 'Client Details'}
                description={client?.email ?? `Client ID: ${id}`}
                breadcrumbs={[
                    { label: 'Home', href: '/client/dashboard' },
                    ...(isSuperAdmin ? [{ label: 'Clients', href: '/admin/clients' }] : []),
                    { label: client?.name ?? 'Details' },
                ]}
                actions={
                    <>
                        {canManageUsers && (
                            <Button
                                variant="outline"
                                onClick={() => navigate(`/admin/clients/${id}/users/create`)}
                            >
                                <Users size={16} />
                                Invite User
                            </Button>
                        )}

                        <Button
                            onClick={() => navigate(`/admin/clients/${id}/api-keys`)}
                        >
                            <Key size={16} />
                            API Keys
                        </Button>

                        {isSuperAdmin && (
                            <Button
                                variant="destructive"
                                onClick={() => setShowDeleteModal(true)}
                                title="Delete Client Permanently"
                                aria-label="Delete Client Permanently"
                                style={{ gap: '0.45rem' }}
                            >
                                <Trash2 size={16} />
                                Delete Client
                            </Button>
                        )}
                    </>
                }
            />

            <Tabs
                tabs={[
                    { id: 'overview', label: 'Overview', content: overviewTab },
                    {
                        id: 'users',
                        label: (
                            <span className={styles.tabLabelWithCount}>
                                Users
                                <span className={styles.tabCount}>{users.length}</span>
                            </span>
                        ),
                        content: usersTab,
                    },
                    {
                        id: 'api-keys',
                        label: (
                            <span className={styles.tabLabelWithCount}>
                                API Keys
                                <span className={styles.tabCount}>{apiKeys.length}</span>
                            </span>
                        ),
                        content: apiKeysTab,
                    },
                    {
                        id: 'activity',
                        label: (
                            <span className={styles.tabLabelWithCount}>
                                Activity
                                <span className={styles.tabCount}>{topEndpoints.slice(0, 8).length + 1}</span>
                            </span>
                        ),
                        content: activityTab,
                    },
                    { id: 'analytics', label: 'Analytics', content: analyticsTab },
                ]}
            />

            <DeleteClientModal
                open={showDeleteModal}
                onClose={() => setShowDeleteModal(false)}
                client={client}
                onDeleted={() => navigate('/admin/clients')}
            />

            <ResetUserPasswordModal
                open={!!resetTargetUser}
                onClose={() => setResetTargetUser(null)}
                clientId={id}
                user={resetTargetUser}
            />
        </div>
    );
}
