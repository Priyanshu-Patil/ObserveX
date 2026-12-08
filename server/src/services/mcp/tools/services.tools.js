import {
    serviceMetricsInputSchema,
    listServicesInputSchema,
    serviceHealthInputSchema,
} from '../schemas/analytics.schema.js';
import { validateMcpTimeRange } from '../utils/timeRange.js';
import { getMcpRuntimeConfig } from '../config/mcp.config.js';
import { executeMcpTool } from './executeTool.js';

export function registerServiceTools(server, context) {
    const runtime = getMcpRuntimeConfig();

    server.registerTool(
        'get_service_metrics',
        {
            description: 'Retrieve aggregate monitoring metrics (traffic, errors, latency, endpoint count) for a specific service.',
            inputSchema: serviceMetricsInputSchema,
        },
        async ({ serviceName, from, to } = {}) =>
            executeMcpTool('get_service_metrics', context, async () => {
                const { startTime, endTime, period } = validateMcpTimeRange(from, to, runtime.maxDateRangeDays);
                const metrics = await context.analyticsService.getServiceMetrics(context.tenant.clientIds, {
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

    server.registerTool(
        'list_services',
        {
            description: 'List monitored services belonging to the authenticated workspace with endpoint counts.',
            inputSchema: listServicesInputSchema,
        },
        async () =>
            executeMcpTool('list_services', context, async () => {
                const services = await context.analyticsService.getServicesWithMetadata(context.tenant.clientIds);
                return {
                    count: services.length,
                    services,
                };
            })
    );

    server.registerTool(
        'get_service_health',
        {
            description: 'Retrieve factual service-level monitoring indicators (traffic, error rate, latency, monitored endpoint count). Does not fabricate arbitrary health thresholds.',
            inputSchema: serviceHealthInputSchema,
        },
        async ({ serviceName, from, to } = {}) =>
            executeMcpTool('get_service_health', context, async () => {
                const { startTime, endTime, period } = validateMcpTimeRange(from, to, runtime.maxDateRangeDays);
                const metrics = await context.analyticsService.getServiceMetrics(context.tenant.clientIds, {
                    serviceName,
                    startTime,
                    endTime,
                });

                return {
                    serviceName,
                    period,
                    traffic: metrics?.totalHits ?? null,
                    errorHits: metrics?.errorHits ?? null,
                    errorRate: metrics?.errorRate ?? null,
                    averageLatency: metrics?.averageLatency ?? null,
                    minLatency: metrics?.minLatency ?? null,
                    maxLatency: metrics?.maxLatency ?? null,
                    monitoredEndpointCount: metrics?.endpointCount ?? null,
                    healthThresholdsConfigured: false,
                    note: 'Factual metrics returned; ObserveX does not currently store custom per-service health thresholds.',
                };
            })
    );
}
