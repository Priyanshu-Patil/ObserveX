import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import config from '../../../shared/config/index.js';
import McpOAuthCode from '../../../shared/models/McpOAuthCode.js';
import McpToken from '../../../shared/models/McpToken.js';
import { ALL_MCP_SCOPES, DEFAULT_MCP_SCOPES_BY_ROLE, getMcpRuntimeConfig } from '../config/mcp.config.js';
import { McpError } from '../utils/errors.js';
import { hashMcpToken } from './authenticateMcp.js';

function base64UrlSha256(input) {
    return crypto
        .createHash('sha256')
        .update(input)
        .digest('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}

export class McpOAuthService {
    constructor({ oauthCodeModel = McpOAuthCode, mcpTokenModel = McpToken } = {}) {
        this.oauthCodeModel = oauthCodeModel;
        this.mcpTokenModel = mcpTokenModel;
    }

    getIssuer(req) {
        const runtime = getMcpRuntimeConfig();
        if (runtime.publicUrl) {
            return new URL(runtime.publicUrl).origin;
        }
        const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
        const host = req.get('host') || `localhost:${config.port}`;
        return `${proto}://${host}`;
    }

    getProtectedResourceMetadata(req) {
        const issuer = this.getIssuer(req);
        return {
            resource: `${issuer}/mcp`,
            authorization_servers: [issuer],
            scopes_supported: ALL_MCP_SCOPES,
            bearer_methods_supported: ['header'],
            resource_documentation: `${issuer}/mcp`,
        };
    }

    getAuthorizationServerMetadata(req) {
        const issuer = this.getIssuer(req);
        return {
            issuer,
            authorization_endpoint: `${issuer}/mcp/oauth/authorize`,
            token_endpoint: `${issuer}/mcp/oauth/token`,
            revocation_endpoint: `${issuer}/mcp/oauth/revoke`,
            scopes_supported: ALL_MCP_SCOPES,
            response_types_supported: ['code'],
            grant_types_supported: ['authorization_code'],
            code_challenge_methods_supported: ['S256'],
            token_endpoint_auth_methods_supported: ['none'],
        };
    }

    validateRedirectUri(redirectUri) {
        let parsed;
        try {
            parsed = new URL(redirectUri);
        } catch {
            throw new McpError('Invalid redirect_uri format', 400, 'INVALID_REDIRECT_URI');
        }

        const runtime = getMcpRuntimeConfig();
        const isLocalhost = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
        if (runtime.isProduction && parsed.protocol !== 'https:' && !isLocalhost) {
            throw new McpError('redirect_uri must use HTTPS in production', 400, 'INVALID_REDIRECT_URI');
        }
        if (!['https:', 'http:', 'cursor:', 'claude:'].includes(parsed.protocol)) {
            throw new McpError('Unsupported redirect_uri scheme', 400, 'INVALID_REDIRECT_URI');
        }
        return parsed;
    }

    async createAuthorizationCode({
        user,
        oauthClientId,
        redirectUri,
        codeChallenge,
        codeChallengeMethod = 'S256',
        requestedScopes = [],
        clientId = null,
    }) {
        if (!oauthClientId || !redirectUri || !codeChallenge) {
            throw new McpError('client_id, redirect_uri, and code_challenge are required', 400, 'INVALID_REQUEST');
        }
        if (codeChallengeMethod !== 'S256') {
            throw new McpError('Only S256 PKCE code_challenge_method is supported', 400, 'INVALID_REQUEST');
        }

        this.validateRedirectUri(redirectUri);

        const roleDefaults = DEFAULT_MCP_SCOPES_BY_ROLE[user.role] || ['mcp:read'];
        const scopes =
            requestedScopes.length > 0
                ? requestedScopes.filter((s) => roleDefaults.includes(s))
                : roleDefaults;

        if (scopes.length === 0) {
            throw new McpError('No permitted scopes requested', 403, 'INVALID_SCOPE');
        }

        const rawCode = `obx_code_${crypto.randomBytes(24).toString('hex')}`;
        const codeHash = hashMcpToken(rawCode);

        await this.oauthCodeModel.create({
            codeHash,
            oauthClientId,
            redirectUri,
            codeChallenge,
            codeChallengeMethod: 'S256',
            userId: user.userId,
            clientId: clientId || user.clientId || null,
            scopes,
            expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        });

        return { code: rawCode, scopes };
    }

    async exchangeCodeForToken({ code, redirectUri, codeVerifier, oauthClientId }, req) {
        if (!code || !redirectUri || !codeVerifier) {
            throw new McpError('code, redirect_uri, and code_verifier are required', 400, 'INVALID_REQUEST');
        }

        const codeHash = hashMcpToken(code);
        const codeDoc = await this.oauthCodeModel.findOne({ codeHash });

        if (!codeDoc) {
            throw new McpError('Invalid authorization code', 400, 'INVALID_GRANT');
        }
        if (codeDoc.usedAt) {
            throw new McpError('Authorization code has already been used', 400, 'INVALID_GRANT');
        }
        if (new Date(codeDoc.expiresAt) <= new Date()) {
            throw new McpError('Authorization code has expired', 400, 'INVALID_GRANT');
        }
        if (codeDoc.redirectUri !== redirectUri) {
            throw new McpError('redirect_uri mismatch', 400, 'INVALID_GRANT');
        }
        if (oauthClientId && codeDoc.oauthClientId !== oauthClientId) {
            throw new McpError('client_id mismatch', 400, 'INVALID_GRANT');
        }

        const computedChallenge = base64UrlSha256(codeVerifier);
        if (computedChallenge !== codeDoc.codeChallenge) {
            throw new McpError('PKCE code_verifier verification failed', 400, 'INVALID_GRANT');
        }

        codeDoc.usedAt = new Date();
        await codeDoc.save();

        const issuer = this.getIssuer(req);
        const expiresInSeconds = 3600;
        const jti = uuidv4();

        const accessToken = jwt.sign(
            {
                tokenUse: 'mcp_oauth_access',
                sub: codeDoc.userId.toString(),
                clientId: codeDoc.clientId ? codeDoc.clientId.toString() : null,
                scopes: codeDoc.scopes,
                oauthClientId: codeDoc.oauthClientId,
                jti,
            },
            config.jwt.secret,
            {
                issuer,
                audience: 'observex-mcp',
                expiresIn: expiresInSeconds,
            }
        );

        return {
            access_token: accessToken,
            token_type: 'Bearer',
            expires_in: expiresInSeconds,
            scope: codeDoc.scopes.join(' '),
        };
    }

    async revokeToken(rawToken) {
        if (!rawToken) return;
        if (rawToken.startsWith('obx_mcp_')) {
            const tokenHash = hashMcpToken(rawToken);
            await this.mcpTokenModel.updateOne(
                { tokenHash, revokedAt: null },
                { $set: { revokedAt: new Date() } }
            );
        }
    }
}
