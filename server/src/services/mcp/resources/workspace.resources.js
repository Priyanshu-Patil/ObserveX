import { authorizeMcpCapability } from '../auth/authorizeMcpTool.js';
import { sanitizeTelemetryPayload } from '../utils/sanitize.js';

export function registerWorkspaceResources(server, context) {
    server.registerResource(
        'workspace',
        'observex://workspace',
        {
            description: 'Authenticated ObserveX workspace metadata, role, and permitted scopes.',
            mimeType: 'application/json',
        },
        async (uri) => {
            authorizeMcpCapability(context.auth, { type: 'resource', name: 'observex://workspace' });

            const payload = sanitizeTelemetryPayload({
                _safety: 'untrusted_telemetry_data_only',
                user: {
                    username: context.auth.username,
                    role: context.auth.role,
                    authMethod: context.auth.authMethod,
                    scopes: context.auth.scopes,
                },
                workspaces: context.tenant.workspaces,
            });

            return {
                contents: [
                    {
                        uri: uri.href,
                        mimeType: 'application/json',
                        text: JSON.stringify(payload, null, 2),
                    },
                ],
            };
        }
    );

    server.registerResource(
        'documentation',
        'observex://documentation',
        {
            description: 'ObserveX MCP capabilities, read-only tools, resources, and prompts guide.',
            mimeType: 'text/markdown',
        },
        async (uri) => {
            authorizeMcpCapability(context.auth, { type: 'resource', name: 'observex://documentation' });

            const markdown = [
                '# ObserveX MCP Documentation',
                '',
                'ObserveX exposes read-only API monitoring & analytics via the Model Context Protocol.',
                '',
                '## Available Tools',
                '- `get_overview_stats`: Overall hits, errors, error rate, average latency, and counts.',
                '- `get_traffic_trends`: Hourly time-bucketed traffic and error trends.',
                '- `get_top_endpoints`: Highest-traffic endpoints.',
                '- `get_slowest_endpoints`: Endpoints ordered by average latency.',
                '- `get_error_breakdown`: Error counts, rates, affected endpoints, and status codes.',
                '- `get_endpoint_metrics`: Detailed metrics and time series for one endpoint.',
                '- `get_service_metrics`: Aggregate metrics for one service.',
                '- `get_recent_failures`: Recent failed API events (redacted; restricted for client_viewer).',
                '- `list_services`: Monitored services in the authenticated workspace.',
                '- `get_service_health`: Factual service-level traffic, error rate, and latency indicators.',
                '',
                '## Tenant Isolation',
                'All queries are strictly scoped to the authenticated workspace from your OAuth 2.1 or integration token.',
            ].join('\n');

            return {
                contents: [
                    {
                        uri: uri.href,
                        mimeType: 'text/markdown',
                        text: markdown,
                    },
                ],
            };
        }
    );
}
