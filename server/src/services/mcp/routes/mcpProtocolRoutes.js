import express from 'express';
import authenticate from '../../../shared/middlewares/authenticate.js';
import { createMcpRateLimiter, validateMcpOrigin } from '../utils/rateLimiter.js';

export function createMcpProtocolRouter({
    mcpHandler,
    oauthController,
    observabilityService,
}) {
    const router = express.Router();

    const rateLimiter = createMcpRateLimiter(async (req) => {
        if (observabilityService) {
            await observabilityService.recordActivity({
                correlationId: req.headers['x-correlation-id'] || 'rate-limited',
                userId: req.mcpAuth?.userId || null,
                clientId: req.mcpAuth?.userClientId || null,
                tokenId: req.mcpAuth?.tokenId || null,
                actionType: 'protocol',
                targetName: 'mcp_rate_limit',
                status: 'rate_limited',
                durationMs: 0,
                errorCode: 'RATE_LIMITED',
            });
        }
    });

    // OAuth 2.1 Discovery Metadata (RFC 9728 / RFC 8414)
    router.get('/.well-known/oauth-protected-resource', (req, res) =>
        oauthController.protectedResourceMetadata(req, res)
    );
    router.get('/.well-known/oauth-authorization-server', (req, res) =>
        oauthController.authorizationServerMetadata(req, res)
    );

    // OAuth 2.1 Endpoints
    router.get('/mcp/oauth/authorize', (req, res) => oauthController.authorizeGet(req, res));
    router.post('/mcp/oauth/authorize', authenticate, (req, res) => oauthController.authorizePost(req, res));
    router.post('/mcp/oauth/token', (req, res) => oauthController.token(req, res));
    router.post('/mcp/oauth/revoke', (req, res) => oauthController.revoke(req, res));

    // Primary MCP Streamable HTTP Endpoint
    router.all('/mcp', validateMcpOrigin, rateLimiter, mcpHandler);

    return router;
}
