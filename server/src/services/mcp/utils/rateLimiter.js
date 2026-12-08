import rateLimit from 'express-rate-limit';
import { getMcpRuntimeConfig } from '../config/mcp.config.js';
import logger from '../../../shared/config/logger.js';

/**
 * Dedicated rate limiter for MCP protocol requests.
 * Keys by authenticated user/token when available, falling back to IP.
 */
export function createMcpRateLimiter(onRateLimited = null) {
    const runtime = getMcpRuntimeConfig();

    return rateLimit({
        windowMs: 60 * 1000,
        max: runtime.rateLimitPerMinute,
        standardHeaders: true,
        legacyHeaders: false,
        keyGenerator: (req) => {
            if (req.mcpAuth?.tokenId) {
                return `mcp:token:${req.mcpAuth.tokenId}`;
            }
            if (req.mcpAuth?.userId) {
                return `mcp:user:${req.mcpAuth.userId}`;
            }
            return `mcp:ip:${req.ip || 'unknown'}`;
        },
        handler: async (req, res) => {
            logger.warn('[MCP] Rate limit exceeded', {
                userId: req.mcpAuth?.userId || null,
                tokenId: req.mcpAuth?.tokenId || null,
                ip: req.ip,
            });
            if (typeof onRateLimited === 'function') {
                try {
                    await onRateLimited(req);
                } catch {
                    // non-blocking
                }
            }
            res.status(429).json({
                jsonrpc: '2.0',
                error: {
                    code: -32029,
                    message: 'MCP rate limit exceeded. Please retry later.',
                },
                id: null,
            });
        },
    });
}

/**
 * Origin & Host validation middleware to mitigate DNS rebinding and CSRF on /mcp.
 */
export function validateMcpOrigin(req, res, next) {
    const origin = req.headers.origin;
    if (!origin) {
        return next();
    }

    const runtime = getMcpRuntimeConfig();
    if (!runtime.isProduction && (origin.startsWith('http://localhost') || origin.startsWith('http://127.0.0.1'))) {
        return next();
    }

    if (runtime.allowedOrigins.length > 0 && runtime.allowedOrigins.includes(origin)) {
        return next();
    }

    if (runtime.publicUrl) {
        try {
            const publicOrigin = new URL(runtime.publicUrl).origin;
            if (origin === publicOrigin) {
                return next();
            }
        } catch {
            // ignore invalid publicUrl
        }
    }

    logger.warn('[MCP] Blocked request from disallowed Origin', { origin, path: req.path });
    return res.status(403).json({
        error: 'forbidden_origin',
        message: 'Origin is not allowed to access the MCP endpoint.',
    });
}
