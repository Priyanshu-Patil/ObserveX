import config from '../../../shared/config/index.js';
import { McpOAuthService } from './oauthService.js';
import { McpError } from '../utils/errors.js';

export class McpOAuthController {
    constructor(oauthService = new McpOAuthService()) {
        this.oauthService = oauthService;
    }

    protectedResourceMetadata(req, res) {
        res.status(200).json(this.oauthService.getProtectedResourceMetadata(req));
    }

    authorizationServerMetadata(req, res) {
        res.status(200).json(this.oauthService.getAuthorizationServerMetadata(req));
    }

    async authorizeGet(req, res) {
        try {
            const {
                response_type: responseType,
                client_id: oauthClientId,
                redirect_uri: redirectUri,
                code_challenge: codeChallenge,
                code_challenge_method: codeChallengeMethod = 'S256',
                state = '',
                scope = 'mcp:read mcp:analytics:read mcp:services:read',
            } = req.query;

            if (responseType !== 'code') {
                throw new McpError('Only response_type=code is supported', 400, 'UNSUPPORTED_RESPONSE_TYPE');
            }
            this.oauthService.validateRedirectUri(redirectUri);

            if (req.headers.accept && req.headers.accept.includes('text/html')) {
                const params = new URLSearchParams({
                    response_type: String(responseType),
                    client_id: String(oauthClientId || ''),
                    redirect_uri: String(redirectUri || ''),
                    code_challenge: String(codeChallenge || ''),
                    code_challenge_method: String(codeChallengeMethod || 'S256'),
                    state: String(state || ''),
                    scope: String(scope || ''),
                });
                const appBase = (config.appUrl || 'http://localhost:5173').replace(/\/$/, '');
                return res.redirect(`${appBase}/mcp/oauth/authorize?${params.toString()}`);
            }

            res.status(200).json({
                oauthClientId,
                redirectUri,
                codeChallenge,
                codeChallengeMethod,
                state,
                requestedScopes: String(scope).split(/\s+/).filter(Boolean),
                instructions: 'POST to /mcp/oauth/authorize with an authenticated ObserveX JWT session to approve.',
            });
        } catch (error) {
            res.status(error.statusCode || 400).json({
                error: error.code || 'invalid_request',
                error_description: error.message,
            });
        }
    }

    async authorizePost(req, res) {
        try {
            const {
                client_id: oauthClientId,
                redirect_uri: redirectUri,
                code_challenge: codeChallenge,
                code_challenge_method: codeChallengeMethod = 'S256',
                state = '',
                scope = 'mcp:read mcp:analytics:read mcp:services:read',
                clientId = null,
            } = req.body || {};

            const requestedScopes = Array.isArray(scope)
                ? scope
                : String(scope).split(/\s+/).filter(Boolean);

            const { code } = await this.oauthService.createAuthorizationCode({
                user: req.user,
                oauthClientId,
                redirectUri,
                codeChallenge,
                codeChallengeMethod,
                requestedScopes,
                clientId,
            });

            const redirectTarget = new URL(redirectUri);
            redirectTarget.searchParams.set('code', code);
            if (state) redirectTarget.searchParams.set('state', state);

            res.status(200).json({
                code,
                state,
                redirectTo: redirectTarget.toString(),
            });
        } catch (error) {
            res.status(error.statusCode || 400).json({
                error: error.code || 'invalid_request',
                error_description: error.message,
            });
        }
    }

    async token(req, res) {
        try {
            const {
                grant_type: grantType,
                code,
                redirect_uri: redirectUri,
                code_verifier: codeVerifier,
                client_id: oauthClientId,
            } = req.body || {};

            if (grantType !== 'authorization_code') {
                throw new McpError('Only grant_type=authorization_code is supported', 400, 'UNSUPPORTED_GRANT_TYPE');
            }

            const tokenPayload = await this.oauthService.exchangeCodeForToken(
                { code, redirectUri, codeVerifier, oauthClientId },
                req
            );

            res.status(200).json(tokenPayload);
        } catch (error) {
            res.status(error.statusCode || 400).json({
                error: error.code || 'invalid_grant',
                error_description: error.message,
            });
        }
    }

    async revoke(req, res) {
        try {
            const { token } = req.body || {};
            await this.oauthService.revokeToken(token);
            res.status(200).json({ revoked: true });
        } catch (error) {
            res.status(error.statusCode || 400).json({
                error: 'invalid_request',
                error_description: error.message,
            });
        }
    }
}
