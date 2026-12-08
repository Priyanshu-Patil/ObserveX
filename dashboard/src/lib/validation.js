export function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function getPasswordStrength(password) {
    if (!password) return { score: 0, label: 'Empty', color: 'muted' };

    let score = 0;
    if (password.length >= 8) score++;
    if (password.length >= 12) score++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^a-zA-Z0-9]/.test(password)) score++;

    if (score <= 1) return { score: 1, label: 'Weak', color: 'destructive' };
    if (score <= 3) return { score: 2, label: 'Fair', color: 'warning' };
    if (score <= 4) return { score: 3, label: 'Good', color: 'primary' };
    return { score: 4, label: 'Strong', color: 'success' };
}

export function validatePassword(password) {
    if (!password) {
        return 'Password is required';
    }
    if (password.length < 8) {
        return 'Password must be at least 8 characters long';
    }
    if (!/[A-Z]/.test(password)) {
        return 'Password must contain at least one uppercase letter';
    }
    if (!/[a-z]/.test(password)) {
        return 'Password must contain at least one lowercase letter';
    }
    if (!/[0-9]/.test(password)) {
        return 'Password must contain at least one number';
    }
    if (!/[^A-Za-z0-9]/.test(password)) {
        return 'Password must contain at least one special character';
    }
    return null;
}

export function getApiErrorMessage(err, fallback = 'An unexpected error occurred') {
    const data = err?.response?.data;
    if (!data) {
        return err?.message || fallback;
    }
    if (Array.isArray(data.error) && data.error.length > 0) {
        return data.error.join('. ');
    }
    if (typeof data.error === 'string' && data.error.trim()) {
        return data.error;
    }
    if (Array.isArray(data.data) && data.data.length > 0) {
        return data.data.join('. ');
    }
    return data.message || err?.message || fallback;
}
