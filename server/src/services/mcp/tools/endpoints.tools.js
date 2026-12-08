import { endpointMetricsInputSchema } from '../schemas/analytics.schema.js';
import { validateMcpTimeRange } from '../utils/timeRange.js';
import { getMcpRuntimeConfig } from '../config/mcp.config.js';
import { executeMcpTool } from './executeTool.js';

export function registerEndpointTools(server, context) {
    const runtime = getMcpRuntimeConfig();

    server.registerTool(
        'get_endpoint_metrics',
        {
            description: 'Retrieve detailed metrics (hits, errors, error rate, avg/min/max latency, and hourly time series) for a specific endpoint.',
            inputSchema: endpointMetricsInputSchema,
        },
        async ({ endpoint, method, serviceName, from, to } = {}) =>
            executeMcpTool('get_endpoint_metrics', context, async () => {
                const { startTime, endTime, period } = validateMcpTimeRange(from, to, runtime.maxDateRangeDays);
                const metrics = await context.analyticsService.getEndpointMetrics(context.tenant.clientIds, {
                    endpoint,
                    method,
                    serviceName,
                    startTime,
                    endTime,
                });

                return {
                    period,
                    ...metrics,
                };
            })
    );
}
