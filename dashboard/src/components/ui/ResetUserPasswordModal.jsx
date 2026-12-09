import { useEffect, useState } from 'react';
import { KeyRound, Mail, Lock, Eye, EyeOff, Loader2, X, CheckCircle2 } from 'lucide-react';
import { Portal } from './Portal';
import { Button } from './Button';
import { FormField } from './FormField';
import { clientApi } from '../../api/api';
import { useToast } from '../../contexts/ToastContext';
import { getApiErrorMessage, getPasswordStrength, validatePassword } from '../../lib/validation';

export function ResetUserPasswordModal({ open, onClose, clientId, user }) {
    const toast = useToast();
    const [mode, setMode] = useState('email'); // 'email' | 'direct'
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [successMessage, setSuccessMessage] = useState('');

    useEffect(() => {
        if (open) {
            setMode('email');
            setNewPassword('');
            setConfirmPassword('');
            setShowPassword(false);
            setSubmitting(false);
            setError('');
            setSuccessMessage('');
        }
    }, [open, user]);

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape' && !submitting) {
                onClose?.();
            }
        };
        document.addEventListener('keydown', onKeyDown);
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = '';
        };
    }, [open, submitting, onClose]);

    if (!open || !user || !clientId) return null;

    const strength = getPasswordStrength(newPassword);
    const roleLabel = String(user.role || '').replace(/_/g, ' ');

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccessMessage('');

        if (mode === 'direct') {
            const validationError = validatePassword(newPassword);
            if (validationError) {
                setError(validationError);
                return;
            }
            if (newPassword !== confirmPassword) {
                setError('Passwords do not match');
                return;
            }
        }

        setSubmitting(true);
        try {
            const payload = mode === 'direct'
                ? { mode: 'direct', newPassword }
                : { mode: 'email' };

            const res = await clientApi.resetClientUserPassword(clientId, user._id, payload);
            const msg = res?.message || (mode === 'direct'
                ? `Password updated for ${user.username}`
                : `Password reset link sent to ${user.email}`);
            setSuccessMessage(msg);
            toast(msg, 'success');
        } catch (err) {
            const msg = getApiErrorMessage(err, 'Failed to reset user password');
            setError(msg);
            toast(msg, 'error');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Portal>
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="reset-user-pw-title"
                onClick={() => {
                    if (!submitting) onClose?.();
                }}
                style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(0, 0, 0, 0.65)',
                    backdropFilter: 'blur(8px)',
                    zIndex: 9999,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '1.25rem',
                }}
            >
                <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                        width: '100%',
                        maxWidth: '460px',
                        borderRadius: '14px',
                        border: '1px solid hsl(var(--border))',
                        background: 'hsl(var(--card))',
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)',
                        overflow: 'hidden',
                    }}
                >
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'flex-start',
                            justifyContent: 'space-between',
                            gap: '1rem',
                            padding: '1.15rem 1.25rem 0.9rem',
                            borderBottom: '1px solid hsl(var(--border) / 0.5)',
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                            <div
                                style={{
                                    width: '2.25rem',
                                    height: '2.25rem',
                                    borderRadius: '0.6rem',
                                    display: 'grid',
                                    placeItems: 'center',
                                    background: 'hsl(var(--primary) / 0.14)',
                                    color: 'hsl(var(--primary))',
                                }}
                            >
                                <KeyRound size={18} />
                            </div>
                            <div>
                                <h2 id="reset-user-pw-title" style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
                                    Reset User Password
                                </h2>
                                <p style={{ margin: '0.15rem 0 0', fontSize: '0.78rem', color: 'hsl(var(--muted-foreground))' }}>
                                    {user.username} ({roleLabel}) · {user.email}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={submitting}
                            aria-label="Close modal"
                            style={{
                                background: 'transparent',
                                border: 'none',
                                color: 'hsl(var(--muted-foreground))',
                                cursor: 'pointer',
                                padding: '0.25rem',
                            }}
                        >
                            <X size={18} />
                        </button>
                    </div>

                    <div style={{ padding: '1.15rem 1.25rem 1.25rem' }}>
                        {successMessage ? (
                            <div style={{ textAlign: 'center', padding: '1rem 0.5rem' }}>
                                <CheckCircle2 size={42} color="#10b981" style={{ margin: '0 auto 0.75rem', display: 'block' }} />
                                <p style={{ margin: '0 0 1.25rem', fontSize: '0.9rem', color: 'hsl(var(--foreground))' }}>
                                    {successMessage}
                                </p>
                                <Button type="button" onClick={onClose}>
                                    Done
                                </Button>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                                    <Button
                                        type="button"
                                        variant={mode === 'email' ? 'default' : 'outline'}
                                        size="sm"
                                        onClick={() => { setMode('email'); setError(''); }}
                                        disabled={submitting}
                                        style={{ justifyContent: 'center', gap: '0.4rem' }}
                                    >
                                        <Mail size={14} />
                                        Send Reset Link
                                    </Button>
                                    <Button
                                        type="button"
                                        variant={mode === 'direct' ? 'default' : 'outline'}
                                        size="sm"
                                        onClick={() => { setMode('direct'); setError(''); }}
                                        disabled={submitting}
                                        style={{ justifyContent: 'center', gap: '0.4rem' }}
                                    >
                                        <Lock size={14} />
                                        Set New Password
                                    </Button>
                                </div>

                                {mode === 'email' ? (
                                    <div
                                        style={{
                                            padding: '0.85rem 1rem',
                                            borderRadius: '0.65rem',
                                            border: '1px solid hsl(var(--border) / 0.5)',
                                            background: 'hsl(var(--background) / 0.4)',
                                            fontSize: '0.82rem',
                                            lineHeight: 1.5,
                                            color: 'hsl(var(--muted-foreground))',
                                        }}
                                    >
                                        A single-use password reset link valid for <strong>60 minutes</strong> will be emailed to{' '}
                                        <strong style={{ color: 'hsl(var(--foreground))' }}>{user.email}</strong>.
                                    </div>
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                        <FormField
                                            label="New Password"
                                            name="reset-direct-password"
                                            type={showPassword ? 'text' : 'password'}
                                            placeholder="Min. 8 chars, upper, lower, number, symbol"
                                            hint={newPassword ? `Strength: ${strength.label}` : 'Must include uppercase, lowercase, number, and symbol'}
                                            value={newPassword}
                                            onChange={(e) => { setNewPassword(e.target.value); setError(''); }}
                                            disabled={submitting}
                                            required
                                        />
                                        <FormField
                                            label="Confirm Password"
                                            name="reset-direct-confirm"
                                            type={showPassword ? 'text' : 'password'}
                                            placeholder="Re-enter new password"
                                            value={confirmPassword}
                                            onChange={(e) => { setConfirmPassword(e.target.value); setError(''); }}
                                            disabled={submitting}
                                            required
                                        />
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setShowPassword((v) => !v)}
                                            style={{ alignSelf: 'flex-start', gap: '0.35rem', paddingLeft: 0 }}
                                        >
                                            {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                                            {showPassword ? 'Hide passwords' : 'Show passwords'}
                                        </Button>
                                    </div>
                                )}

                                {error && (
                                    <div
                                        role="alert"
                                        style={{
                                            padding: '0.65rem 0.85rem',
                                            borderRadius: '0.5rem',
                                            background: 'rgba(239, 68, 68, 0.08)',
                                            border: '1px solid rgba(239, 68, 68, 0.25)',
                                            color: 'var(--status-error-fg)',
                                            fontSize: '0.8rem',
                                        }}
                                    >
                                        {error}
                                    </div>
                                )}

                                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.25rem' }}>
                                    <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                                        Cancel
                                    </Button>
                                    <Button type="submit" disabled={submitting}>
                                        {submitting ? (
                                            <>
                                                <Loader2 size={14} style={{ animation: 'spin 1s linear infinite' }} />
                                                Processing...
                                            </>
                                        ) : mode === 'email' ? (
                                            'Send Reset Link'
                                        ) : (
                                            'Update Password'
                                        )}
                                    </Button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            </div>
        </Portal>
    );
}

export default ResetUserPasswordModal;
