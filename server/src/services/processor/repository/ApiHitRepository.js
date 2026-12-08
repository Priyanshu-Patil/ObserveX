import mongoose from "mongoose";
import { BaseRepository } from "./BaseRepository.js";

/**
 * ApiHitRepository class to handle MongoDB operations for API hit events
 * 
 * This repository is responsible for storing, retrieving, counting, and cleaning up API hit data.
 * It extends BaseRepository and uses a Mongoose model for database interaction.
 */
export class ApiHitRepository extends BaseRepository {
    /**
     * Constructor for ApiHitRepository
     * @param {Object} options
     * @param {Object} options.model - Mongoose model for API hits
     * @param {Object} options.logger - Logger instance
     */
    constructor({ model, logger: l } = {}) {
        super({ logger: l })
        if (!model) {
            throw new Error("ApiHitRepository required mongoose model");
        }
        this.model = model;
    }

    /**
     * Save an API hit event to MongoDB
     * Handles duplicate event IDs gracefully
     * 
     * @param {Object} eventData - API hit event data
     * @returns {Promise<Object|null>} - Saved document or null if duplicate
     */
    async save(eventData) {
        try {
            const doc = new this.model(eventData);
            await doc.save();

            this.logger.info("API hit saved to MongoDB", { eventId: eventData.eventId })

            return doc;
        } catch (error) {
            if (error && error.code === 11000) {
                this.logger.warn('Duplicate event ID, skipping save', { eventId: eventData.eventId });
                return null;
            }
            this.logger.error('Error saving API hit:', error);
            throw error;
        }
    }

    /**
     * Find API hits with filtering and pagination
     * 
     * @param {Object} filter - Query filters
     * @param {Object} options - Query options (limit, skip, sort)
     * @returns {Promise<Array>}
     */
    async find(filter = {}, options = {}) {
        try {
            const { limit = 100, skip = 0, sort = { timestamp: -1 } } = options;
            const hits = await this.model.find(filter).sort(sort).limit(limit).skip(skip).lean();

            return hits;
        } catch (error) {
            this.logger.error('Error finding API hits:', error);
            throw error;
        }
    }

    /**
     * Count API hits based on filters
     * 
     * @param {Object} filters - Query filters
     * @returns {Promise<number>}
     */
    async count(filters = {}) {
        try {
            const count = await this.model.count(filters);
            return count;
        } catch (error) {
            this.logger.error('Error counting API hits:', error);
            throw error;
        }
    }

    /**
     * Delete API hits older than a given timestamp
     * 
     * @param {Date} beforeDate - Threshold date
     * @returns {Promise<number>} - Number of deleted records
     */
    async deleteOldHits(beforeData) {
        try {
            const result = await this.model.deleteMany({ timestamp: { $lt: beforeData }});
            this.logger.info('Deleted old API hits', { count: result.deletedCount });

            return result.deletedCount;
        } catch (error) {
            this.logger.error('Error deleting old API hits:', error);
            throw error;
        }
    }

    /**
     * Delete all API hits for a specific client
     * 
     * @param {string|ObjectId} clientId - Client ID
     * @returns {Promise<number>} - Number of deleted documents
     */
    async deleteByClientId(clientId) {
        try {
            if (!clientId) return 0;
            const result = await this.model.deleteMany({ clientId });
            this.logger.info('Deleted API hits for client', { clientId, count: result.deletedCount });
            return result.deletedCount;
        } catch (error) {
            this.logger.error('Error deleting API hits by client ID:', error);
            throw error;
        }
    }

    /**
     * Build a safe tenant filter for MongoDB api_hits queries
     */
    _buildFailureFilter({ clientId, serviceName = null, endpoint = null, startTime = null, endTime = null }) {
        const filter = { statusCode: { $gte: 400 } };

        if (Array.isArray(clientId)) {
            if (clientId.length === 0) {
                return null;
            }
            filter.clientId = {
                $in: clientId.map((id) => new mongoose.Types.ObjectId(id.toString())),
            };
        } else if (clientId) {
            filter.clientId = new mongoose.Types.ObjectId(clientId.toString());
        } else {
            return null;
        }

        if (serviceName && serviceName !== 'all') {
            filter.serviceName = serviceName;
        }
        if (endpoint) {
            filter.endpoint = endpoint;
        }
        if (startTime || endTime) {
            filter.timestamp = {};
            if (startTime) filter.timestamp.$gte = new Date(startTime);
            if (endTime) filter.timestamp.$lte = new Date(endTime);
        }

        return filter;
    }

    /**
     * Find recent failed API events with strict bounds and redacted projection
     */
    async findRecentFailures({ clientId, serviceName = null, endpoint = null, startTime = null, endTime = null, limit = 25 } = {}) {
        try {
            const filter = this._buildFailureFilter({ clientId, serviceName, endpoint, startTime, endTime });
            if (!filter) return [];

            const safeLimit = Math.min(Math.max(1, Number(limit) || 25), 100);

            return await this.model
                .find(filter, {
                    _id: 0,
                    eventId: 1,
                    timestamp: 1,
                    serviceName: 1,
                    endpoint: 1,
                    method: 1,
                    statusCode: 1,
                    latencyMs: 1,
                })
                .sort({ timestamp: -1 })
                .limit(safeLimit)
                .maxTimeMS(10000)
                .lean();
        } catch (error) {
            this.logger.error('Error finding recent failures:', error);
            throw error;
        }
    }

    /**
     * Aggregate failed API events by HTTP status code
     */
    async getStatusCodeBreakdown({ clientId, serviceName = null, endpoint = null, startTime = null, endTime = null } = {}) {
        try {
            const filter = this._buildFailureFilter({ clientId, serviceName, endpoint, startTime, endTime });
            if (!filter) return [];

            return await this.model
                .aggregate([
                    { $match: filter },
                    { $group: { _id: '$statusCode', count: { $sum: 1 } } },
                    { $sort: { count: -1 } },
                    { $limit: 25 },
                    { $project: { _id: 0, statusCode: '$_id', count: 1 } },
                ])
                .option({ maxTimeMS: 10000 });
        } catch (error) {
            this.logger.error('Error getting status code breakdown:', error);
            throw error;
        }
    }
}