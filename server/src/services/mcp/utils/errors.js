import AppError from '../../../shared/utils/AppError.js';

export class McpError extends AppError {
    constructor(message, statusCode = 400, code = 'MCP_ERROR') {
        super(message, statusCode);
        this.code = code;
        this.name = 'McpError';
    }
}

export function sanitizeMcpError(error) {
    if (error instanceof McpError || error instanceof AppError) {
        return {
            code: error.code || `HTTP_${error.statusCode || 400}`,
            message: error.message,
            statusCode: error.statusCode || 400,
        };
    }

    if (error?.name === 'McpTimeoutError') {
        return {
            code: 'TOOL_TIMEOUT',
            message: 'Tool execution timed out. Try narrowing the time range or filters.',
            statusCode: 504,
        };
    }

    return {
        code: 'INTERNAL_ERROR',
        message: 'An internal error occurred while executing the MCP operation.',
        statusCode: 500,
    };
}

export async function withToolTimeout(promise, timeoutMs = 15000, toolName = 'tool') {
    let timer = null;
    try {
        return await Promise.race([
            promise,
            new Promise((_, reject) => {
                timer = setTimeout(() => {
                    const err = new Error(`MCP tool "${toolName}" exceeded ${timeoutMs}ms timeout`);
                    err.name = 'McpTimeoutError';
                    reject(err);
                }, timeoutMs);
            }),
        ]);
    } finally {
        if (timer) clearTimeout(timer);
    }
}
