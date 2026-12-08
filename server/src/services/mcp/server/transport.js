import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { v4 as uuidv4 } from 'uuid';
import logger from '../../../shared/config/logger.js';
import { createMcpServer } from './createMcpServer.js';
import { getMcpRuntimeConfig } from '../config/mcp.config.js';

/**
 * Create Express handler for MCP Streamable HTTP endpoint (POST /mcp).
 * Uses stateless per-request server/transport instances so auth & tenant context
 * can never leak across concurrent requests.
 */
export function createMcpStreamableHandler({
    authenticateMcp,
    resolveMcpTenant,
    analyticsService,
    clientService,
    observabilityService,
    oauthService,
}) {
    return async function handleMcpRequest(req, res) {
        const runtime = getMcpRuntimeConfig();
        if (!runtime.enabled) {
            return res.status(503).json({
                jsonrpc: '2.0',
                error: {
                    code: -32000,
                    message: 'ObserveX MCP integration is currently disabled (MCP_ENABLED=false).',
                },
                id: null,
            });
        }

        if (req.method !== 'POST') {
            res.set('Allow', 'POST');
            return res.status(405).json({
                jsonrpc: '2.0',
                error: {
                    code: -32000,
                    message: 'Method not allowed. Use POST /mcp for Streamable HTTP requests.',
                },
                id: null,
            });
        }

        const correlationId = (req.headers['x-correlation-id'] || uuidv4()).toString();
        res.set('X-Correlation-Id', correlationId);

        let auth;
        let tenant;
        try {
            auth = await authenticateMcp(req);
            tenant = await resolveMcpTenant(auth);
            req.mcpAuth = auth;
        } catch (error) {
            const issuer = oauthService.getIssuer(req);
            res.set(
                'WWW-Authenticate',
                `Bearer resource_metadata="${issuer}/.well-known/oauth-protected-resource"`
            );

            if (observabilityService) {
                await observabilityService.recordActivity({
                    correlationId,
                    userId: auth?.userId || null,
                    clientId: tenant?.clientId || null,
                    tokenId: auth?.tokenId || null,
                    aiClient: (req.headers['x-mcp-client'] || req.headers['user-agent'] || 'unknown')
                        .toString()
                        .slice(0, 100),
                    actionType: 'auth',
                    targetName: 'mcp_authenticate',
                    status: 'unauthorized',
                    durationMs: 0,
                    errorCode: error?.code || 'UNAUTHORIZED',
                });
            }

            return res.status(error.statusCode || 401).json({
                jsonrpc: '2.0',
                error: {
                    code: -32001,
                    message: error.message || 'Unauthorized',
                },
                id: null,
            });
        }

        const context = Object.freeze({
            correlationId,
            auth,
            tenant,
            analyticsService,
            clientService,
            observabilityService,
        });

        const server = createMcpServer(context);
        const transport = new StreamableHTTPServerTransport({
            sessionIdGenerator: undefined,
            enableJsonResponse: true,
        });

        res.on('close', () => {
            transport.close().catch(() => {});
            server.close().catch(() => {});
        });

        try {
            await server.connect(transport);
            await transport.handleRequest(req, res, req.body);
        } catch (error) {
            logger.error('[MCP] Streamable HTTP transport error', {
                correlationId,
                error: error.message,
            });
            if (!res.headersSent) {
                res.status(500).json({
                    jsonrpc: '2.0',
                    error: {
                        code: -32603,
                        message: 'Internal MCP transport error',
                    },
                    id: null,
                });
            }
        }
    };
}
