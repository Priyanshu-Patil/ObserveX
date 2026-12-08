import logger from "../../../shared/config/logger.js";
import AppError from "../../../shared/utils/AppError.js";

/**
 * AnalyticsService class responsible for handling analytics business logic
 * 
 * This service:
 * - Fetches aggregated metrics from MetricsRepository
 * - Transforms raw database data into API-friendly responses
 * - Applies time filtering and calculations (error rate, success hits, etc.)
 * 
 * Acts as a bridge between repository layer and controller layer.
 */
export class AnalyticsService {
    /**
     * Constructor for AnalyticsService
     * 
     * @param {Object} metricsRepo - Metrics repository instance (PostgreSQL)
     * @param {Object} [clientRepo] - Client repository instance (MongoDB)
     */
    constructor(metricsRepo, clientRepo = null, apiHitRepo = null) {
        if (!metricsRepo) throw new Error("Analytics requires a metricRepository")
        this.metricsRepository = metricsRepo
        this.clientRepository = clientRepo
        this.apiHitRepository = apiHitRepo
    }

    /**
     * Get overall aggregated statistics
     * 
     * Calculates:
     * - Total hits
     * - Error hits
     * - Success hits
     * - Error rate
     * - Average latency
     * - Unique services & endpoints
     * 
     * @param {string} clientId
     * @param {Object} filters - { startTime, endTime }
     * @returns {Promise<Object>}
     */
    async getOverallStats(clientId, filters = {}) {
        try {
            if (!clientId || (Array.isArray(clientId) && clientId.length === 0)) {
                const { startTime, endTime } = this.parseTimeFilters(filters);
                return {
                    totalHits: 0,
                    errorHits: 0,
                    successHits: 0,
                    errorRate: 0,
                    avgLatency: 0,
                    uniqueServices: 0,
                    uniqueEndpoints: 0,
                    timeRange: {
                        start: startTime,
                        end: endTime,
                    },
                };
            }

            const { startTime, endTime } = this.parseTimeFilters(filters);
            const { serviceName } = filters;

            const stats = await this.metricsRepository.getOverallStats(
                clientId,
                startTime,
                endTime,
                serviceName
            );

            const totalHits = parseInt(stats.total_hits) || 0;
            const errorHits = parseInt(stats.error_hits) || 0;
            const errorRate = totalHits > 0 ? (errorHits / totalHits) * 100 : 0;

            return {
                totalHits,
                errorHits,
                successHits: totalHits - errorHits,
                errorRate: parseFloat(errorRate.toFixed(2)),
                avgLatency: parseFloat(stats.avg_latency) || 0,
                uniqueServices: parseInt(stats.unique_services) || 0,
                uniqueEndpoints: parseInt(stats.unique_endpoints) || 0,
                timeRange: {
                    start: startTime,
                    end: endTime,
                },
            };
        } catch (error) {
            logger.error("Error getting overall stats", error);
            throw error;
        }
    }

    /**
     * Get distinct services
     * 
     * @param {string|null} clientId
     * @returns {Promise<Array<string>>}
     */
    async getServices(clientId = null) {
        try {
            if (!clientId || (Array.isArray(clientId) && clientId.length === 0)) {
                return [];
            }
            return await this.metricsRepository.getServices(clientId);
        } catch (error) {
            logger.error("Error getting services in AnalyticsService", error);
            throw error;
        }
    }

    /**
     * Parse and normalize time filters
     * 
     * Default behavior:
     * - If startTime is not provided → last 24 hours
     * - If endTime is not provided → current time
     * 
     * @param {Object} filters
     * @returns {{ startTime: Date, endTime: Date }}
     */
    parseTimeFilters(filters = {}) {
        let { startTime, endTime, allTime } = filters;

        if (allTime) {
            return { startTime: null, endTime: null };
        }

        if (!startTime) {
            startTime = new Date();
            startTime.setHours(startTime.getHours() - 24);
        } else {
            startTime = new Date(startTime);
        }

        if (!endTime) {
            endTime = new Date();
        } else {
            endTime = new Date(endTime);
        }

        return { startTime, endTime };
    }

    /**
     * Get top endpoints based on traffic
     * 
     * Returns endpoints sorted by total hits with calculated error rate and latency
     * 
     * @param {string} clientId
     * @param {Object} options - { startTime, endTime, limit, serviceName, allTime }
     * @returns {Promise<Array>}
     */
    async getTopEndpoints(clientId, options = {}) {
        try {
            if (!clientId || (Array.isArray(clientId) && clientId.length === 0)) {
                return [];
            }
            const { startTime, endTime, limit = 10, serviceName, allTime } = options;
            const parsedStartTime = allTime ? null : (startTime ? new Date(startTime) : null);
            const parsedEndTime = allTime ? null : (endTime ? new Date(endTime) : null);

            const endpoints = await this.metricsRepository.getTopEndpoints(clientId, limit, parsedStartTime, parsedEndTime, serviceName);

            const clientMap = new Map();
            if (this.clientRepository) {
                const uniqueClientIds = [
                    ...new Set(
                        endpoints
                            .map((endpoint) => endpoint.client_id)
                            .filter(Boolean)
                    ),
                ];

                if (uniqueClientIds.length > 0) {
                    try {
                        const clients = await this.clientRepository.find(
                            { _id: { $in: uniqueClientIds } },
                            { limit: uniqueClientIds.length + 10 }
                        );
                        for (const client of clients) {
                            clientMap.set(client._id.toString(), client.name);
                        }
                    } catch (clientErr) {
                        logger.warn("Failed to fetch client names for top endpoints", clientErr);
                    }
                }
            }

            return endpoints.map((endpoint) => {
                const epClientId = endpoint.client_id ? endpoint.client_id.toString() : null;
                const clientName = epClientId ? clientMap.get(epClientId) : null;

                return {
                    clientId: epClientId,
                    clientName: clientName || "—",
                    serviceName: endpoint.service_name,
                    endpoint: endpoint.endpoint,
                    method: endpoint.method,
                    totalHits: parseInt(endpoint.total_hits),
                    avgLatency: parseFloat(endpoint.avg_latency).toFixed(2),
                    errorHits: parseInt(endpoint.error_hits),
                    errorRate: parseFloat(
                        (parseInt(endpoint.error_hits) / parseInt(endpoint.total_hits)) * 100
                    ).toFixed(2),
                };
            });
        } catch (error) {
            logger.error("Error getting top endpoints", error);
            throw error;
        }
    }

    /**
     * Get time-series metrics for visualization (charts, graphs)
     * 
     * Returns bucketed data including:
     * - Hits
     * - Errors
     * - Latency (avg, min, max)
     * 
     * @param {string} clientId
     * @param {Object} filters - { serviceName, endpoint, startTime, endTime, limit }
     * @returns {Promise<Array>}
     */
    async getTimeSeries(clientId, filters = {}) {
        try {
            if (!clientId || (Array.isArray(clientId) && clientId.length === 0)) {
                return [];
            }
            const { serviceName, endpoint, startTime, endTime, limit = 100 } = filters;

            const { startTime: start_time , endTime: end_time } = this.parseTimeFilters({ startTime, endTime });

            const metrics = await this.metricsRepository.getTimeSeries({ clientId, serviceName, endpoint, startTime: start_time, endTime: end_time, limit });

            return metrics.map(metric => ({
                serviceName: metric.service_name,
                endpoint: metric.endpoint,
                method: metric.method,
                totalHits: parseInt(metric.total_hits),
                errorHits: parseInt(metric.error_hits),
                avgLatency: parseFloat(metric.avg_latency).toFixed(2),
                minLatency: parseFloat(metric.min_latency).toFixed(2),
                maxLatency: parseFloat(metric.max_latency).toFixed(2),
                timeBucket: metric.time_bucket,
            }));
        } catch (error) {
            logger.error("Error getting time series data", error);
            throw error;
        }
    }

    /**
     * Get slowest monitored endpoints ordered by average latency
     */
    async getSlowestEndpoints(clientId, options = {}) {
        try {
            if (!clientId || (Array.isArray(clientId) && clientId.length === 0)) {
                return [];
            }

            const { startTime, endTime } = this.parseTimeFilters(options);
            const { limit = 10, serviceName } = options;

            const rows = await this.metricsRepository.getSlowestEndpoints(
                clientId,
                limit,
                startTime,
                endTime,
                serviceName
            );

            return rows.map((row) => {
                const totalHits = parseInt(row.total_hits, 10) || 0;
                const errorHits = parseInt(row.error_hits, 10) || 0;
                return {
                    clientId: row.client_id ? row.client_id.toString() : null,
                    serviceName: row.service_name,
                    endpoint: row.endpoint,
                    method: row.method,
                    totalHits,
                    errorHits,
                    errorRate: totalHits > 0 ? parseFloat(((errorHits / totalHits) * 100).toFixed(2)) : 0,
                    averageLatency: row.avg_latency != null ? parseFloat(parseFloat(row.avg_latency).toFixed(2)) : null,
                    minLatency: row.min_latency != null ? parseFloat(parseFloat(row.min_latency).toFixed(2)) : null,
                    maxLatency: row.max_latency != null ? parseFloat(parseFloat(row.max_latency).toFixed(2)) : null,
                };
            });
        } catch (error) {
            logger.error("Error getting slowest endpoints", error);
            throw error;
        }
    }

    /**
     * Get error breakdown across endpoints and optional HTTP status codes
     */
    async getErrorBreakdown(clientId, options = {}) {
        try {
            if (!clientId || (Array.isArray(clientId) && clientId.length === 0)) {
                return {
                    totalErrors: 0,
                    affectedEndpoints: [],
                    statusCodes: null,
                    timeRange: { start: null, end: null },
                };
            }

            const { startTime, endTime } = this.parseTimeFilters(options);
            const { serviceName, endpoint, limit = 25 } = options;

            const [overall, affectedRows, statusCodes] = await Promise.all([
                this.metricsRepository.getOverallStats(clientId, startTime, endTime, serviceName),
                this.metricsRepository.getErrorBreakdown(clientId, {
                    startTime,
                    endTime,
                    serviceName,
                    endpoint,
                    limit,
                }),
                this.apiHitRepository
                    ? this.apiHitRepository.getStatusCodeBreakdown({
                        clientId,
                        serviceName,
                        endpoint,
                        startTime,
                        endTime,
                    })
                    : Promise.resolve(null),
            ]);

            const totalHits = parseInt(overall.total_hits, 10) || 0;
            const totalErrors = parseInt(overall.error_hits, 10) || 0;

            return {
                totalHits,
                totalErrors,
                errorRate: totalHits > 0 ? parseFloat(((totalErrors / totalHits) * 100).toFixed(2)) : 0,
                affectedEndpoints: affectedRows.map((row) => {
                    const epHits = parseInt(row.total_hits, 10) || 0;
                    const epErrors = parseInt(row.error_hits, 10) || 0;
                    return {
                        serviceName: row.service_name,
                        endpoint: row.endpoint,
                        method: row.method,
                        totalHits: epHits,
                        errorHits: epErrors,
                        errorRate: epHits > 0 ? parseFloat(((epErrors / epHits) * 100).toFixed(2)) : 0,
                    };
                }),
                statusCodes,
                timeRange: { start: startTime, end: endTime },
            };
        } catch (error) {
            logger.error("Error getting error breakdown", error);
            throw error;
        }
    }

    /**
     * Get aggregated metrics and time series for a specific endpoint
     */
    async getEndpointMetrics(clientId, options = {}) {
        try {
            if (!clientId || (Array.isArray(clientId) && clientId.length === 0)) {
                return null;
            }

            const { startTime, endTime } = this.parseTimeFilters(options);
            const { endpoint, method = null, serviceName = null, limit = 100 } = options;

            const [agg, series] = await Promise.all([
                this.metricsRepository.getEndpointMetrics(clientId, {
                    endpoint,
                    method,
                    serviceName,
                    startTime,
                    endTime,
                }),
                this.metricsRepository.getTimeSeries({
                    clientId,
                    serviceName,
                    endpoint,
                    startTime,
                    endTime,
                    limit,
                }),
            ]);

            const filteredSeries = method
                ? series.filter((s) => s.method?.toUpperCase() === method.toUpperCase())
                : series;

            const totalHits = parseInt(agg.total_hits, 10) || 0;
            const errorHits = parseInt(agg.error_hits, 10) || 0;

            return {
                endpoint,
                method: method ? method.toUpperCase() : null,
                serviceName: serviceName || null,
                totalHits,
                errorHits,
                errorRate: totalHits > 0 ? parseFloat(((errorHits / totalHits) * 100).toFixed(2)) : 0,
                averageLatency: agg.avg_latency != null ? parseFloat(parseFloat(agg.avg_latency).toFixed(2)) : null,
                minLatency: agg.min_latency != null ? parseFloat(parseFloat(agg.min_latency).toFixed(2)) : null,
                maxLatency: agg.max_latency != null ? parseFloat(parseFloat(agg.max_latency).toFixed(2)) : null,
                timeSeries: filteredSeries.map((metric) => ({
                    serviceName: metric.service_name,
                    endpoint: metric.endpoint,
                    method: metric.method,
                    totalHits: parseInt(metric.total_hits, 10) || 0,
                    errorHits: parseInt(metric.error_hits, 10) || 0,
                    avgLatency: parseFloat(parseFloat(metric.avg_latency).toFixed(2)),
                    minLatency: parseFloat(parseFloat(metric.min_latency).toFixed(2)),
                    maxLatency: parseFloat(parseFloat(metric.max_latency).toFixed(2)),
                    timeBucket: metric.time_bucket,
                })),
                timeRange: { start: startTime, end: endTime },
            };
        } catch (error) {
            logger.error("Error getting endpoint metrics", error);
            throw error;
        }
    }

    /**
     * Get aggregated metrics for a specific service
     */
    async getServiceMetrics(clientId, options = {}) {
        try {
            if (!clientId || (Array.isArray(clientId) && clientId.length === 0)) {
                return null;
            }

            const { startTime, endTime } = this.parseTimeFilters(options);
            const { serviceName } = options;

            const agg = await this.metricsRepository.getServiceMetrics(clientId, {
                serviceName,
                startTime,
                endTime,
            });

            const totalHits = parseInt(agg.total_hits, 10) || 0;
            const errorHits = parseInt(agg.error_hits, 10) || 0;

            return {
                serviceName,
                totalHits,
                errorHits,
                successHits: totalHits - errorHits,
                errorRate: totalHits > 0 ? parseFloat(((errorHits / totalHits) * 100).toFixed(2)) : 0,
                averageLatency: agg.avg_latency != null ? parseFloat(parseFloat(agg.avg_latency).toFixed(2)) : null,
                minLatency: agg.min_latency != null ? parseFloat(parseFloat(agg.min_latency).toFixed(2)) : null,
                maxLatency: agg.max_latency != null ? parseFloat(parseFloat(agg.max_latency).toFixed(2)) : null,
                endpointCount: parseInt(agg.unique_endpoints, 10) || 0,
                timeRange: { start: startTime, end: endTime },
            };
        } catch (error) {
            logger.error("Error getting service metrics", error);
            throw error;
        }
    }

    /**
     * Get services with endpoint counts and summary metadata
     */
    async getServicesWithMetadata(clientId) {
        try {
            if (!clientId || (Array.isArray(clientId) && clientId.length === 0)) {
                return [];
            }

            const rows = await this.metricsRepository.getServicesWithMetadata(clientId);
            return rows.map((row) => ({
                serviceName: row.service_name,
                endpointCount: parseInt(row.endpoint_count, 10) || 0,
                totalHits: parseInt(row.total_hits, 10) || 0,
                errorHits: parseInt(row.error_hits, 10) || 0,
                lastSeen: row.last_seen || null,
            }));
        } catch (error) {
            logger.error("Error getting services with metadata", error);
            throw error;
        }
    }

    /**
     * Get recent failed API events from MongoDB (bounded & redacted)
     */
    async getRecentFailures(clientId, options = {}) {
        try {
            if (!clientId || (Array.isArray(clientId) && clientId.length === 0)) {
                return [];
            }
            if (!this.apiHitRepository) {
                throw new AppError("Raw failure event repository is not configured", 503);
            }

            const { startTime, endTime } = this.parseTimeFilters(options);
            const { serviceName = null, endpoint = null, limit = 25 } = options;

            return await this.apiHitRepository.findRecentFailures({
                clientId,
                serviceName,
                endpoint,
                startTime,
                endTime,
                limit,
            });
        } catch (error) {
            logger.error("Error getting recent failures", error);
            throw error;
        }
    }
}