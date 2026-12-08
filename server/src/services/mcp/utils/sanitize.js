const CONTROL_AND_BIDI_RE = /[\u0000-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069]/g;
const INJECTION_DELIMITER_RE = /(<\|im_start\|>|<\|im_end\|>|<\|system\|>|<\|user\|>|<\|assistant\|>|\[INST\]|\[\/INST\]|<\/?system>)/gi;

/**
 * Sanitize untrusted telemetry strings (endpoint paths, service names, workspace names)
 * to mitigate indirect prompt injection and terminal/control-char spoofing.
 */
export function sanitizeTelemetryString(value, maxLength = 200) {
    if (typeof value !== 'string') return value;
    const cleaned = value
        .replace(CONTROL_AND_BIDI_RE, ' ')
        .replace(INJECTION_DELIMITER_RE, '[filtered]')
        .trim();
    if (cleaned.length <= maxLength) return cleaned;
    return `${cleaned.slice(0, maxLength)}…`;
}

/**
 * Recursively sanitize all string values inside an MCP response payload.
 */
export function sanitizeTelemetryPayload(payload, depth = 0) {
    if (depth > 8 || payload == null) return payload;
    if (typeof payload === 'string') return sanitizeTelemetryString(payload, 240);
    if (Array.isArray(payload)) return payload.map((item) => sanitizeTelemetryPayload(item, depth + 1));
    if (payload instanceof Date) return payload.toISOString();
    if (typeof payload === 'object') {
        const out = {};
        for (const [k, v] of Object.entries(payload)) {
            out[k] = sanitizeTelemetryPayload(v, depth + 1);
        }
        return out;
    }
    return payload;
}
