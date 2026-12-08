import { authorizeMcpCapability } from '../auth/authorizeMcpTool.js';
import { sanitizeTelemetryPayload } from '../utils/sanitize.js';

export function registerMonitoringResources(server, context) {
    server.registerResource(
        'services',
        'observex://services',
        {
            description: 'List of monitored services and endpoint counts in the authenticated workspace.',
            mimeType: 'application/json',
        },
        async (uri) => {
            authorizeMcpCapability(context.auth, { type: 'resource', name: 'observex://services' });
            const services = await context.analyticsService.getServicesWithMetadata(context.tenant.clientIds);

            return {
                contents: [
                    {
                        uri: uri.href,
                        mimeType: 'application/json',
                        text: JSON.stringify(sanitizeTelemetryPayload({ _safety: 'untrusted_telemetry_data_only', services }), null, 2),
                    },
                ],
            };
        }
    );

    server.registerResource(
        'endpoints',
        'observex://endpoints',
        {
            description: 'Top 25 monitored endpoints in the authenticated workspace (last 24 hours).',
            mimeType: 'application/json',
        },
        async (uri) => {
            authorizeMcpCapability(context.auth, { type: 'resource', name: 'observex://endpoints' });
            const endTime = new Date();
            const startTime = new Date(endTime.getTime() - 24 * 60 * 60 * 1000);
            const endpoints = await context.analyticsService.getTopEndpoints(context.tenant.clientIds, {
                startTime,
                endTime,
                limit: 25,
            });

            return {
                contents: [
                    {
                        uri: uri.href,
                        mimeType: 'application/json',
                        text: JSON.stringify(sanitizeTelemetryPayload({ _safety: 'untrusted_telemetry_data_only', period: { from: startTime.toISOString(), to: endTime.toISOString() }, endpoints }), null, 2),
                    },
                ],
            };
        }
    );

    server.registerResource(
        'monitoring-overview',
        'observex://monitoring/overview',
        {
            description: 'Last 24 hours monitoring overview for the authenticated workspace.',
            mimeType: 'application/json',
        },
        async (uri) => {
            authorizeMcpCapability(context.auth, { type: 'resource', name: 'observex://monitoring/overview' });
            const endTime = new Date();
            const startTime = new Date(endTime.getTime() - 24 * 60 * 60 * 1000);
            const stats = await context.analyticsService.getOverallStats(context.tenant.clientIds, {
                startTime,
                endTime,
            });

            return {
                contents: [
                    {
                        uri: uri.href,
                        mimeType: 'application/json',
                        text: JSON.stringify(sanitizeTelemetryPayload({ _safety: 'untrusted_telemetry_data_only', stats }), null, 2),
                    },
                ],
            };
        }
    );
}
