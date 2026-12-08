import { APPLICATION_ROLES } from '../../../shared/constants/roles.js';
import {
    MCP_SCOPES,
    TOOL_REQUIRED_SCOPES,
    RESOURCE_REQUIRED_SCOPES,
} from '../config/mcp.config.js';
import { McpError } from '../utils/errors.js';

/**
 * Authorize an MCP tool or resource access against RBAC and token scopes.
 */
export function authorizeMcpCapability(authContext, { type = 'tool', name }) {
    if (!authContext || !authContext.role) {
        throw new McpError('Unauthorized MCP context', 401, 'UNAUTHORIZED');
    }

    const requiredScopes =
        type === 'resource'
            ? (RESOURCE_REQUIRED_SCOPES[name] || [MCP_SCOPES.READ])
            : (TOOL_REQUIRED_SCOPES[name] || [MCP_SCOPES.READ]);

    const grantedScopes = new Set(authContext.scopes || []);

    // mcp:read is a baseline read scope; specific scopes must also be satisfied unless super/admin holds them
    const hasRequiredScope = requiredScopes.every((scope) => grantedScopes.has(scope));
    if (!hasRequiredScope) {
        throw new McpError(
            `Insufficient token scope for ${type} "${name}". Required: ${requiredScopes.join(', ')}`,
            403,
            'INSUFFICIENT_SCOPE'
        );
    }

    // RBAC restriction: client_viewer cannot query raw failure events by default policy
    if (
        type === 'tool' &&
        name === 'get_recent_failures' &&
        authContext.role === APPLICATION_ROLES.CLIENT_VIEWER
    ) {
        throw new McpError(
            'Role "client_viewer" is restricted from accessing raw failure events.',
            403,
            'FORBIDDEN_ROLE'
        );
    }

    return true;
}
