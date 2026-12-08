import { z } from 'zod';
import { optionalTimeRangeFields, limitField } from './common.schema.js';

const safeStringFilter = (maxLen, desc) =>
    z
        .string()
        .min(1)
        .max(maxLen)
        .regex(/^[^\u0000-\u001F\u007F]+$/, 'Control characters are not allowed')
        .describe(desc);

export const overviewStatsInputSchema = {
    ...optionalTimeRangeFields,
};

export const trafficTrendsInputSchema = {
    ...optionalTimeRangeFields,
    serviceName: safeStringFilter(120, 'Optional service name filter.').optional(),
    endpoint: safeStringFilter(300, 'Optional endpoint path filter.').optional(),
    interval: z
        .enum(['1h'])
        .optional()
        .describe('Bucket interval supported by endpoint_metrics (currently 1h).'),
};

export const topEndpointsInputSchema = {
    ...optionalTimeRangeFields,
    limit: limitField(10, 50),
    serviceName: safeStringFilter(120, 'Optional service name filter.').optional(),
};

export const slowestEndpointsInputSchema = {
    ...optionalTimeRangeFields,
    limit: limitField(10, 50),
    serviceName: safeStringFilter(120, 'Optional service name filter.').optional(),
};

export const errorBreakdownInputSchema = {
    ...optionalTimeRangeFields,
    serviceName: safeStringFilter(120, 'Optional service name filter.').optional(),
    endpoint: safeStringFilter(300, 'Optional endpoint path filter.').optional(),
};

export const endpointMetricsInputSchema = {
    endpoint: safeStringFilter(300, 'Endpoint path (e.g. /api/projects).'),
    method: z
        .enum(['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'])
        .optional()
        .describe('Optional HTTP method filter.'),
    serviceName: safeStringFilter(120, 'Optional service name filter.').optional(),
    ...optionalTimeRangeFields,
};

export const serviceMetricsInputSchema = {
    serviceName: safeStringFilter(120, 'Target service name.'),
    ...optionalTimeRangeFields,
};

export const recentFailuresInputSchema = {
    ...optionalTimeRangeFields,
    serviceName: safeStringFilter(120, 'Optional service name filter.').optional(),
    endpoint: safeStringFilter(300, 'Optional endpoint path filter.').optional(),
    limit: limitField(20, 50),
};

export const listServicesInputSchema = {};

export const serviceHealthInputSchema = {
    serviceName: safeStringFilter(120, 'Target service name.'),
    ...optionalTimeRangeFields,
};
