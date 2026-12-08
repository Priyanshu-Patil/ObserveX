import mongoose from 'mongoose';
import McpActivityLog from '../../../shared/models/McpActivityLog.js';
import logger from '../../../shared/config/logger.js';

export class McpObservabilityService {
    constructor({ activityLogModel = McpActivityLog } = {}) {
        this.activityLogModel = activityLogModel;
    }

    async recordActivity(entry) {
        try {
            const doc = {
                correlationId: entry.correlationId || 'unknown',
                userId: entry.userId ? new mongoose.Types.ObjectId(entry.userId.toString()) : null,
                clientId: entry.clientId ? new mongoose.Types.ObjectId(entry.clientId.toString()) : null,
                tokenId: entry.tokenId || null,
                aiClient: entry.aiClient || 'unknown',
                actionType: entry.actionType || 'tool',
                targetName: entry.targetName || 'unknown',
                status: entry.status || 'success',
                durationMs: Number(entry.durationMs) || 0,
                errorCode: entry.errorCode || null,
                timestamp: new Date(),
            };

            await this.activityLogModel.create(doc);

            logger.info('[MCP] Activity recorded', {
                correlationId: doc.correlationId,
                actionType: doc.actionType,
                targetName: doc.targetName,
                status: doc.status,
                durationMs: doc.durationMs,
                userId: doc.userId?.toString() || null,
                clientId: doc.clientId?.toString() || null,
            });
        } catch (error) {
            logger.warn('[MCP] Failed to persist activity log', { error: error.message });
        }
    }

    _buildTenantMatch({ clientIds = null, userId = null }) {
        const match = {};
        if (Array.isArray(clientIds) && clientIds.length > 0) {
            match.clientId = {
                $in: clientIds.map((id) => new mongoose.Types.ObjectId(id.toString())),
            };
        } else if (userId) {
            match.userId = new mongoose.Types.ObjectId(userId.toString());
        } else {
            match._id = null;
        }
        return match;
    }

    async getRecentActivity(tenantScope, { limit = 50 } = {}) {
        const match = this._buildTenantMatch(tenantScope);
        const safeLimit = Math.min(Math.max(1, Number(limit) || 50), 100);

        return await this.activityLogModel
            .find(match, {
                _id: 0,
                correlationId: 1,
                actionType: 1,
                targetName: 1,
                status: 1,
                durationMs: 1,
                errorCode: 1,
                aiClient: 1,
                timestamp: 1,
            })
            .sort({ timestamp: -1 })
            .limit(safeLimit)
            .lean();
    }

    async getUsageSummary(tenantScope, { days = 7 } = {}) {
        const since = new Date(Date.now() - Math.min(Math.max(1, days), 90) * 24 * 60 * 60 * 1000);
        const match = {
            ...this._buildTenantMatch(tenantScope),
            timestamp: { $gte: since },
        };

        const [summaryRows, topTools] = await Promise.all([
            this.activityLogModel.aggregate([
                { $match: match },
                {
                    $group: {
                        _id: null,
                        totalCalls: { $sum: 1 },
                        successCalls: {
                            $sum: { $cond: [{ $eq: ['$status', 'success'] }, 1, 0] },
                        },
                        failedCalls: {
                            $sum: { $cond: [{ $eq: ['$status', 'error'] }, 1, 0] },
                        },
                        unauthorizedCalls: {
                            $sum: { $cond: [{ $eq: ['$status', 'unauthorized'] }, 1, 0] },
                        },
                        rateLimitedCalls: {
                            $sum: { $cond: [{ $eq: ['$status', 'rate_limited'] }, 1, 0] },
                        },
                        avgDurationMs: { $avg: '$durationMs' },
                        lastActivityAt: { $max: '$timestamp' },
                    },
                },
            ]),
            this.activityLogModel.aggregate([
                { $match: { ...match, actionType: 'tool' } },
                {
                    $group: {
                        _id: '$targetName',
                        calls: { $sum: 1 },
                        failures: {
                            $sum: { $cond: [{ $ne: ['$status', 'success'] }, 1, 0] },
                        },
                        avgDurationMs: { $avg: '$durationMs' },
                    },
                },
                { $sort: { calls: -1 } },
                { $limit: 10 },
                {
                    $project: {
                        _id: 0,
                        toolName: '$_id',
                        calls: 1,
                        failures: 1,
                        avgDurationMs: { $round: ['$avgDurationMs', 2] },
                    },
                },
            ]),
        ]);

        const summary = summaryRows[0] || {
            totalCalls: 0,
            successCalls: 0,
            failedCalls: 0,
            unauthorizedCalls: 0,
            rateLimitedCalls: 0,
            avgDurationMs: 0,
            lastActivityAt: null,
        };

        return {
            periodDays: days,
            totalCalls: summary.totalCalls || 0,
            successCalls: summary.successCalls || 0,
            failedCalls: summary.failedCalls || 0,
            unauthorizedCalls: summary.unauthorizedCalls || 0,
            rateLimitedCalls: summary.rateLimitedCalls || 0,
            avgDurationMs: summary.avgDurationMs ? parseFloat(summary.avgDurationMs.toFixed(2)) : 0,
            lastActivityAt: summary.lastActivityAt || null,
            topTools,
        };
    }
}
