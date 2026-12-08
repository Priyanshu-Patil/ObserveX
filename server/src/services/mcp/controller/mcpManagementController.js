import ResponseFormatter from '../../../shared/utils/responseFormatter.js';

export class McpManagementController {
    constructor(mcpManagementService) {
        this.mcpManagementService = mcpManagementService;
    }

    async getStatus(req, res, next) {
        try {
            const status = await this.mcpManagementService.getStatus(req.user, req);
            res.status(200).json(ResponseFormatter.success(status, 'MCP status retrieved successfully'));
        } catch (error) {
            next(error);
        }
    }

    async getTools(req, res, next) {
        try {
            const catalog = this.mcpManagementService.getToolsCatalog();
            res.status(200).json(ResponseFormatter.success(catalog, 'MCP capabilities retrieved successfully'));
        } catch (error) {
            next(error);
        }
    }

    async listTokens(req, res, next) {
        try {
            const tokens = await this.mcpManagementService.listTokens(req.user);
            res.status(200).json(ResponseFormatter.success(tokens, 'MCP tokens retrieved successfully'));
        } catch (error) {
            next(error);
        }
    }

    async createToken(req, res, next) {
        try {
            const result = await this.mcpManagementService.createToken(req.user, req.body);
            res.status(201).json(
                ResponseFormatter.success(result, 'MCP token created successfully. Copy the token now; it will not be shown again.', 201)
            );
        } catch (error) {
            next(error);
        }
    }

    async revokeToken(req, res, next) {
        try {
            const result = await this.mcpManagementService.revokeToken(req.user, req.params.tokenId);
            res.status(200).json(ResponseFormatter.success(result, 'MCP token revoked successfully'));
        } catch (error) {
            next(error);
        }
    }

    async getActivity(req, res, next) {
        try {
            const limit = req.query.limit ? Number(req.query.limit) : 50;
            const activity = await this.mcpManagementService.getActivity(req.user, { limit });
            res.status(200).json(ResponseFormatter.success(activity, 'MCP activity retrieved successfully'));
        } catch (error) {
            next(error);
        }
    }

    async getUsage(req, res, next) {
        try {
            const days = req.query.days ? Number(req.query.days) : 7;
            const usage = await this.mcpManagementService.getUsage(req.user, { days });
            res.status(200).json(ResponseFormatter.success(usage, 'MCP usage retrieved successfully'));
        } catch (error) {
            next(error);
        }
    }
}
