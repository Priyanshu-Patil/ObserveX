import { McpError } from './errors.js';

/**
 * Validate and normalize ISO-8601 time range parameters for MCP tools.
 * Defaults to last 24 hours if omitted, and enforces maxDateRangeDays.
 */
export function validateMcpTimeRange(from, to, maxDays = 90) {
    const now = new Date();
    let startTime;
    let endTime;

    if (to) {
        const parsedTo = Date.parse(to);
        if (Number.isNaN(parsedTo)) {
            throw new McpError('Invalid "to" timestamp. Must be ISO 8601 format.', 400, 'INVALID_TIME_RANGE');
        }
        endTime = new Date(parsedTo);
    } else {
        endTime = now;
    }

    if (from) {
        const parsedFrom = Date.parse(from);
        if (Number.isNaN(parsedFrom)) {
            throw new McpError('Invalid "from" timestamp. Must be ISO 8601 format.', 400, 'INVALID_TIME_RANGE');
        }
        startTime = new Date(parsedFrom);
    } else {
        startTime = new Date(endTime.getTime() - 24 * 60 * 60 * 1000);
    }

    if (startTime > endTime) {
        throw new McpError('Invalid time range: "from" must be before or equal to "to".', 400, 'INVALID_TIME_RANGE');
    }

    const diffMs = endTime.getTime() - startTime.getTime();
    const maxMs = maxDays * 24 * 60 * 60 * 1000;
    if (diffMs > maxMs) {
        throw new McpError(
            `Requested time range exceeds maximum allowed window of ${maxDays} days.`,
            400,
            'DATE_RANGE_TOO_LARGE'
        );
    }

    return {
        startTime,
        endTime,
        period: {
            from: startTime.toISOString(),
            to: endTime.toISOString(),
        },
    };
}
