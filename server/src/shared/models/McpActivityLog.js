import mongoose from 'mongoose';

/**
 * MongoDB schema for MCP operational observability and security audit logs.
 * Kept strictly separate from customer API ingestion traffic (api_hits).
 */
const mcpActivityLogSchema = new mongoose.Schema(
    {
        correlationId: {
            type: String,
            required: true,
            index: true,
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            default: null,
            index: true,
        },
        clientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Client',
            default: null,
            index: true,
        },
        tokenId: {
            type: String,
            default: null,
        },
        aiClient: {
            type: String,
            default: 'unknown',
            trim: true,
            maxlength: 100,
        },
        actionType: {
            type: String,
            enum: ['tool', 'resource', 'prompt', 'auth', 'protocol'],
            required: true,
            index: true,
        },
        targetName: {
            type: String,
            required: true,
            trim: true,
            maxlength: 150,
            index: true,
        },
        status: {
            type: String,
            enum: ['success', 'error', 'unauthorized', 'rate_limited'],
            required: true,
            index: true,
        },
        durationMs: {
            type: Number,
            default: 0,
        },
        errorCode: {
            type: String,
            default: null,
        },
        timestamp: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: false,
        collection: 'mcp_activity_logs',
    }
);

mcpActivityLogSchema.index({ clientId: 1, timestamp: -1 });
mcpActivityLogSchema.index({ userId: 1, timestamp: -1 });
mcpActivityLogSchema.index({ timestamp: 1 }, { expireAfterSeconds: 2592000 });

const McpActivityLog = mongoose.model('McpActivityLog', mcpActivityLogSchema);

export default McpActivityLog;
