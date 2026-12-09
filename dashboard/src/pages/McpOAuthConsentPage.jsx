import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { ShieldCheck, Check, X } from 'lucide-react';
import { mcpApi } from '../api/api';
import { useAuth } from '../contexts/AuthContext';
import { Button } from '../components/ui/Button';
import { StatusBadge } from '../components/ui/StatusBadge';
import MetaTags from '../components/MetaTags';

export function McpOAuthConsentPage() {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { user, isAuthenticated } = useAuth();
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    const clientId = searchParams.get('client_id') || 'MCP Client';
    const redirectUri = searchParams.get('redirect_uri') || '';
    const codeChallenge = searchParams.get('code_challenge') || '';
    const codeChallengeMethod = searchParams.get('code_challenge_method') || 'S256';
    const state = searchParams.get('state') || '';
    const scope = searchParams.get('scope') || 'mcp:read mcp:analytics:read mcp:services:read';
    const scopes = scope.split(/\s+/).filter(Boolean);

    const handleApprove = async () => {
        setError('');
        setSubmitting(true);
        try {
            const res = await mcpApi.authorizeOAuth({
                client_id: clientId,
                redirect_uri: redirectUri,
                code_challenge: codeChallenge,
                code_challenge_method: codeChallengeMethod,
                state,
                scope,
            });
            if (res?.redirectTo) {
                const approvedUrl = new URL(res.redirectTo, window.location.origin);
                if (approvedUrl.protocol === 'https:' || approvedUrl.protocol === 'http:') {
                    window.location.href = approvedUrl.toString();
                    return;
                }
                setError('Invalid redirect URL returned by authorization server');
                setSubmitting(false);
            }
        } catch (err) {
            setError(err.response?.data?.error_description || err.response?.data?.message || 'Authorization failed');
            setSubmitting(false);
        }
    };

    const handleDeny = () => {
        if (redirectUri) {
            try {
                const target = new URL(redirectUri);
                if (target.protocol === 'https:' || target.protocol === 'http:') {
                    target.searchParams.set('error', 'access_denied');
                    if (state) target.searchParams.set('state', state);
                    window.location.href = target.toString();
                    return;
                }
            } catch {
                // fallback
            }
        }
        navigate('/client/dashboard', { replace: true });
    };

    if (!isAuthenticated) {
        return (
            <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '1.5rem' }}>
                <div style={{ maxWidth: '420px', width: '100%', padding: '1.75rem', borderRadius: '1rem', border: '1px solid hsl(var(--border) / 0.5)', background: 'hsl(var(--card))', textAlign: 'center' }}>
                    <ShieldCheck size={28} style={{ color: '#3b82f6', marginBottom: '0.75rem' }} />
                    <h2 style={{ fontSize: '1.15rem', fontWeight: 700, margin: '0 0 0.5rem' }}>Sign in to Authorize MCP</h2>
                    <p style={{ fontSize: '0.85rem', color: 'hsl(var(--muted-foreground))', margin: '0 0 1.25rem' }}>
                        Sign in to your ObserveX account to grant <strong>{clientId}</strong> read-only access.
                    </p>
                    <Button onClick={() => navigate('/login')}>Sign In</Button>
                </div>
            </div>
        );
    }

    return (
        <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '1.5rem' }}>
            <MetaTags title="Authorize MCP Access - ObserveX" robots="noindex, nofollow" />
            <div style={{ maxWidth: '460px', width: '100%', padding: '1.75rem', borderRadius: '1rem', border: '1px solid hsl(var(--border) / 0.5)', background: 'hsl(var(--card))', display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <ShieldCheck size={22} style={{ color: '#3b82f6' }} />
                        <h2 style={{ fontSize: '1.1rem', fontWeight: 700, margin: 0 }}>Authorize MCP Access</h2>
                    </div>
                    <StatusBadge status="active">Read-Only</StatusBadge>
                </div>

                <p style={{ fontSize: '0.86rem', color: 'hsl(var(--muted-foreground))', margin: 0, lineHeight: 1.5 }}>
                    <strong>{clientId}</strong> is requesting OAuth 2.1 access to your ObserveX workspace as <strong>{user?.username}</strong>.
                </p>

                <div style={{ padding: '0.85rem', borderRadius: '0.65rem', border: '1px solid hsl(var(--border) / 0.4)', background: 'hsl(var(--background) / 0.4)' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'hsl(var(--muted-foreground))', marginBottom: '0.5rem' }}>
                        REQUESTED SCOPES
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                        {scopes.map((s) => (
                            <code key={s} style={{ fontSize: '0.78rem', padding: '0.2rem 0.5rem', borderRadius: '0.35rem', background: 'rgba(59, 130, 246, 0.12)', color: 'var(--status-info-fg)' }}>
                                {s}
                            </code>
                        ))}
                    </div>
                </div>

                {error && (
                    <div style={{ padding: '0.65rem 0.85rem', borderRadius: '0.5rem', background: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.25)', color: 'var(--status-error-fg)', fontSize: '0.82rem' }}>
                        {error}
                    </div>
                )}

                <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
                    <Button type="button" variant="ghost" onClick={handleDeny} disabled={submitting}>
                        <X size={15} /> Deny
                    </Button>
                    <Button type="button" onClick={handleApprove} disabled={submitting || !redirectUri || !codeChallenge}>
                        <Check size={15} /> {submitting ? 'Authorizing...' : 'Approve & Connect'}
                    </Button>
                </div>
            </div>
        </div>
    );
}
