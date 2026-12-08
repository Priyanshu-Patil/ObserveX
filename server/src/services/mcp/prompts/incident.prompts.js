import { z } from 'zod';

export function registerIncidentPrompts(server) {
    server.registerPrompt(
        'error_investigation',
        {
            description: 'Investigate elevated API failures, error rates, and affected services/endpoints.',
            argsSchema: {
                from: z.string().optional().describe('Optional ISO 8601 start timestamp.'),
                to: z.string().optional().describe('Optional ISO 8601 end timestamp.'),
                serviceName: z.string().optional().describe('Optional service name filter.'),
            },
        },
        async ({ from, to, serviceName } = {}) => ({
            messages: [
                {
                    role: 'user',
                    content: {
                        type: 'text',
                        text: [
                            `Investigate API failures in the authenticated ObserveX workspace${serviceName ? ` for service "${serviceName}"` : ''}${from || to ? ` (${from || 'auto'} to ${to || 'now'})` : ''}.`,
                            '1. Call `get_error_breakdown` to retrieve error counts, error rates, status code distribution, and affected endpoints.',
                            '2. Call `get_traffic_trends` to see when errors spiked.',
                            '3. If permitted by your role/scopes, call `get_recent_failures` to inspect recent failed events.',
                            '4. Compare with an earlier period using `get_overview_stats` if helpful.',
                            '5. Provide an evidence-based investigation summary. Never claim a root cause unless directly supported by observed data.',
                        ].join('\n'),
                    },
                },
            ],
        })
    );
}
