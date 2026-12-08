import {
    overviewStatsInputSchema,
    trafficTrendsInputSchema,
    topEndpointsInputSchema,
    slowestEndpointsInputSchema,
} from '../schemas/analytics.schema.js';
import { validateMcpTimeRange } from '../utils/timeRange.js';
import { getMcpRuntimeConfig } from '../config/mcp.config.js';
import { executeMcpTool } from './executeTool.js';

export function registerAnalyticsTools(server, context) {
    const runtime = getMcpRuntimeConfig();

    server.registerTool(
        'get_overview_stats',
        {
            description: 'Retrieve overall workspace API monitoring statistics (hits, errors, error rate, average latency, service/endpoint counts).',
            inputSchema: overviewStatsInputSchema,
        },
        async ({ from, to } = {}) =>
            executeMcpTool('get_overview_stats', context, async () => {
                const { startTime, endTime, period } = validateMcpTimeRange(from, to, runtime.maxDateRangeDays);
                const stats = await context.analyticsService.getOverallStats(context.tenant.clientIds, {
                    startTime,
                    endTime,
                });

                return {
                    totalHits: stats.totalHits ?? null,
                    errorHits: stats.errorHits ?? null,
                    successfulHits: stats.successHits ?? null,
                    errorRate: stats.errorRate ?? null,
                    averageLatency: stats.avgLatency ?? null,
                    availableServiceCount: stats.uniqueServices ?? null,
                    uniqueEndpoints: stats.uniqueEndpoints ?? null,
                    period,
                };
            })
    );

    server.registerTool(
        'get_traffic_trends',
        {
            description: 'Retrieve hourly traffic trends (hits, errors, latency) across a specified time range.',
            inputSchema: trafficTrendsInputSchema,
        },
        async ({ from, to, serviceName, endpoint, interval = '1h' } = {}) =>
            executeMcpTool('get_traffic_trends', context, async () => {
                const { startTime, endTime, period } = validateMcpTimeRange(from, to, runtime.maxDateRangeDays);
                const rows = await context.analyticsService.getTimeSeries(context.tenant.clientIds, {
                    startTime,
                    endTime,
                    serviceName,
                    endpoint,
                    limit: 200,
                });

                // Aggregate by timeBucket for clean trend output
                const bucketMap = new Map();
                for (const row of rows) {
                    const key = new Date(row.timeBucket).toISOString();
                    const existing = bucketMap.get(key) || {
                        timestamp: key,
                        hitCount: 0,
                        errorCount: 0,
                        weightedLatencySum: 0,
                    };
                    const hits = Number(row.totalHits) || 0;
                    const errors = Number(row.errorHits) || 0;
                    const avgLat = Number(row.avgLatency) || 0;

                    existing.hitCount += hits;
                    existing.errorCount += errors;
                    existing.weightedLatencySum += avgLat * hits;
                    bucketMap.set(key, existing);
                }

                const buckets = Array.from(bucketMap.values())
                    .sort((a, b) => a.timestamp.localeCompare(b.timestamp))
                    .map((b) => ({
                        timestamp: b.timestamp,
                        hitCount: b.hitCount,
                        errorCount: b.errorCount,
                        errorRate: b.hitCount > 0 ? parseFloat(((b.errorCount / b.hitCount) * 100).toFixed(2)) : 0,
                        averageLatency: b.hitCount > 0 ? parseFloat((b.weightedLatencySum / b.hitCount).toFixed(2)) : null,
                    }));

                return {
                    interval,
                    period,
                    filters: {
                        serviceName: serviceName || null,
                        endpoint: endpoint || null,
                    },
                    buckets,
                };
            })
    );

    server.registerTool(
        'get_top_endpoints',
        {
            description: 'Find monitored endpoints with the highest API traffic in the workspace.',
            inputSchema: topEndpointsInputSchema,
        },
        async ({ from, to, limit = 10, serviceName } = {}) =>
            executeMcpTool('get_top_endpoints', context, async () => {
                const { startTime, endTime, period } = validateMcpTimeRange(from, to, runtime.maxDateRangeDays);
                const endpoints = await context.analyticsService.getTopEndpoints(context.tenant.clientIds, {
                    startTime,
                    endTime,
                    limit,
                    serviceName,
                });

                return {
                    period,
                    endpoints: endpoints.map((ep) => ({
                        endpoint: ep.endpoint,
                        method: ep.method,
                        serviceName: ep.serviceName,
                        totalHits: ep.totalHits,
                        errorHits: ep.errorHits,
                        errorRate: ep.errorRate != null ? Number(ep.errorRate) : null,
                        averageLatency: ep.avgLatency != null ? Number(ep.avgLatency) : null,
                    })),
                };
            })
    );

    server.registerTool(
        'get_slowest_endpoints',
        {
            description: 'Find the slowest monitored endpoints ordered by average response latency.',
            inputSchema: slowestEndpointsInputSchema,
        },
        async ({ from, to, limit = 10, serviceName } = {}) =>
            executeMcpTool('get_slowest_endpoints', context, async () => {
                const { startTime, endTime, period } = validateMcpTimeRange(from, to, runtime.maxDateRangeDays);
                const endpoints = await context.analyticsService.getSlowestEndpoints(context.tenant.clientIds, {
                    startTime,
                    endTime,
                    limit,
                    serviceName,
                });

                return {
                    period,
                    endpoints: endpoints.map((ep) => ({
                        endpoint: ep.endpoint,
                        method: ep.method,
                        serviceName: ep.serviceName,
                        averageLatency: ep.averageLatency,
                        maxLatency: ep.maxLatency,
                        minLatency: ep.minLatency,
                        totalHits: ep.totalHits,
                    })),
                };
            })
    );
}
