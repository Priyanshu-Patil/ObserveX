import { registerAnalyticsTools } from '../tools/analytics.tools.js';
import { registerErrorTools } from '../tools/errors.tools.js';
import { registerEndpointTools } from '../tools/endpoints.tools.js';
import { registerServiceTools } from '../tools/services.tools.js';
import { registerWorkspaceResources } from '../resources/workspace.resources.js';
import { registerMonitoringResources } from '../resources/monitoring.resources.js';
import { registerPerformancePrompts } from '../prompts/performance.prompts.js';
import { registerIncidentPrompts } from '../prompts/incident.prompts.js';

export function registerMcpCapabilities(server, context) {
    registerAnalyticsTools(server, context);
    registerErrorTools(server, context);
    registerEndpointTools(server, context);
    registerServiceTools(server, context);

    registerWorkspaceResources(server, context);
    registerMonitoringResources(server, context);

    registerPerformancePrompts(server);
    registerIncidentPrompts(server);
}
