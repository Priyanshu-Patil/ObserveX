import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Key,
    Trash2,
    CheckCircle2,
    Zap,
    ChevronDown,
    RefreshCw,
    Play,
    Copy,
    Check,
} from 'lucide-react';
import { mcpApi } from '../../api/api';
import { useAuth } from '../../contexts/AuthContext';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import { Button } from '../ui/Button';
import { StatusBadge } from '../ui/StatusBadge';
import { CopyButton } from '../ui/CopyButton';
import { CodeBlock } from '../ui/CodeBlock';
import { ConfirmationModal } from '../ui/ConfirmationModal';
import styles from '../../styles/modules/pages/SettingsPage.module.scss';

const DEFAULT_SCOPES = [
    'mcp:read',
    'mcp:analytics:read',
    'mcp:services:read',
    'mcp:failures:read',
];

const SAMPLE_QUESTIONS = [
    { label: 'Slowest endpoints', prompt: 'Which endpoints have the highest latency over the last 24 hours?' },
    { label: 'Error spikes', prompt: 'Show me the error breakdown and recent failures for my workspace.' },
    { label: 'Traffic overview', prompt: 'Give me an overview of my API traffic, error rate, and active services.' },
];

const getClientLogo = (id, isDark) => {
    const logoMap = {
        antigravity: { src: '/icons/ai/antigravity.svg', alt: 'Antigravity' },
        cursor: { src: '/icons/ai/cursor.svg', alt: 'Cursor', invertOnLight: true },
        claude: { src: '/icons/ai/claude.svg', alt: 'Claude' },
        chatgpt: { src: '/icons/ai/chatgpt.svg', alt: 'ChatGPT' },
        windsurf: { src: '/icons/ai/windsurf.svg', alt: 'Windsurf' },
        vscode: { src: '/icons/ai/vscode.svg', alt: 'VS Code' },
        zed: { src: '/icons/ai/zed.svg', alt: 'Zed' },
        cline: { src: '/icons/ai/cline.svg', alt: 'Cline', invertOnLight: true },
        inspector: { src: '/icons/ai/mcp.svg', alt: 'Inspector' },
    };
    const item = logoMap[id];
    if (!item) return null;
    return (
        <img
            src={item.src}
            alt={`${item.alt} logo`}
            width={18}
            height={18}
            style={{
                width: 18,
                height: 18,
                objectFit: 'contain',
                flexShrink: 0,
                filter: item.invertOnLight && !isDark ? 'invert(1)' : 'none',
            }}
        />
    );
};

const CLIENT_GUIDES = [
    { id: 'antigravity', label: 'Antigravity', target: 'mcp_config.json' },
    { id: 'cursor', label: 'Cursor', target: '.cursor/mcp.json' },
    { id: 'claude', label: 'Claude', target: 'Claude Connectors' },
    { id: 'chatgpt', label: 'ChatGPT', target: 'ChatGPT Connectors' },
    { id: 'windsurf', label: 'Windsurf', target: '~/.codeium/windsurf/mcp_config.json' },
    { id: 'vscode', label: 'VS Code', target: '.vscode/mcp.json' },
    { id: 'zed', label: 'Zed', target: 'settings.json' },
    { id: 'cline', label: 'Cline', target: 'cline_mcp_settings.json' },
    { id: 'inspector', label: 'Inspector', target: 'MCP Inspector' },
];

export function McpIntegrationSettings() {
    const { user } = useAuth();
    const { currentTheme } = useTheme();
    const isDark = currentTheme === 'dark';
    const toast = useToast();
    const queryClient = useQueryClient();

    const isAdmin = user?.role === 'super_admin' || user?.role === 'client_admin';

    const [selectedClient, setSelectedClient] = useState('antigravity');
    const [setupMode, setSetupMode] = useState('prompt');
    const [customToken, setCustomToken] = useState('');
    const [newlyCreatedSecret, setNewlyCreatedSecret] = useState(null);
    const [revokeTarget, setRevokeTarget] = useState(null);
    const [showTools, setShowTools] = useState(false);
    const [copiedSample, setCopiedSample] = useState(null);

    const statusQuery = useQuery({
        queryKey: ['mcp', 'status'],
        queryFn: mcpApi.getStatus,
    });

    const toolsQuery = useQuery({
        queryKey: ['mcp', 'tools'],
        queryFn: mcpApi.getTools,
        enabled: showTools,
    });

    const usageQuery = useQuery({
        queryKey: ['mcp', 'usage'],
        queryFn: () => mcpApi.getUsage(7),
    });

    const tokensQuery = useQuery({
        queryKey: ['mcp', 'tokens'],
        queryFn: mcpApi.getTokens,
        enabled: isAdmin,
    });

    const createTokenMutation = useMutation({
        mutationFn: mcpApi.createToken,
        onSuccess: (res) => {
            const secret = res?.data?.token || null;
            setNewlyCreatedSecret(secret);
            if (secret) setCustomToken(secret);
            queryClient.invalidateQueries({ queryKey: ['mcp', 'tokens'] });
            toast('Token generated and added to your setup.', 'success');
        },
        onError: (err) => {
            toast(err.response?.data?.message || err.message || 'Failed to create token', 'error');
        },
    });

    const revokeTokenMutation = useMutation({
        mutationFn: mcpApi.revokeToken,
        onSuccess: () => {
            setRevokeTarget(null);
            queryClient.invalidateQueries({ queryKey: ['mcp', 'tokens'] });
            toast('Token revoked', 'success');
        },
        onError: (err) => {
            toast(err.response?.data?.message || err.message || 'Failed to revoke token', 'error');
        },
    });

    const status = statusQuery.data?.data || {};
    const catalog = toolsQuery.data?.data || { tools: [] };
    const usage = usageQuery.data?.data || {};
    const tokens = tokensQuery.data?.data || [];

    const fallbackUrl =
        window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
            ? 'http://localhost:5000/mcp'
            : `${window.location.origin}/mcp`;

    const mcpEndpointUrl = status.endpointUrl || fallbackUrl;
    const tokenValue = customToken.trim() || newlyCreatedSecret || '<YOUR_MCP_TOKEN>';
    const activeGuide = CLIENT_GUIDES.find((g) => g.id === selectedClient) || CLIENT_GUIDES[0];

    const handleGenerateToken = () => {
        createTokenMutation.mutate({
            name: `${activeGuide.label} Token`,
            tokenType: status.isProduction ? 'service' : 'dev',
            expiresInDays: 30,
            scopes: DEFAULT_SCOPES,
        });
    };

    const handleCopySample = async (item) => {
        try {
            await navigator.clipboard.writeText(item.prompt);
            setCopiedSample(item.label);
            setTimeout(() => setCopiedSample(null), 1500);
        } catch {
            toast('Unable to copy prompt', 'error');
        }
    };

    const getSnippet = () => {
        if (setupMode === 'prompt') {
            return {
                language: 'text',
                code: [
                    `Add ObserveX MCP to ${activeGuide.label} (${activeGuide.target}):`,
                    `URL: ${mcpEndpointUrl}`,
                    `Header: Authorization: Bearer ${tokenValue}`,
                    `Verify by calling list_services.`,
                ].join('\n'),
            };
        }
        if (selectedClient === 'antigravity') {
            return {
                language: 'json',
                code: JSON.stringify(
                    {
                        mcpServers: {
                            observex: {
                                serverUrl: mcpEndpointUrl,
                                headers: { Authorization: `Bearer ${tokenValue}` },
                            },
                        },
                    },
                    null,
                    2
                ),
            };
        }
        if (selectedClient === 'vscode') {
            return {
                language: 'json',
                code: JSON.stringify(
                    {
                        servers: {
                            observex: {
                                type: 'http',
                                url: mcpEndpointUrl,
                                headers: { Authorization: `Bearer ${tokenValue}` },
                            },
                        },
                    },
                    null,
                    2
                ),
            };
        }
        if (selectedClient === 'cursor' || selectedClient === 'windsurf' || selectedClient === 'cline' || selectedClient === 'zed') {
            return {
                language: 'json',
                code: JSON.stringify(
                    {
                        mcpServers: {
                            observex: {
                                url: mcpEndpointUrl,
                                headers: { Authorization: `Bearer ${tokenValue}` },
                            },
                        },
                    },
                    null,
                    2
                ),
            };
        }
        if (selectedClient === 'inspector') {
            return {
                language: 'bash',
                code: `npx @modelcontextprotocol/inspector\n# URL: ${mcpEndpointUrl}\n# Header: Authorization: Bearer ${tokenValue}`,
            };
        }
        return {
            language: 'text',
            code: mcpEndpointUrl,
        };
    };

    const snippet = getSnippet();
    const activeTokens = tokens.filter((t) => t.status === 'active');

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {/* Main Interactive Setup Card */}
            <div className={styles.sectionCard}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <h3 className={styles.cardTitle}>Connect Client</h3>
                        <StatusBadge status={status.enabled ? 'active' : 'inactive'}>
                            {status.enabled ? 'Ready' : 'Disabled'}
                        </StatusBadge>
                    </div>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                            statusQuery.refetch();
                            usageQuery.refetch();
                            if (isAdmin) tokensQuery.refetch();
                        }}
                    >
                        <RefreshCw size={14} className={statusQuery.isFetching ? 'animate-spin' : ''} />
                        Check Status
                    </Button>
                </div>

                {/* Animated Client Selector */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {CLIENT_GUIDES.map((client) => {
                        const active = selectedClient === client.id;
                        return (
                            <motion.button
                                key={client.id}
                                type="button"
                                whileTap={{ scale: 0.97 }}
                                onClick={() => setSelectedClient(client.id)}
                                style={{
                                    position: 'relative',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    padding: '0.55rem 0.9rem',
                                    borderRadius: '0.6rem',
                                    border: active ? '1px solid rgba(59, 130, 246, 0.7)' : '1px solid hsl(var(--border) / 0.5)',
                                    background: active ? 'rgba(59, 130, 246, 0.14)' : 'hsl(var(--background) / 0.4)',
                                    color: 'hsl(var(--foreground))',
                                    fontSize: '0.85rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                }}
                            >
                                {getClientLogo(client.id, isDark)}
                                {client.label}
                            </motion.button>
                        );
                    })}
                </div>

                {/* Endpoint + Interactive Token Input + Generate */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '0.65rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0, padding: '0.55rem 0.8rem', borderRadius: '0.6rem', border: '1px solid hsl(var(--border) / 0.5)', background: 'hsl(var(--background) / 0.4)' }}>
                        <code style={{ fontSize: '0.82rem', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {mcpEndpointUrl}
                        </code>
                        <CopyButton text={mcpEndpointUrl} />
                    </div>

                    {isAdmin && selectedClient !== 'chatgpt' && selectedClient !== 'claude' && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.35rem 0.4rem 0.35rem 0.8rem', borderRadius: '0.6rem', border: '1px solid hsl(var(--border) / 0.5)', background: 'hsl(var(--background) / 0.4)' }}>
                            <input
                                type="password"
                                placeholder="Paste token or generate →"
                                value={customToken}
                                onChange={(e) => setCustomToken(e.target.value)}
                                style={{
                                    flex: 1,
                                    minWidth: 0,
                                    background: 'transparent',
                                    border: 'none',
                                    outline: 'none',
                                    color: 'hsl(var(--foreground))',
                                    fontSize: '0.82rem',
                                }}
                            />
                            <Button
                                type="button"
                                size="sm"
                                onClick={handleGenerateToken}
                                disabled={createTokenMutation.isPending}
                            >
                                <Zap size={14} />
                                {createTokenMutation.isPending ? 'Creating...' : 'Generate Token'}
                            </Button>
                        </div>
                    )}
                </div>

                <AnimatePresence>
                    {newlyCreatedSecret && (
                        <motion.div
                            initial={{ opacity: 0, y: -6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.75rem',
                                flexWrap: 'wrap',
                                padding: '0.7rem 0.9rem',
                                borderRadius: '0.6rem',
                                background: 'rgba(16, 185, 129, 0.08)',
                                border: '1px solid rgba(16, 185, 129, 0.25)',
                                fontSize: '0.82rem',
                            }}
                        >
                            <CheckCircle2 size={16} style={{ color: '#34d399', flexShrink: 0 }} />
                            <span style={{ color: '#34d399', fontWeight: 600 }}>Save token (shown once):</span>
                            <code style={{ flex: 1, wordBreak: 'break-all' }}>{newlyCreatedSecret}</code>
                            <CopyButton text={newlyCreatedSecret} />
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Single Prompt / JSON Config Switcher */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.2rem', borderRadius: '0.5rem', border: '1px solid hsl(var(--border) / 0.5)', background: 'hsl(var(--background) / 0.4)' }}>
                            <button
                                type="button"
                                onClick={() => setSetupMode('prompt')}
                                style={{
                                    padding: '0.3rem 0.7rem',
                                    borderRadius: '0.38rem',
                                    border: 'none',
                                    background: setupMode === 'prompt' ? '#2563eb' : 'transparent',
                                    color: setupMode === 'prompt' ? '#ffffff' : 'hsl(var(--muted-foreground))',
                                    fontSize: '0.78rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                }}
                            >
                                Single Prompt
                            </button>
                            <button
                                type="button"
                                onClick={() => setSetupMode('config')}
                                style={{
                                    padding: '0.3rem 0.7rem',
                                    borderRadius: '0.38rem',
                                    border: 'none',
                                    background: setupMode === 'config' ? '#2563eb' : 'transparent',
                                    color: setupMode === 'config' ? '#ffffff' : 'hsl(var(--muted-foreground))',
                                    fontSize: '0.78rem',
                                    fontWeight: 600,
                                    cursor: 'pointer',
                                }}
                            >
                                JSON / Config
                            </button>
                        </div>
                        <span style={{ fontSize: '0.8rem', color: 'hsl(var(--muted-foreground))' }}>
                            {activeGuide.target}
                        </span>
                    </div>

                    <motion.div
                        key={`${selectedClient}-${setupMode}`}
                        initial={{ opacity: 0.6, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.15 }}
                    >
                        <CodeBlock code={snippet.code} language={snippet.language} />
                    </motion.div>
                </div>

                {/* Click-to-Copy Sample Prompts */}
                <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', paddingTop: '0.25rem' }}>
                    <span style={{ fontSize: '0.78rem', color: 'hsl(var(--muted-foreground))', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                        <Play size={12} /> Try asking:
                    </span>
                    {SAMPLE_QUESTIONS.map((item) => {
                        const copied = copiedSample === item.label;
                        return (
                            <button
                                key={item.label}
                                type="button"
                                onClick={() => handleCopySample(item)}
                                title={item.prompt}
                                style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.35rem',
                                    padding: '0.3rem 0.65rem',
                                    borderRadius: '999px',
                                    border: '1px solid hsl(var(--border) / 0.5)',
                                    background: 'hsl(var(--background) / 0.35)',
                                    color: 'hsl(var(--foreground))',
                                    fontSize: '0.76rem',
                                    cursor: 'pointer',
                                }}
                            >
                                {copied ? <Check size={12} style={{ color: '#34d399' }} /> : <Copy size={11} style={{ opacity: 0.7 }} />}
                                {item.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Active Tokens (only shown when tokens exist) */}
            {isAdmin && tokens.length > 0 && (
                <div className={styles.sectionCard}>
                    <h3 className={styles.cardTitle}>
                        <Key size={18} /> Tokens ({activeTokens.length} active)
                    </h3>
                    <div style={{ overflowX: 'auto' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem' }}>
                            <thead>
                                <tr style={{ textAlign: 'left', borderBottom: '1px solid hsl(var(--border) / 0.6)' }}>
                                    <th style={{ padding: '0.5rem' }}>Name</th>
                                    <th style={{ padding: '0.5rem' }}>Prefix</th>
                                    <th style={{ padding: '0.5rem' }}>Status</th>
                                    <th style={{ padding: '0.5rem' }}>Last Used</th>
                                    <th style={{ padding: '0.5rem', textAlign: 'right' }}>Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {tokens.map((t) => (
                                    <tr key={t.tokenId} style={{ borderBottom: '1px solid hsl(var(--border) / 0.35)' }}>
                                        <td style={{ padding: '0.55rem 0.5rem', fontWeight: 500 }}>{t.name}</td>
                                        <td style={{ padding: '0.55rem 0.5rem' }}><code>{t.tokenPrefix}...</code></td>
                                        <td style={{ padding: '0.55rem 0.5rem' }}>
                                            <StatusBadge status={t.status === 'active' ? 'active' : 'inactive'}>
                                                {t.status}
                                            </StatusBadge>
                                        </td>
                                        <td style={{ padding: '0.55rem 0.5rem', color: 'hsl(var(--muted-foreground))' }}>
                                            {t.lastUsedAt ? new Date(t.lastUsedAt).toLocaleDateString() : 'Never'}
                                        </td>
                                        <td style={{ padding: '0.55rem 0.5rem', textAlign: 'right' }}>
                                            {t.status === 'active' && (
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => setRevokeTarget(t)}
                                                >
                                                    <Trash2 size={14} /> Revoke
                                                </Button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Telemetry & Collapsible Tools */}
            <div className={styles.sectionCard}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', fontSize: '0.84rem' }}>
                        <span><strong>{usage.totalCalls ?? 0}</strong> calls (7d)</span>
                        <span><strong>{usage.avgDurationMs ?? 0} ms</strong> avg</span>
                        <span><strong>{usage.failedCalls ?? 0}</strong> errors</span>
                        <span style={{ color: 'hsl(var(--muted-foreground))' }}>Read-only · {status.rateLimitPerMinute ?? 60} req/min</span>
                    </div>
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowTools((prev) => !prev)}
                    >
                        <motion.span
                            animate={{ rotate: showTools ? 180 : 0 }}
                            transition={{ duration: 0.2 }}
                            style={{ display: 'inline-flex' }}
                        >
                            <ChevronDown size={15} />
                        </motion.span>
                        Tools (10)
                    </Button>
                </div>

                <AnimatePresence>
                    {showTools && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            style={{ overflow: 'hidden' }}
                        >
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: '0.6rem', paddingTop: '0.65rem', borderTop: '1px solid hsl(var(--border) / 0.35)' }}>
                                {(catalog.tools || []).map((tool) => (
                                    <div key={tool.name} style={{ padding: '0.6rem 0.75rem', borderRadius: '0.55rem', border: '1px solid hsl(var(--border) / 0.4)' }}>
                                        <div style={{ fontWeight: 600, fontSize: '0.83rem' }}><code>{tool.name}</code></div>
                                        <div style={{ fontSize: '0.78rem', color: 'hsl(var(--muted-foreground))', marginTop: '0.2rem' }}>{tool.description}</div>
                                    </div>
                                ))}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            <ConfirmationModal
                isOpen={Boolean(revokeTarget)}
                onClose={() => setRevokeTarget(null)}
                onConfirm={() => revokeTarget && revokeTokenMutation.mutate(revokeTarget.tokenId)}
                title="Revoke MCP Token"
                message={`Revoke "${revokeTarget?.name}"? Any client using this token will lose access immediately.`}
                confirmText={revokeTokenMutation.isPending ? 'Revoking...' : 'Revoke'}
                variant="danger"
            />
        </div>
    );
}
