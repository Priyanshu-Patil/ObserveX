import express from 'express';
import authenticate from '../../../shared/middlewares/authenticate.js';
import authorize from '../../../shared/middlewares/authorize.js';
import { APPLICATION_ROLES } from '../../../shared/constants/roles.js';

export function createMcpManagementRouter(mcpManagementController, oauthController = null) {
    const router = express.Router();

    router.use(authenticate);

    if (oauthController) {
        router.post('/oauth/authorize', (req, res) => oauthController.authorizePost(req, res));
    }

    router.get('/status', (req, res, next) => mcpManagementController.getStatus(req, res, next));
    router.get('/tools', (req, res, next) => mcpManagementController.getTools(req, res, next));
    router.get('/activity', (req, res, next) => mcpManagementController.getActivity(req, res, next));
    router.get('/usage', (req, res, next) => mcpManagementController.getUsage(req, res, next));

    router.get(
        '/tokens',
        authorize([APPLICATION_ROLES.SUPER_ADMIN, APPLICATION_ROLES.CLIENT_ADMIN]),
        (req, res, next) => mcpManagementController.listTokens(req, res, next)
    );
    router.post(
        '/tokens',
        authorize([APPLICATION_ROLES.SUPER_ADMIN, APPLICATION_ROLES.CLIENT_ADMIN]),
        (req, res, next) => mcpManagementController.createToken(req, res, next)
    );
    router.delete(
        '/tokens/:tokenId',
        authorize([APPLICATION_ROLES.SUPER_ADMIN, APPLICATION_ROLES.CLIENT_ADMIN]),
        (req, res, next) => mcpManagementController.revokeToken(req, res, next)
    );

    return router;
}
