import { z } from 'zod';

export function registerPerformancePrompts(server) {
    server.registerPrompt(
        'performance_investigation',
        {
            description: 'Analyze the authenticated workspace API performance, slow endpoints, and latency trends.',
            argsSchema: {
                from: z.string().optional().describe('Optional ISO 8601 start timestamp.'),
                to: z.string().optional().describe('Optional ISO 8601 end timestamp.'),
                serviceName: z.string().optional().describe('Optional service name to focus on.'),
            },
        },
        async ({ from, to, serviceName } = {}) => {
            const scopeNote = [
                from ? `from=${from}` : 'default last 24h',
                to ? `to=${to}` : null,
                serviceName ? `service=${serviceName}` : null,
            ]
                .filter(Boolean)
                .join(', ');

            return {
                messages: [
                    {
                        role: 'user',
                        content: {
                            type: 'text',
                            text: [
                                `Analyze the authenticated ObserveX workspace's performance (${scopeNote}).`,
                                '1. Call `get_overview_stats` to retrieve baseline traffic, error rate, and average latency.',
                                '2. Call `get_slowest_endpoints` to identify the slowest endpoints and compare avg/min/max latency.',
                                '3. Call `get_traffic_trends` to examine traffic and latency changes across time buckets.',
                                '4. If a specific service is impacted, call `get_service_metrics` and `get_endpoint_metrics`.',
                                '5. Summarize measurable findings and provide debugging recommendations.',
                                'IMPORTANT: Clearly separate observed facts from hypotheses, and never fabricate metrics.',
                            ].join('\n'),
                        },
                    },
                ],
            };
        }
    );

    server.registerPrompt(
        'generate_monitoring_report',
        {
            description: 'Generate a comprehensive API monitoring report for the authenticated workspace.',
            argsSchema: {
                from: z.string().optional().describe('Optional ISO 8601 start timestamp.'),
                to: z.string().optional().describe('Optional ISO 8601 end timestamp.'),
            },
        },
        async ({ from, to } = {}) => ({
            messages: [
                {
                    role: 'user',
                    content: {
                        type: 'text',
                        text: [
                            `Generate a structured ObserveX monitoring report${from || to ? ` (${from || 'auto'} to ${to || 'now'})` : ' for the last 24 hours'}.`,
                            'Include:',
                            '- Total API traffic, error count, error rate, and average latency (`get_overview_stats`).',
                            '- Highest-traffic endpoints (`get_top_endpoints`).',
                            '- Slowest endpoints (`get_slowest_endpoints`).',
                            '- Most problematic services and error breakdown (`list_services`, `get_error_breakdown`).',
                            '- Comparison with the previous period if data is available (`get_overview_stats` for previous window).',
                            'Clearly indicate any unavailable metrics rather than guessing or replacing missing values with zero.',
                        ].join('\n'),
                    },
                },
            ],
        })
    );
}
