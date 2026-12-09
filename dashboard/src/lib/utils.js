import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
    return twMerge(clsx(inputs));
}

export function getMethodColor(method) {
    const key = String(method || '').toUpperCase();
    const palette = {
        GET: {
            background: 'var(--method-get-bg)',
            color: 'var(--method-get-color)',
            borderColor: 'var(--method-get-border)',
        },
        POST: {
            background: 'var(--method-post-bg)',
            color: 'var(--method-post-color)',
            borderColor: 'var(--method-post-border)',
        },
        PUT: {
            background: 'var(--method-put-bg)',
            color: 'var(--method-put-color)',
            borderColor: 'var(--method-put-border)',
        },
        DELETE: {
            background: 'var(--method-delete-bg)',
            color: 'var(--method-delete-color)',
            borderColor: 'var(--method-delete-border)',
        },
        PATCH: {
            background: 'var(--method-patch-bg)',
            color: 'var(--method-patch-color)',
            borderColor: 'var(--method-patch-border)',
        },
    };
    return palette[key] ?? {
        background: 'var(--method-default-bg)',
        color: 'var(--method-default-color)',
        borderColor: 'var(--method-default-border)',
    };
}

export function getStatusVariant(status) {
    if (status >= 200 && status < 300) return 'success';
    if (status >= 400 && status < 500) return 'warning';
    return 'destructive';
}
