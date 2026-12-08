import config from '../../../shared/config/index.js';
import { APPLICATION_ROLES } from '../../../shared/constants/roles.js';

export const MCP_SCOPES = {
    READ: 'mcp:read',
    ANALYTICS_READ: 'mcp:analytics:read',
    SERVICES_READ: 'mcp:services:read',
    FAILURES_READ: 'mcp:failures:read',
};

export const ALL_MCP_SCOPES = Object.values(MCP_SCOPES);

export const DEFAULT_MCP_SCOPES_BY_ROLE = {
    [APPLICATION_ROLES.SUPER_ADMIN]: ALL_MCP_SCOPES,
    [APPLICATION_ROLES.CLIENT_ADMIN]: ALL_MCP_SCOPES,
    [APPLICATION_ROLES.CLIENT_VIEWER]: [
        MCP_SCOPES.READ,
        MCP_SCOPES.ANALYTICS_READ,
        MCP_SCOPES.SERVICES_READ,
    ],
};

export const TOOL_REQUIRED_SCOPES = {
    get_overview_stats: [MCP_SCOPES.ANALYTICS_READ],
    get_traffic_trends: [MCP_SCOPES.ANALYTICS_READ],
    get_top_endpoints: [MCP_SCOPES.ANALYTICS_READ],
    get_slowest_endpoints: [MCP_SCOPES.ANALYTICS_READ],
    get_error_breakdown: [MCP_SCOPES.ANALYTICS_READ],
    get_endpoint_metrics: [MCP_SCOPES.ANALYTICS_READ],
    get_service_metrics: [MCP_SCOPES.SERVICES_READ],
    list_services: [MCP_SCOPES.SERVICES_READ],
    get_service_health: [MCP_SCOPES.SERVICES_READ],
    get_recent_failures: [MCP_SCOPES.FAILURES_READ],
};

export const RESOURCE_REQUIRED_SCOPES = {
    'observex://workspace': [MCP_SCOPES.READ],
    'observex://services': [MCP_SCOPES.SERVICES_READ],
    'observex://endpoints': [MCP_SCOPES.ANALYTICS_READ],
    'observex://monitoring/overview': [MCP_SCOPES.ANALYTICS_READ],
    'observex://documentation': [MCP_SCOPES.READ],
};

export function getMcpRuntimeConfig() {
    return {
        enabled: config.mcp?.enabled ?? false,
        transport: config.mcp?.transport || 'streamable-http',
        publicUrl: config.mcp?.publicUrl || '',
        authMode: config.isProduction ? 'oauth' : (config.mcp?.authMode || 'hybrid'),
        rateLimitPerMinute: config.mcp?.rateLimit || 60,
        maxDateRangeDays: config.mcp?.maxDateRangeDays || 90,
        toolTimeoutMs: config.mcp?.toolTimeoutMs || 15000,
        allowedOrigins: config.mcp?.allowedOrigins || [],
        isProduction: config.isProduction,
    };
}
