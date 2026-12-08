import { authorizeMcpCapability } from '../auth/authorizeMcpTool.js';
import { withToolTimeout } from '../utils/errors.js';
import { formatToolSuccess, formatToolError } from '../utils/formatResponse.js';
import { getMcpRuntimeConfig } from '../config/mcp.config.js';

/**
 * Shared execution wrapper for all MCP tools.
 * Enforces RBAC/scopes, timeout bounds, observability logging, and safe error formatting.
 */
export async function executeMcpTool(toolName, context, handler) {
    const startTime = Date.now();
    const runtime = getMcpRuntimeConfig();

    try {
        authorizeMcpCapability(context.auth, { type: 'tool', name: toolName });

        const data = await withToolTimeout(
            handler(),
            runtime.toolTimeoutMs,
            toolName
        );

        const durationMs = Date.now() - startTime;
        if (context.observabilityService) {
            await context.observabilityService.recordActivity({
                correlationId: context.correlationId,
                userId: context.auth.userId,
                clientId: context.tenant.clientId,
                tokenId: context.auth.tokenId,
                aiClient: context.auth.aiClient,
                actionType: 'tool',
                targetName: toolName,
                status: 'success',
                durationMs,
            });
        }

        return formatToolSuccess(data);
    } catch (error) {
        const durationMs = Date.now() - startTime;
        const status =
            error?.code === 'INSUFFICIENT_SCOPE' || error?.code === 'FORBIDDEN_ROLE' || error?.statusCode === 401 || error?.statusCode === 403
                ? 'unauthorized'
                : 'error';

        if (context.observabilityService) {
            await context.observabilityService.recordActivity({
                correlationId: context.correlationId,
                userId: context.auth?.userId || null,
                clientId: context.tenant?.clientId || null,
                tokenId: context.auth?.tokenId || null,
                aiClient: context.auth?.aiClient || 'unknown',
                actionType: 'tool',
                targetName: toolName,
                status,
                durationMs,
                errorCode: error?.code || 'INTERNAL_ERROR',
            });
        }

        return formatToolError(error);
    }
}
