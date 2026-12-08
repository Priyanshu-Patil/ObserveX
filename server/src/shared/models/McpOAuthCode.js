import mongoose from 'mongoose';

/**
 * MongoDB schema for OAuth 2.1 authorization codes (with PKCE S256).
 * Short-lived single-use codes exchanged at POST /mcp/oauth/token.
 */
const mcpOAuthCodeSchema = new mongoose.Schema(
    {
        codeHash: {
            type: String,
            required: true,
            unique: true,
            index: true,
        },
        oauthClientId: {
            type: String,
            required: true,
            trim: true,
            maxlength: 120,
        },
        redirectUri: {
            type: String,
            required: true,
            trim: true,
        },
        codeChallenge: {
            type: String,
            required: true,
        },
        codeChallengeMethod: {
            type: String,
            enum: ['S256'],
            default: 'S256',
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        clientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Client',
            default: null,
        },
        scopes: {
            type: [String],
            default: ['mcp:read'],
        },
        expiresAt: {
            type: Date,
            required: true,
            expires: 0,
        },
        usedAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
        collection: 'mcp_oauth_codes',
    }
);

const McpOAuthCode = mongoose.model('McpOAuthCode', mcpOAuthCodeSchema);

export default McpOAuthCode;
