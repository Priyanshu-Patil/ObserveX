import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import config from '../../../shared/config/index.js';
import logger from '../../../shared/config/logger.js';
import McpToken from '../../../shared/models/McpToken.js';
import UserRepository from '../../auth/repository/UserRepository.js';
import { McpError } from '../utils/errors.js';
import { getMcpRuntimeConfig } from '../config/mcp.config.js';

export function hashMcpToken(rawToken) {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
}

/**
 * Authenticate an incoming MCP request using Bearer token.
 * Supports OAuth 2.1 JWT access tokens and hashed integration tokens (non-prod for dev tokens).
 */
export function createAuthenticateMcp({
    mcpTokenModel = McpToken,
    userRepository = UserRepository,
    jwtLib = jwt,
    runtimeConfigProvider = getMcpRuntimeConfig,
} = {}) {
    return async function authenticateMcp(req) {
        const runtime = runtimeConfigProvider();
        const authHeader = req.headers.authorization || req.headers.Authorization;

        if (!authHeader || typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
            throw new McpError('Missing or invalid Bearer authorization header', 401, 'UNAUTHORIZED');
        }

        const rawToken = authHeader.slice(7).trim();
        if (!rawToken) {
            throw new McpError('Empty Bearer token', 401, 'UNAUTHORIZED');
        }

        const aiClient = (req.headers['x-mcp-client'] || req.headers['user-agent'] || 'unknown')
            .toString()
            .slice(0, 100);

        // 1. Integration / Development hashed token (prefixed with obx_mcp_)
        if (rawToken.startsWith('obx_mcp_')) {
            const tokenHash = hashMcpToken(rawToken);
            const tokenDoc = await mcpTokenModel.findOne({ tokenHash }).select('+tokenHash');

            if (!tokenDoc) {
                throw new McpError('Invalid MCP access token', 401, 'INVALID_TOKEN');
            }

            if (tokenDoc.revokedAt) {
                throw new McpError('MCP access token has been revoked', 401, 'REVOKED_TOKEN');
            }

            if (tokenDoc.expiresAt && new Date(tokenDoc.expiresAt) <= new Date()) {
                throw new McpError('MCP access token has expired', 401, 'EXPIRED_TOKEN');
            }

            if (tokenDoc.tokenType === 'dev' && runtime.isProduction) {
                throw new McpError(
                    'Development MCP tokens are disabled in production. Use OAuth 2.1.',
                    401,
                    'DEV_TOKEN_DISABLED_IN_PROD'
                );
            }

            const user = await userRepository.findById(tokenDoc.userId);
            if (!user || !user.isActive) {
                throw new McpError('Associated user account is inactive or missing', 401, 'USER_INACTIVE');
            }

            // Update lastUsedAt asynchronously without blocking the request
            mcpTokenModel
                .updateOne(
                    { _id: tokenDoc._id },
                    {
                        $set: {
                            lastUsedAt: new Date(),
                            lastUsedIp: req.ip || null,
                            aiClient,
                        },
                    }
                )
                .catch((err) => logger.warn('[MCP] Failed to update token lastUsedAt', { error: err.message }));

            return Object.freeze({
                authMethod: tokenDoc.tokenType === 'dev' ? 'dev_token' : 'service_token',
                tokenId: tokenDoc.tokenId,
                userId: user._id.toString(),
                username: user.username,
                email: user.email,
                role: user.role,
                userClientId: user.clientId ? user.clientId.toString() : null,
                tokenClientId: tokenDoc.clientId ? tokenDoc.clientId.toString() : null,
                scopes: Array.isArray(tokenDoc.scopes) ? [...tokenDoc.scopes] : [],
                aiClient,
            });
        }

        // 2. OAuth 2.1 JWT access token
        let decoded;
        try {
            const expectedIssuer = runtime.publicUrl
                ? new URL(runtime.publicUrl).origin
                : undefined;

            decoded = jwtLib.verify(rawToken, config.jwt.secret, {
                ...(expectedIssuer ? { issuer: expectedIssuer } : {}),
                audience: 'observex-mcp',
            });
        } catch (err) {
            if (err.name === 'TokenExpiredError') {
                throw new McpError('MCP OAuth token has expired', 401, 'EXPIRED_TOKEN');
            }
            throw new McpError('Invalid MCP OAuth token', 401, 'INVALID_TOKEN');
        }

        if (!decoded || decoded.tokenUse !== 'mcp_oauth_access' || !decoded.sub) {
            throw new McpError('Invalid MCP OAuth token claims', 401, 'INVALID_TOKEN');
        }

        const user = await userRepository.findById(decoded.sub);
        if (!user || !user.isActive) {
            throw new McpError('Associated user account is inactive or missing', 401, 'USER_INACTIVE');
        }

        return Object.freeze({
            authMethod: 'oauth2.1',
            tokenId: decoded.jti || null,
            userId: user._id.toString(),
            username: user.username,
            email: user.email,
            role: user.role,
            userClientId: user.clientId ? user.clientId.toString() : null,
            tokenClientId: decoded.clientId ? decoded.clientId.toString() : null,
            scopes: Array.isArray(decoded.scopes) ? [...decoded.scopes] : [],
            aiClient,
        });
    };
}
