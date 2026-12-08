import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerMcpCapabilities } from './registerCapabilities.js';

/**
 * Create a per-request isolated McpServer instance bound to a verified tenant context.
 */
export function createMcpServer(context) {
    const server = new McpServer(
        {
            name: 'observex-mcp',
            version: '1.0.0',
        },
        {
            capabilities: {
                tools: {},
                resources: {},
                prompts: {},
            },
        }
    );

    registerMcpCapabilities(server, context);
    return server;
}
