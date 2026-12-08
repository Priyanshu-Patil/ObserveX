import mongoose from 'mongoose';

/**
 * MongoDB schema for MCP integration access tokens.
 * Raw tokens are never stored; only SHA-256 hashes and a short prefix are persisted.
 */
const mcpTokenSchema = new mongoose.Schema(
    {
        tokenId: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },
        tokenHash: {
            type: String,
            required: true,
            unique: true,
            index: true,
            select: false,
        },
        tokenPrefix: {
            type: String,
            required: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
            maxlength: 100,
        },
        tokenType: {
            type: String,
            enum: ['dev', 'service'],
            default: 'dev',
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true,
        },
        clientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Client',
            default: null,
            index: true,
        },
        scopes: {
            type: [String],
            default: ['mcp:read'],
        },
        expiresAt: {
            type: Date,
            required: true,
            index: true,
        },
        revokedAt: {
            type: Date,
            default: null,
            index: true,
        },
        lastUsedAt: {
            type: Date,
            default: null,
        },
        lastUsedIp: {
            type: String,
            default: null,
        },
        aiClient: {
            type: String,
            default: null,
            trim: true,
            maxlength: 100,
        },
    },
    {
        timestamps: true,
        collection: 'mcp_tokens',
    }
);

mcpTokenSchema.index({ userId: 1, revokedAt: 1 });
mcpTokenSchema.index({ clientId: 1, revokedAt: 1 });

mcpTokenSchema.methods.isActive = function () {
    if (this.revokedAt) return false;
    if (this.expiresAt && new Date(this.expiresAt) <= new Date()) return false;
    return true;
};

const McpToken = mongoose.model('McpToken', mcpTokenSchema);

export default McpToken;
