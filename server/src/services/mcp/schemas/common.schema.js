import { z } from 'zod';

export const isoTimestampSchema = z
    .string()
    .datetime({ offset: true })
    .or(z.string().datetime())
    .describe('ISO 8601 timestamp (e.g., 2026-12-08T00:00:00Z)');

export const optionalTimeRangeFields = {
    from: isoTimestampSchema.optional().describe('Start of time range (ISO 8601). Defaults to 24 hours before "to".'),
    to: isoTimestampSchema.optional().describe('End of time range (ISO 8601). Defaults to current time.'),
};

export const limitField = (defaultLimit = 10, maxLimit = 50) =>
    z
        .number()
        .int()
        .min(1)
        .max(maxLimit)
        .default(defaultLimit)
        .describe(`Maximum number of results to return (1-${maxLimit}, default ${defaultLimit}).`);
