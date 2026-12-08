import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import express from 'express';
import jwt from 'jsonwebtoken';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

import config from '../../src/shared/config/index.js';
import { createMcpStreamableHandler } from '../../src/services/mcp/server/transport.js';
import { createMcpProtocolRouter } from '../../src/services/mcp/routes/mcpProtocolRoutes.js';
import { createMcpManagementRouter } from '../../src/services/mcp/routes/mcpManagementRoutes.js';
import { McpOAuthService } from '../../src/services/mcp/auth/oauthService.js';
import { McpOAuthController } from '../../src/services/mcp/auth/oauthController.js';
import { McpManagementController } from '../../src/services/mcp/controller/mcpManagementController.js';
import { McpManagementService } from '../../src/services/mcp/services/mcpManagementService.js';
import { ALL_MCP_SCOPES, MCP_SCOPES } from '../../src/services/mcp/config/mcp.config.js';
import { createResolveMcpTenant } from '../../src/services/mcp/auth/resolveMcpTenant.js';

function createTestApp({ failAnalytics = false } = {}) {
    config.mcp.enabled = true;
    config.mcp.rateLimit = 100;

    const observedTenantCalls = [];
    const recordedActivity = [];

    const clientA = { _id: '65000000000000000000000a', name: 'Acme Corp', slug: 'acme', isActive: true, createdBy: '650000000000000000000001' };
    const clientB = { _id: '65000000000000000000000b', name: 'Other Corp', slug: 'other', isActive: true, createdBy: '650000000000000000000002' };

    const analyticsService = {
        getOverallStats: async (clientIds) => {
            observedTenantCalls.push({ method: 'getOverallStats', clientIds });
            if (failAnalytics) throw new Error('postgres connection refused postgres://user:pass@db');
            return { totalHits: 1200, errorHits: 24, successHits: 1176, errorRate: 2.0, avgLatency: 45.2, uniqueServices: 2, uniqueEndpoints: 5 };
        },
        getTimeSeries: async (clientIds) => {
            observedTenantCalls.push({ method: 'getTimeSeries', clientIds });
            return [{ serviceName: 'auth', endpoint: '/login', method: 'POST', totalHits: 100, errorHits: 2, avgLatency: '30.50', minLatency: '10.00', maxLatency: '90.00', timeBucket: '2026-12-08T05:00:00.000Z' }];
        },
        getTopEndpoints: async (clientIds) => {
            observedTenantCalls.push({ method: 'getTopEndpoints', clientIds });
            return [{ serviceName: 'auth', endpoint: '/login', method: 'POST', totalHits: 500, errorHits: 5, errorRate: '1.00', avgLatency: '25.00' }];
        },
        getSlowestEndpoints: async (clientIds) => {
            observedTenantCalls.push({ method: 'getSlowestEndpoints', clientIds });
            return [{ serviceName: 'billing', endpoint: '/invoice', method: 'GET', averageLatency: 320.5, maxLatency: 900, minLatency: 80, totalHits: 40 }];
        },
        getErrorBreakdown: async (clientIds) => {
            observedTenantCalls.push({ method: 'getErrorBreakdown', clientIds });
            return { totalHits: 1200, totalErrors: 24, errorRate: 2.0, statusCodes: [{ statusCode: 500, count: 18 }], affectedEndpoints: [{ serviceName: 'billing', endpoint: '/invoice', method: 'GET', totalHits: 40, errorHits: 18, errorRate: 45.0 }] };
        },
        getEndpointMetrics: async (clientIds, opts) => {
            observedTenantCalls.push({ method: 'getEndpointMetrics', clientIds });
            return { endpoint: opts.endpoint, method: opts.method || null, totalHits: 200, errorHits: 4, errorRate: 2.0, averageLatency: 55.1, minLatency: 12, maxLatency: 210, timeSeries: [] };
        },
        getServiceMetrics: async (clientIds, opts) => {
            observedTenantCalls.push({ method: 'getServiceMetrics', clientIds });
            return { serviceName: opts.serviceName, totalHits: 600, errorHits: 10, successHits: 590, errorRate: 1.67, averageLatency: 40.2, minLatency: 8, maxLatency: 180, endpointCount: 3 };
        },
        getServicesWithMetadata: async (clientIds) => {
            observedTenantCalls.push({ method: 'getServicesWithMetadata', clientIds });
            return [{ serviceName: 'auth', endpointCount: 3, totalHits: 600, errorHits: 10, lastSeen: '2026-12-08T05:00:00.000Z' }];
        },
        getRecentFailures: async (clientIds) => {
            observedTenantCalls.push({ method: 'getRecentFailures', clientIds });
            return [{ eventId: 'evt-1', timestamp: '2026-12-08T05:10:00.000Z', serviceName: 'billing', endpoint: '/invoice', method: 'GET', statusCode: 500, latencyMs: 420 }];
        },
    };

    const observabilityService = {
        recordActivity: async (entry) => recordedActivity.push(entry),
        getRecentActivity: async () => recordedActivity,
        getUsageSummary: async () => ({ totalCalls: recordedActivity.length, failedCalls: 0, avgDurationMs: 5, lastActivityAt: null, topTools: [] }),
    };

    const oauthCodeStore = new Map();
    const oauthService = new McpOAuthService({
        oauthCodeModel: {
            create: async (doc) => oauthCodeStore.set(doc.codeHash, { ...doc, save: async () => {} }),
            findOne: async ({ codeHash }) => oauthCodeStore.get(codeHash) || null,
        },
        mcpTokenModel: { updateOne: async () => ({}) },
    });
    const oauthController = new McpOAuthController(oauthService);

    const resolveMcpTenant = createResolveMcpTenant({
        clientRepository: {
            findById: async (id) => (id === clientA._id ? clientA : id === clientB._id ? clientB : null),
            findByOwner: async () => [clientA],
        },
        clientService: {
            canUserAccessClient: async (u, c) => c.createdBy === u.userId,
        },
    });

    const authenticateMcp = async (req) => {
        const auth = req.headers.authorization || '';
        const token = auth.replace(/^Bearer\s+/i, '').trim();
        if (token === 'admin-a-token') {
            return Object.freeze({
                authMethod: 'dev_token',
                tokenId: 'tok-a',
                userId: '650000000000000000000011',
                username: 'admin-a',
                email: 'a@acme.com',
                role: 'client_admin',
                userClientId: clientA._id,
                tokenClientId: null,
                scopes: ALL_MCP_SCOPES,
                aiClient: 'test-inspector',
            });
        }
        if (token === 'viewer-a-token') {
            return Object.freeze({
                authMethod: 'dev_token',
                tokenId: 'tok-v',
                userId: '650000000000000000000012',
                username: 'viewer-a',
                email: 'v@acme.com',
                role: 'client_viewer',
                userClientId: clientA._id,
                tokenClientId: null,
                scopes: [MCP_SCOPES.READ, MCP_SCOPES.ANALYTICS_READ, MCP_SCOPES.SERVICES_READ],
                aiClient: 'test-inspector',
            });
        }
        // Try OAuth JWT
        const decoded = jwt.verify(token, config.jwt.secret, { audience: 'observex-mcp' });
        return Object.freeze({
            authMethod: 'oauth2.1',
            tokenId: decoded.jti,
            userId: decoded.sub,
            username: 'oauth-user',
            email: 'oauth@acme.com',
            role: 'client_admin',
            userClientId: decoded.clientId,
            tokenClientId: decoded.clientId,
            scopes: decoded.scopes,
            aiClient: 'oauth-client',
        });
    };

    const mcpHandler = createMcpStreamableHandler({
        authenticateMcp,
        resolveMcpTenant,
        analyticsService,
        clientService: {},
        observabilityService,
        oauthService,
    });

    const mcpManagementService = new McpManagementService({
        clientRepository: { findByOwner: async () => [clientA] },
        observabilityService,
        oauthService,
    });
    const mcpManagementController = new McpManagementController(mcpManagementService);

    const app = express();
    app.use(express.json());
    app.use('/api/integrations/mcp', createMcpManagementRouter(mcpManagementController));
    app.use('/', createMcpProtocolRouter({ mcpHandler, oauthController, observabilityService }));

    return { app, observedTenantCalls, recordedActivity, clientA, clientB };
}

test('MCP Integration: handshake, discovery (10 tools, 5 resources, 3 prompts), tool calls, and tenant isolation', async () => {
    const { app, observedTenantCalls, clientA, clientB } = createTestApp();
    const server = app.listen(0);
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
        const transport = new StreamableHTTPClientTransport(new URL(`${baseUrl}/mcp`), {
            requestInit: {
                headers: { Authorization: 'Bearer admin-a-token' },
            },
        });
        const client = new Client({ name: 'inspector-test', version: '1.0.0' });
        await client.connect(transport);

        const toolsRes = await client.listTools();
        assert.equal(toolsRes.tools.length, 10);

        const resourcesRes = await client.listResources();
        assert.equal(resourcesRes.resources.length, 5);

        const promptsRes = await client.listPrompts();
        assert.equal(promptsRes.prompts.length, 3);

        // Invoke tools & verify caller cannot override clientId
        const overview = await client.callTool({
            name: 'get_overview_stats',
            arguments: { clientId: clientB._id },
        });
        assert.equal(overview.isError, undefined);
        const parsedOverview = JSON.parse(overview.content[0].text);
        assert.equal(parsedOverview.data.totalHits, 1200);
        assert.deepEqual(observedTenantCalls.at(-1).clientIds, [clientA._id]);

        // Invoke remaining tools
        await client.callTool({ name: 'get_traffic_trends', arguments: {} });
        await client.callTool({ name: 'get_top_endpoints', arguments: { limit: 5 } });
        await client.callTool({ name: 'get_slowest_endpoints', arguments: { limit: 5 } });
        await client.callTool({ name: 'get_error_breakdown', arguments: {} });
        await client.callTool({ name: 'get_endpoint_metrics', arguments: { endpoint: '/login' } });
        await client.callTool({ name: 'get_service_metrics', arguments: { serviceName: 'auth' } });
        await client.callTool({ name: 'list_services', arguments: {} });
        const health = await client.callTool({ name: 'get_service_health', arguments: { serviceName: 'auth' } });
        assert.equal(JSON.parse(health.content[0].text).data.healthThresholdsConfigured, false);

        const failures = await client.callTool({ name: 'get_recent_failures', arguments: { limit: 10 } });
        const parsedFailures = JSON.parse(failures.content[0].text);
        assert.equal(parsedFailures.data.failures[0].ip, undefined);
        assert.equal(parsedFailures.data.failures[0].apiKeyId, undefined);

        // Read resource & prompt
        const wsRes = await client.readResource({ uri: 'observex://workspace' });
        assert.ok(wsRes.contents[0].text.includes('Acme Corp'));

        const promptRes = await client.getPrompt({ name: 'performance_investigation', arguments: {} });
        assert.equal(promptRes.messages.length, 1);

        await client.close();
    } finally {
        server.close();
    }
});

test('MCP Security: viewer restrictions, unauthenticated rejection, DB error sanitization, and OAuth PKCE flow', async () => {
    const { app, clientA } = createTestApp({ failAnalytics: false });
    const server = app.listen(0);
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
        // 1. Unauthenticated /mcp -> 401 with WWW-Authenticate
        const unauthRes = await fetch(`${baseUrl}/mcp`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ jsonrpc: '2.0', method: 'initialize', id: 1 }),
        });
        assert.equal(unauthRes.status, 401);
        assert.ok(unauthRes.headers.get('www-authenticate')?.includes('oauth-protected-resource'));

        // 2. client_viewer blocked from get_recent_failures and management token creation
        const viewerTransport = new StreamableHTTPClientTransport(new URL(`${baseUrl}/mcp`), {
            requestInit: { headers: { Authorization: 'Bearer viewer-a-token' } },
        });
        const viewerClient = new Client({ name: 'viewer-test', version: '1.0.0' });
        await viewerClient.connect(viewerTransport);

        const failAttempt = await viewerClient.callTool({ name: 'get_recent_failures', arguments: {} });
        assert.equal(failAttempt.isError, true);
        assert.ok(failAttempt.content[0].text.includes('INSUFFICIENT_SCOPE'));
        await viewerClient.close();

        const viewerJwt = jwt.sign(
            { userId: '650000000000000000000012', role: 'client_viewer', clientId: clientA._id },
            config.jwt.secret
        );
        const tokenCreateRes = await fetch(`${baseUrl}/api/integrations/mcp/tokens`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${viewerJwt}` },
            body: JSON.stringify({ name: 'hack' }),
        });
        assert.equal(tokenCreateRes.status, 403);

        // 3. OAuth 2.1 Discovery + PKCE Flow
        const metaRes = await fetch(`${baseUrl}/.well-known/oauth-authorization-server`);
        assert.equal(metaRes.status, 200);
        const meta = await metaRes.json();
        assert.ok(meta.code_challenge_methods_supported.includes('S256'));

        const verifier = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
        const challenge = crypto
            .createHash('sha256')
            .update(verifier)
            .digest('base64')
            .replace(/\+/g, '-')
            .replace(/\//g, '_')
            .replace(/=+$/, '');

        const adminJwt = jwt.sign(
            { userId: '650000000000000000000011', role: 'client_admin', clientId: clientA._id },
            config.jwt.secret
        );
        const authzRes = await fetch(`${baseUrl}/mcp/oauth/authorize`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminJwt}` },
            body: JSON.stringify({
                client_id: 'cursor-cli',
                redirect_uri: 'http://127.0.0.1:9999/callback',
                code_challenge: challenge,
                code_challenge_method: 'S256',
                state: 'xyz',
            }),
        });
        assert.equal(authzRes.status, 200);
        const { code } = await authzRes.json();

        const tokenRes = await fetch(`${baseUrl}/mcp/oauth/token`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                grant_type: 'authorization_code',
                code,
                redirect_uri: 'http://127.0.0.1:9999/callback',
                code_verifier: verifier,
                client_id: 'cursor-cli',
            }),
        });
        assert.equal(tokenRes.status, 200);
        const { access_token } = await tokenRes.json();
        assert.ok(access_token);
    } finally {
        server.close();
    }
});

test('MCP Error Sanitization: DB failure never leaks credentials', async () => {
    const { app } = createTestApp({ failAnalytics: true });
    const server = app.listen(0);
    const { port } = server.address();
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
        const transport = new StreamableHTTPClientTransport(new URL(`${baseUrl}/mcp`), {
            requestInit: { headers: { Authorization: 'Bearer admin-a-token' } },
        });
        const client = new Client({ name: 'err-test', version: '1.0.0' });
        await client.connect(transport);

        const res = await client.callTool({ name: 'get_overview_stats', arguments: {} });
        assert.equal(res.isError, true);
        assert.ok(!res.content[0].text.includes('postgres://'));
        assert.ok(res.content[0].text.includes('INTERNAL_ERROR'));

        await client.close();
    } finally {
        server.close();
    }
});
