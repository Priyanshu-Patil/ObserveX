import {
    errorBreakdownInputSchema,
    recentFailuresInputSchema,
} from '../schemas/analytics.schema.js';
import { validateMcpTimeRange } from '../utils/timeRange.js';
import { getMcpRuntimeConfig } from '../config/mcp.config.js';
import { executeMcpTool } from './executeTool.js';

export function registerErrorTools(server, context) {
    const runtime = getMcpRuntimeConfig();

    server.registerTool(
        'get_error_breakdown',
        {
            description: 'Analyze API errors, error rates, affected endpoints, and HTTP status code breakdown.',
            inputSchema: errorBreakdownInputSchema,
        },
        async ({ from, to, serviceName, endpoint } = {}) =>
            executeMcpTool('get_error_breakdown', context, async () => {
                const { startTime, endTime, period } = validateMcpTimeRange(from, to, runtime.maxDateRangeDays);
                const breakdown = await context.analyticsService.getErrorBreakdown(context.tenant.clientIds, {
                    startTime,
                    endTime,
                    serviceName,
                    endpoint,
                });

                return {
                    period,
                    totalHits: breakdown.totalHits,
                    errorCount: breakdown.totalErrors,
                    errorRate: breakdown.errorRate,
                    statusCodeBreakdown: breakdown.statusCodes,
                    affectedEndpoints: breakdown.affectedEndpoints,
                };
            })
    );

    server.registerTool(
        'get_recent_failures',
        {
            description: 'Retrieve recent failed API events (statusCode >= 400) with sensitive fields redacted.',
            inputSchema: recentFailuresInputSchema,
        },
        async ({ from, to, serviceName, endpoint, limit = 20 } = {}) =>
            executeMcpTool('get_recent_failures', context, async () => {
                const { startTime, endTime, period } = validateMcpTimeRange(from, to, runtime.maxDateRangeDays);
                const failures = await context.analyticsService.getRecentFailures(context.tenant.clientIds, {
                    startTime,
                    endTime,
                    serviceName,
                    endpoint,
                    limit,
                });

                return {
                    period,
                    count: failures.length,
                    failures: failures.map((f) => ({
                        eventId: f.eventId,
                        timestamp: f.timestamp,
                        serviceName: f.serviceName,
                        endpoint: f.endpoint,
                        method: f.method,
                        statusCode: f.statusCode,
                        latencyMs: f.latencyMs,
                    })),
                };
            })
    );
}
