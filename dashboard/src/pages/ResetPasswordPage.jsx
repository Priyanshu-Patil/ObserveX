import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, Loader2, Eye, EyeOff, CheckCircle, AlertTriangle } from 'lucide-react';
import { authApi, TOKEN_STORAGE_KEY } from '../api/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { getApiErrorMessage, getPasswordStrength, validatePassword } from '../lib/validation';
import { AuthLayout, AuthCard } from '../components/auth/AuthLayout';
import styles from '../styles/modules/Login.module.scss';
import MetaTags from '../components/MetaTags';

const RESET_STEPS = ['Request Reset', 'Verify Token', 'New Password'];

export function ResetPasswordPage() {
    const [searchParams] = useSearchParams();
    const token = (searchParams.get('token') || '').trim();
    const navigate = useNavigate();
    const toast = useToast();
    const { isAuthenticated, setUser } = useAuth();

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [loading, setLoading] = useState(false);
    const [verifying, setVerifying] = useState(Boolean(token));
    const [tokenError, setTokenError] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const redirectTimerRef = useRef(null);

    const strength = getPasswordStrength(password);

    useEffect(() => {
        if (!token) {
            setVerifying(false);
            return;
        }

        let cancelled = false;
        setVerifying(true);
        setTokenError('');

        authApi.verifyResetToken(token)
            .catch((err) => {
                if (!cancelled) {
                    setTokenError(getApiErrorMessage(err, 'This password reset link is invalid or has expired.'));
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setVerifying(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [token]);

    useEffect(() => {
        return () => {
            if (redirectTimerRef.current) {
                clearTimeout(redirectTimerRef.current);
            }
        };
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!token) {
            setError('Missing password reset token. Please request a new link.');
            return;
        }

        const passwordErr = validatePassword(password);
        if (passwordErr) {
            setError(passwordErr);
            return;
        }

        if (password !== confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        setLoading(true);

        try {
            await authApi.resetPassword({ token, password });

            if (isAuthenticated) {
                try {
                    await authApi.logout();
                } catch {
                    // ignore logout failure during session reset
                }
                localStorage.removeItem(TOKEN_STORAGE_KEY);
                setUser?.(null);
            }

            setSuccess(true);
            toast('Password reset successfully! Please sign in.', 'success');
            redirectTimerRef.current = setTimeout(() => {
                navigate('/login', { replace: true });
            }, 3000);
        } catch (err) {
            setError(getApiErrorMessage(err, 'Failed to reset password. The link may have expired.'));
        } finally {
            setLoading(false);
        }
    };

    if (!token || (!verifying && tokenError)) {
        const isMissing = !token;
        return (
            <AuthLayout steps={RESET_STEPS} activeStep={1}>
                <MetaTags
                    title="Invalid Reset Link - ObserveX"
                    description="Password reset link error."
                    robots="noindex, nofollow"
                />
                <AuthCard
                    title={isMissing ? 'Invalid Reset Link' : 'Reset Link Expired'}
                    description={isMissing
                        ? 'The password reset link is invalid or incomplete.'
                        : 'This password reset link is no longer valid.'}
                    footer={(
                        <p className={styles.footerText}>
                            <Link to="/login" className={styles.footerLink}>
                                Back to sign in
                            </Link>
                        </p>
                    )}
                >
                    <div className={styles.errorMessage} role="alert" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                        <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
                        <span>
                            {isMissing
                                ? 'No reset token was found in the link. Please request a new password reset link from the sign in page.'
                                : tokenError}
                        </span>
                    </div>
                    <Link
                        to="/login?mode=forgot"
                        className={styles.submitButton}
                        style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}
                    >
                        Request New Reset Link
                    </Link>
                </AuthCard>
            </AuthLayout>
        );
    }

    if (verifying) {
        return (
            <AuthLayout steps={RESET_STEPS} activeStep={1}>
                <MetaTags
                    title="Verifying Reset Link - ObserveX"
                    description="Verifying your password reset token."
                    robots="noindex, nofollow"
                />
                <AuthCard
                    title="Verifying Link"
                    description="Validating your password reset token"
                >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px', padding: '24px 0', color: 'rgba(255,255,255,0.75)', fontSize: '14px' }}>
                        <Loader2 className={styles.spinner} aria-hidden="true" />
                        <span>Checking reset token...</span>
                    </div>
                </AuthCard>
            </AuthLayout>
        );
    }

    if (success) {
        return (
            <AuthLayout steps={RESET_STEPS} activeStep={2}>
                <MetaTags
                    title="Password Reset Successful - ObserveX"
                    description="Your ObserveX password has been updated."
                    robots="noindex, nofollow"
                />
                <AuthCard
                    title="Password Updated"
                    description="Your password has been successfully reset"
                    footer={(
                        <p className={styles.footerText}>
                            <Link to="/login" className={styles.footerLink}>
                                Sign in now
                            </Link>
                        </p>
                    )}
                >
                    <div style={{ textAlign: 'center', padding: '16px 0' }}>
                        <CheckCircle size={48} color="#10B981" style={{ margin: '0 auto 16px auto', display: 'block' }} />
                        <p style={{ color: '#F3F4F6', fontSize: '15px', fontWeight: 600, margin: '0 0 8px 0' }}>
                            You are all set!
                        </p>
                        <p style={{ color: '#9CA3AF', fontSize: '13px', margin: '0 0 24px 0' }}>
                            Redirecting to sign in page in a few seconds...
                        </p>
                        <Link
                            to="/login"
                            className={styles.submitButton}
                            style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}
                        >
                            Sign In With New Password
                        </Link>
                    </div>
                </AuthCard>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout steps={RESET_STEPS} activeStep={2}>
            <MetaTags
                title="Set New Password - ObserveX"
                description="Set a new password for your ObserveX account."
                canonical="/reset-password"
                robots="noindex, nofollow"
            />
            <AuthCard
                title="Set New Password"
                description="Enter a new secure password for your account"
                footer={(
                    <p className={styles.footerText}>
                        Remember your password?{' '}
                        <Link to="/login" className={styles.footerLink}>
                            Back to sign in
                        </Link>
                    </p>
                )}
            >
                {error && <div className={styles.errorMessage} role="alert">{error}</div>}
                <form onSubmit={handleSubmit} className={styles.form}>
                    <div className={styles.inputGroup}>
                        <label htmlFor="new-password" className={styles.label}>New Password</label>
                        <div className={styles.inputContainer}>
                            <Lock aria-hidden="true" />
                            <input
                                id="new-password"
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => { setPassword(e.target.value); setError(''); }}
                                placeholder="Min. 8 chars, upper, lower, number, symbol"
                                className={`${styles.input} ${styles.inputWithToggle}`}
                                disabled={loading}
                                required
                                minLength={8}
                                autoComplete="new-password"
                            />
                            <button
                                type="button"
                                className={styles.eyeToggle}
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                        {password && (
                            <>
                                <div className={styles.strengthBar}>
                                    <div
                                        className={`${styles.strengthFill} ${styles[`strength${strength.score}`]}`}
                                        style={{ width: `${strength.score * 25}%` }}
                                    />
                                </div>
                                <p className={styles.strengthLabel}>
                                    Password strength: {strength.label}
                                </p>
                            </>
                        )}
                    </div>

                    <div className={styles.inputGroup}>
                        <label htmlFor="confirm-password" className={styles.label}>Confirm New Password</label>
                        <div className={styles.inputContainer}>
                            <Lock aria-hidden="true" />
                            <input
                                id="confirm-password"
                                type={showConfirm ? 'text' : 'password'}
                                value={confirmPassword}
                                onChange={(e) => { setConfirmPassword(e.target.value); setError(''); }}
                                placeholder="Re-enter your new password"
                                className={`${styles.input} ${styles.inputWithToggle}`}
                                disabled={loading}
                                required
                                autoComplete="new-password"
                            />
                            <button
                                type="button"
                                className={styles.eyeToggle}
                                onClick={() => setShowConfirm(!showConfirm)}
                                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                            >
                                {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                            </button>
                        </div>
                    </div>

                    <button type="submit" className={styles.submitButton} disabled={loading}>
                        {loading ? (
                            <span className={styles.buttonContent}>
                                <Loader2 className={styles.spinner} aria-hidden="true" />
                                Updating Password...
                            </span>
                        ) : 'Update Password'}
                    </button>
                </form>
            </AuthCard>
        </AuthLayout>
    );
}

export default ResetPasswordPage;
