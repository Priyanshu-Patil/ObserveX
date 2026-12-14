import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { OnboardingChecklist } from '../arc/onboarding-checklist/onboarding-checklist';
import { clientApi, mcpApi } from '../../api/api';
import { useAuth } from '../../contexts/AuthContext';
import styles from './SuperAdminOnboardingChecklist.module.scss';

const STORAGE_PREFIX = 'observex_superadmin_onboarding_v1:';
const REQUIRED_STEP_IDS = [
    'create-client',
    'generate-api-key',
    'send-first-hit',
    'explore-analytics',
];

function readStoredState(storageKey) {
    try {
        const raw = localStorage.getItem(storageKey);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return {
            completed: Array.isArray(parsed?.completed) ? parsed.completed : [],
            hidden: Boolean(parsed?.hidden),
            dismissed: Boolean(parsed?.dismissed),
        };
    } catch {
        return null;
    }
}

function writeStoredState(storageKey, nextState) {
    try {
        localStorage.setItem(storageKey, JSON.stringify(nextState));
    } catch {
        // ignore storage errors
    }
}

/**
 * Smart onboarding checklist for new Super Admins on the dashboard homepage.
 * Auto-detects live workspace progress (clients, API traffic, MCP tokens) and
 * persists manual checkoffs, collapse state, and dismissal per admin user.
 */
export function SuperAdminOnboardingChecklist({ stats }) {
    const navigate = useNavigate();
    const { user, isSuperAdmin } = useAuth();

    const userScope = user?.id || user?._id || user?.email || 'default';
    const storageKey = `${STORAGE_PREFIX}${userScope}`;

    const [stored, setStored] = useState(() => readStoredState(storageKey));
    const justCompletedRef = useRef(false);

    const clientsQuery = useQuery({
        queryKey: ['clients'],
        queryFn: clientApi.getClients,
        enabled: isSuperAdmin && !stored?.dismissed,
        staleTime: 30_000,
    });

    const clients = clientsQuery.data?.data ?? [];
    const hasClients = clients.length > 0;

    const mcpTokensQuery = useQuery({
        queryKey: ['mcp', 'tokens'],
        queryFn: mcpApi.getTokens,
        enabled: isSuperAdmin && !stored?.dismissed && clientsQuery.isSuccess && !hasClients,
        staleTime: 60_000,
        retry: false,
    });

    const firstClient = clients[0] ?? null;
    const mcpTokens = mcpTokensQuery.data?.data ?? [];
    const totalHits = stats?.totalHits ?? 0;

    const autoCompleted = useMemo(() => {
        const ids = [];
        if (clients.length > 0) {
            ids.push('create-client');
        }
        const hasClientApiKey = clients.some(
            (client) => (client.apiKeysCount ?? client.apiKeyCount ?? client.apiKeys?.length ?? 0) > 0
        );
        if (totalHits > 0 || hasClientApiKey) {
            ids.push('generate-api-key');
        }
        if (totalHits > 0) {
            ids.push('send-first-hit');
        }
        if (Array.isArray(mcpTokens) && mcpTokens.length > 0) {
            ids.push('connect-mcp');
        }
        return ids;
    }, [clients, totalHits, mcpTokens]);

    const mergedCompleted = useMemo(() => {
        const manual = stored?.completed ?? [];
        return Array.from(new Set([...manual, ...autoCompleted]));
    }, [stored?.completed, autoCompleted]);

    const persist = useCallback((patch) => {
        setStored((prev) => {
            const base = prev ?? { completed: [], hidden: false, dismissed: false };
            const next = { ...base, ...patch };
            writeStoredState(storageKey, next);
            return next;
        });
    }, [storageKey]);

    const markStepAndNavigate = useCallback((stepId, path) => {
        persist({
            completed: Array.from(new Set([...(stored?.completed ?? []), stepId])),
        });
        navigate(path);
    }, [navigate, persist, stored?.completed]);

    const steps = useMemo(() => [
        {
            id: 'create-client',
            title: 'Onboard your first client',
            description: 'Create an organization workspace to isolate API keys, services, and traffic metrics.',
            actionLabel: 'Create Client',
            onAction: () => {
                navigate('/admin/clients/create');
            },
        },
        {
            id: 'generate-api-key',
            title: 'Generate an ingestion API key',
            description: 'Issue a scoped API key so your backend or gateway can authenticate telemetry events.',
            actionLabel: firstClient ? 'Open API Keys' : 'Manage Clients',
            onAction: () => {
                navigate(firstClient ? `/admin/clients/${firstClient._id}/api-keys` : '/admin/clients');
            },
        },
        {
            id: 'send-first-hit',
            title: 'Install SDK & send your first API hit',
            description: 'Follow the quickstart guide to wire up your server and verify live telemetry ingestion.',
            actionLabel: 'View SDK Docs',
            onAction: () => {
                navigate('/docs');
            },
        },
        {
            id: 'explore-analytics',
            title: 'Inspect live traffic & endpoint health',
            description: 'Review latency percentiles, status code distributions, and slowest endpoints.',
            actionLabel: 'Open Analytics',
            onAction: () => {
                markStepAndNavigate('explore-analytics', '/analytics');
            },
        },
        {
            id: 'connect-mcp',
            title: 'Connect AI assistants via MCP (Optional)',
            description: 'Create an MCP token to query ObserveX metrics and recent failures directly from your IDE.',
            actionLabel: 'Configure MCP',
            onAction: () => {
                navigate('/integrations/mcp');
            },
        },
    ], [firstClient, markStepAndNavigate, navigate]);

    const allDone = REQUIRED_STEP_IDS.every((id) => mergedCompleted.includes(id));

    // Auto-hide the checklist once all steps are completed (after letting the completion animation play).
    useEffect(() => {
        if (clientsQuery.isLoading || !allDone || stored?.dismissed) {
            return undefined;
        }
        const delay = justCompletedRef.current ? 1400 : 0;
        const timer = setTimeout(() => {
            persist({ dismissed: true });
        }, delay);
        return () => clearTimeout(timer);
    }, [allDone, clientsQuery.isLoading, persist, stored?.dismissed]);

    if (!isSuperAdmin || stored?.dismissed) {
        return null;
    }

    // Wait for initial clients check so we don't flash an un-synced checklist,
    // and only show onboarding for super admins who don't have any clients yet.
    if (clientsQuery.isLoading || clientsQuery.isError || hasClients) {
        return null;
    }

    if (allDone && !justCompletedRef.current) {
        return null;
    }

    const defaultHidden = Boolean(stored?.hidden);
    const autoSyncKey = autoCompleted.join(',');

    return (
        <div className={styles.onboardingWrapper}>
            <div className={styles.onboardingScope}>
                <OnboardingChecklist
                    key={autoSyncKey}
                    title="Get started with ObserveX"
                    doneTitle="Workspace ready — you’re all set"
                    steps={steps}
                    defaultCompleted={mergedCompleted}
                    onCompletedChange={(completed) => {
                        if (REQUIRED_STEP_IDS.every((id) => completed.includes(id))) {
                            justCompletedRef.current = true;
                        }
                        persist({ completed });
                    }}
                    defaultHidden={defaultHidden}
                    onHiddenChange={(hidden) => persist({ hidden })}
                    className={styles.checklistCard}
                />
            </div>

            {!defaultHidden && !allDone && (
                <div className={styles.footerActions}>
                    <button
                        type="button"
                        className={styles.dismissButton}
                        onClick={() => persist({ dismissed: true })}
                    >
                        <X size={13} aria-hidden="true" />
                        <span>Skip setup guide</span>
                    </button>
                </div>
            )}
        </div>
    );
}

export default SuperAdminOnboardingChecklist;
