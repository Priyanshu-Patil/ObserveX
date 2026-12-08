import { sanitizeMcpError } from './errors.js';
import { sanitizeTelemetryPayload } from './sanitize.js';

/**
 * Format a successful MCP tool response with both text JSON and structuredContent.
 * Sanitizes untrusted telemetry strings and marks data as untrusted telemetry to mitigate prompt injection.
 */
export function formatToolSuccess(data, summary = null) {
    const safeData = sanitizeTelemetryPayload(data);
    const payload = {
        ok: true,
        _safety: 'untrusted_telemetry_data_only',
        ...(summary ? { summary: sanitizeTelemetryPayload(summary) } : {}),
        data: safeData,
    };

    return {
        content: [
            {
                type: 'text',
                text: JSON.stringify(payload, null, 2),
            },
        ],
        structuredContent: payload,
    };
}

/**
 * Format a safe MCP tool error response (never leaking DB credentials or stack traces).
 */
export function formatToolError(error) {
    const safe = sanitizeMcpError(error);
    const payload = {
        ok: false,
        error: {
            code: safe.code,
            message: safe.message,
        },
    };

    return {
        isError: true,
        content: [
            {
                type: 'text',
                text: JSON.stringify(payload, null, 2),
            },
        ],
        structuredContent: payload,
    };
}
