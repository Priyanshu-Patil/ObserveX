import analyticsContainer from '../../analytics/Dependencies/dependencies.js';
import clientContainer from '../../client/Dependencies/dependencies.js';
import clientRepository from '../../client/repository/ClientRepository.js';

import { createAuthenticateMcp } from '../auth/authenticateMcp.js';
import { createResolveMcpTenant } from '../auth/resolveMcpTenant.js';
import { McpOAuthService } from '../auth/oauthService.js';
import { McpOAuthController } from '../auth/oauthController.js';
import { McpObservabilityService } from '../services/mcpObservabilityService.js';
import { McpManagementService } from '../services/mcpManagementService.js';
import { McpManagementController } from '../controller/mcpManagementController.js';
import { createMcpStreamableHandler } from '../server/transport.js';
import { createMcpManagementRouter } from '../routes/mcpManagementRoutes.js';
import { createMcpProtocolRouter } from '../routes/mcpProtocolRoutes.js';

class Container {
    static init() {
        const analyticsService = analyticsContainer.services.analyticsService;
        const clientService = clientContainer.services.clientServices;

        const observabilityService = new McpObservabilityService();
        const oauthService = new McpOAuthService();
        const oauthController = new McpOAuthController(oauthService);

        const authenticateMcp = createAuthenticateMcp();
        const resolveMcpTenant = createResolveMcpTenant({
            clientRepository,
            clientService,
        });

        const mcpHandler = createMcpStreamableHandler({
            authenticateMcp,
            resolveMcpTenant,
            analyticsService,
            clientService,
            observabilityService,
            oauthService,
        });

        const mcpManagementService = new McpManagementService({
            clientRepository,
            observabilityService,
            oauthService,
        });

        const mcpManagementController = new McpManagementController(mcpManagementService);

        const mcpManagementRouter = createMcpManagementRouter(mcpManagementController, oauthController);
        const mcpProtocolRouter = createMcpProtocolRouter({
            mcpHandler,
            oauthController,
            observabilityService,
        });

        return {
            services: {
                observabilityService,
                oauthService,
                mcpManagementService,
                authenticateMcp,
                resolveMcpTenant,
            },
            controllers: {
                mcpManagementController,
                oauthController,
            },
            routers: {
                mcpManagementRouter,
                mcpProtocolRouter,
            },
        };
    }
}

const initialized = Container.init();
export { Container };
export default initialized;
