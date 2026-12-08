import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import McpToken from '../../../shared/models/McpToken.js';
import { APPLICATION_ROLES } from '../../../shared/constants/roles.js';
import AppError from '../../../shared/utils/AppError.js';
import {
    ALL_MCP_SCOPES,
    TOOL_REQUIRED_SCOPES,
    getMcpRuntimeConfig,
} from '../config/mcp.config.js';
import { hashMcpToken } from '../auth/authenticateMcp.js';

export const MCP_TOOLS_CATALOG = [
    { name: 'get_overview_stats', category: 'analytics', readOnly: true, requiredScopes: TOOL_REQUIRED_SCOPES.get_overview_stats, description: 'Retrieve overall workspace monitoring statistics.' },
    { name: 'get_traffic_trends', category: 'analytics', readOnly: true, requiredScopes: TOOL_REQUIRED_SCOPES.get_traffic_trends, description: 'Retrieve hourly traffic trends across a time range.' },
    { name: 'get_top_endpoints', category: 'analytics', readOnly: true, requiredScopes: TOOL_REQUIRED_SCOPES.get_top_endpoints, description: 'Find endpoints with the highest API traffic.' },
    { name: 'get_slowest_endpoints', category: 'analytics', readOnly: true, requiredScopes: TOOL_REQUIRED_SCOPES.get_slowest_endpoints, description: 'Find the slowest monitored endpoints by latency.' },
    { name: 'get_error_breakdown', category: 'errors', readOnly: true, requiredScopes: TOOL_REQUIRED_SCOPES.get_error_breakdown, description: 'Analyze API errors, rates, and status codes.' },
    { name: 'get_endpoint_metrics', category: 'endpoints', readOnly: true, requiredScopes: TOOL_REQUIRED_SCOPES.get_endpoint_metrics, description: 'Retrieve metrics and time series for a specific endpoint.' },
    { name: 'get_service_metrics', category: 'services', readOnly: true, requiredScopes: TOOL_REQUIRED_SCOPES.get_service_metrics, description: 'Retrieve aggregate metrics for a service.' },
    { name: 'get_recent_failures', category: 'errors', readOnly: true, requiredScopes: TOOL_REQUIRED_SCOPES.get_recent_failures, description: 'Retrieve recent failed API events (redacted).' },
    { name: 'list_services', category: 'services', readOnly: true, requiredScopes: TOOL_REQUIRED_SCOPES.list_services, description: 'List services in the authenticated workspace.' },
    { name: 'get_service_health', category: 'services', readOnly: true, requiredScopes: TOOL_REQUIRED_SCOPES.get_service_health, description: 'Retrieve factual service-level monitoring summary.' },
];

export const MCP_RESOURCES_CATALOG = [
    { uri: 'observex://workspace', description: 'Authenticated workspace metadata and scopes.' },
    { uri: 'observex://services', description: 'Monitored services and endpoint counts.' },
    { uri: 'observex://endpoints', description: 'Top monitored endpoints (last 24 hours).' },
    { uri: 'observex://monitoring/overview', description: 'Monitoring overview statistics (last 24 hours).' },
    { uri: 'observex://documentation', description: 'ObserveX MCP capabilities documentation.' },
];

export const MCP_PROMPTS_CATALOG = [
    { name: 'performance_investigation', description: 'Investigate workspace latency and slow endpoints.' },
    { name: 'error_investigation', description: 'Investigate elevated API failures and error rates.' },
    { name: 'generate_monitoring_report', description: 'Generate a workspace monitoring summary report.' },
];

export class McpManagementService {
    constructor({
        mcpTokenModel = McpToken,
        clientRepository,
        observabilityService,
        oauthService,
    }) {
        this.mcpTokenModel = mcpTokenModel;
        this.clientRepository = clientRepository;
        this.observabilityService = observabilityService;
        this.oauthService = oauthService;
    }

    async _resolveTenantScope(user) {
        if (user.role === APPLICATION_ROLES.SUPER_ADMIN) {
            const clients = await this.clientRepository.findByOwner(user.userId);
            return {
                userId: user.userId,
                clientIds: (clients || []).map((c) => c._id.toString()),
            };
        }
        return {
            userId: user.userId,
            clientIds: user.clientId ? [user.clientId.toString()] : [],
        };
    }

    _ensureCanManageTokens(user) {
        const isAdmin =
            user?.role === APPLICATION_ROLES.SUPER_ADMIN ||
            user?.role === APPLICATION_ROLES.CLIENT_ADMIN;
        if (!isAdmin) {
            throw new AppError('Insufficient permissions to manage MCP integrations', 403);
        }
    }

    async getStatus(user, req) {
        const runtime = getMcpRuntimeConfig();
        const issuer = this.oauthService.getIssuer(req);
        const tenantScope = await this._resolveTenantScope(user);
        const usage = await this.observabilityService.getUsageSummary(tenantScope, { days: 7 });

        return {
            enabled: runtime.enabled,
            transport: runtime.transport,
            authMode: runtime.authMode,
            isProduction: runtime.isProduction,
            endpointUrl: `${issuer}/mcp`,
            oauthProtectedResourceUrl: `${issuer}/.well-known/oauth-protected-resource`,
            oauthAuthorizationServerUrl: `${issuer}/.well-known/oauth-authorization-server`,
            rateLimitPerMinute: runtime.rateLimitPerMinute,
            maxDateRangeDays: runtime.maxDateRangeDays,
            toolTimeoutMs: runtime.toolTimeoutMs,
            availableScopes: ALL_MCP_SCOPES,
            capabilities: {
                tools: MCP_TOOLS_CATALOG.length,
                resources: MCP_RESOURCES_CATALOG.length,
                prompts: MCP_PROMPTS_CATALOG.length,
            },
            lastActivityAt: usage.lastActivityAt,
        };
    }

    getToolsCatalog() {
        return {
            tools: MCP_TOOLS_CATALOG,
            resources: MCP_RESOURCES_CATALOG,
            prompts: MCP_PROMPTS_CATALOG,
        };
    }

    async listTokens(user) {
        this._ensureCanManageTokens(user);
        const tenantScope = await this._resolveTenantScope(user);

        const query =
            user.role === APPLICATION_ROLES.SUPER_ADMIN
                ? { userId: user.userId }
                : { clientId: { $in: tenantScope.clientIds } };

        const docs = await this.mcpTokenModel
            .find(query)
            .sort({ createdAt: -1 })
            .limit(100)
            .lean();

        return docs.map((doc) => {
            const isExpired = doc.expiresAt ? new Date(doc.expiresAt) <= new Date() : false;
            const isRevoked = Boolean(doc.revokedAt);
            return {
                tokenId: doc.tokenId,
                name: doc.name,
                tokenPrefix: doc.tokenPrefix,
                tokenType: doc.tokenType,
                clientId: doc.clientId ? doc.clientId.toString() : null,
                scopes: doc.scopes || [],
                expiresAt: doc.expiresAt,
                revokedAt: doc.revokedAt,
                lastUsedAt: doc.lastUsedAt,
                aiClient: doc.aiClient || null,
                createdAt: doc.createdAt,
                status: isRevoked ? 'revoked' : isExpired ? 'expired' : 'active',
            };
        });
    }

    async createToken(user, { name, scopes, expiresInDays = 30, tokenType = 'dev', clientId = null } = {}) {
        this._ensureCanManageTokens(user);
        const runtime = getMcpRuntimeConfig();

        if (!name || typeof name !== 'string' || !name.trim()) {
            throw new AppError('Token name is required', 400);
        }

        if (tokenType === 'dev' && runtime.isProduction) {
            throw new AppError(
                'Development MCP tokens cannot be created in production. Use OAuth 2.1.',
                400
            );
        }

        const validTypes = ['dev', 'service'];
        if (!validTypes.includes(tokenType)) {
            throw new AppError('Invalid tokenType. Must be "dev" or "service".', 400);
        }

        const parsedDays = Math.min(Math.max(1, Number(expiresInDays) || 30), 365);
        const expiresAt = new Date(Date.now() + parsedDays * 24 * 60 * 60 * 1000);

        const requestedScopes = Array.isArray(scopes) && scopes.length > 0 ? scopes : ALL_MCP_SCOPES;
        const safeScopes = requestedScopes.filter((s) => ALL_MCP_SCOPES.includes(s));
        if (safeScopes.length === 0) {
            throw new AppError('At least one valid MCP scope is required', 400);
        }

        let targetClientId = user.clientId || null;
        if (user.role === APPLICATION_ROLES.SUPER_ADMIN && clientId) {
            const client = await this.clientRepository.findById(clientId);
            if (!client || client.createdBy.toString() !== user.userId.toString()) {
                throw new AppError('Target workspace not found or access denied', 403);
            }
            targetClientId = client._id;
        }

        const rawToken = `obx_mcp_${crypto.randomBytes(24).toString('hex')}`;
        const tokenHash = hashMcpToken(rawToken);
        const tokenId = uuidv4();
        const tokenPrefix = rawToken.slice(0, 14);

        const created = await this.mcpTokenModel.create({
            tokenId,
            tokenHash,
            tokenPrefix,
            name: name.trim(),
            tokenType,
            userId: user.userId,
            clientId: targetClientId,
            scopes: safeScopes,
            expiresAt,
        });

        return {
            token: rawToken,
            tokenRecord: {
                tokenId: created.tokenId,
                name: created.name,
                tokenPrefix: created.tokenPrefix,
                tokenType: created.tokenType,
                clientId: created.clientId ? created.clientId.toString() : null,
                scopes: created.scopes,
                expiresAt: created.expiresAt,
                createdAt: created.createdAt,
                status: 'active',
            },
        };
    }

    async revokeToken(user, tokenId) {
        this._ensureCanManageTokens(user);
        if (!tokenId) {
            throw new AppError('tokenId is required', 400);
        }

        const tenantScope = await this._resolveTenantScope(user);
        const filter =
            user.role === APPLICATION_ROLES.SUPER_ADMIN
                ? { tokenId, userId: user.userId }
                : { tokenId, clientId: { $in: tenantScope.clientIds } };

        const doc = await this.mcpTokenModel.findOne(filter);
        if (!doc) {
            throw new AppError('MCP token not found', 404);
        }

        if (!doc.revokedAt) {
            doc.revokedAt = new Date();
            await doc.save();
        }

        return {
            tokenId: doc.tokenId,
            revokedAt: doc.revokedAt,
            status: 'revoked',
        };
    }

    async getActivity(user, { limit = 50 } = {}) {
        const tenantScope = await this._resolveTenantScope(user);
        return await this.observabilityService.getRecentActivity(tenantScope, { limit });
    }

    async getUsage(user, { days = 7 } = {}) {
        const tenantScope = await this._resolveTenantScope(user);
        return await this.observabilityService.getUsageSummary(tenantScope, { days });
    }
}
