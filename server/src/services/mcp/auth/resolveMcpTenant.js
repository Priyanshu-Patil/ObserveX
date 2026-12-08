import { APPLICATION_ROLES } from '../../../shared/constants/roles.js';
import { McpError } from '../utils/errors.js';

/**
 * Resolve verified tenant scope from server-side authentication context.
 * Never trusts caller-supplied clientId parameters.
 */
export function createResolveMcpTenant({ clientRepository, clientService }) {
    return async function resolveMcpTenant(authContext) {
        if (!authContext || !authContext.userId) {
            throw new McpError('Authentication context is required', 401, 'UNAUTHORIZED');
        }

        if (authContext.role === APPLICATION_ROLES.SUPER_ADMIN) {
            if (authContext.tokenClientId) {
                const client = await clientRepository.findById(authContext.tokenClientId);
                if (!client || !client.isActive) {
                    throw new McpError('Scoped workspace not found or inactive', 404, 'WORKSPACE_NOT_FOUND');
                }
                const hasAccess = await clientService.canUserAccessClient(
                    { userId: authContext.userId, role: authContext.role },
                    client
                );
                if (!hasAccess) {
                    throw new McpError('Access denied to scoped workspace', 403, 'FORBIDDEN');
                }
                return Object.freeze({
                    clientId: client._id.toString(),
                    clientIds: [client._id.toString()],
                    workspaces: [
                        {
                            id: client._id.toString(),
                            name: client.name,
                            slug: client.slug,
                            timezone: client.settings?.timezone || 'UTC',
                        },
                    ],
                });
            }

            const ownedClients = await clientRepository.findByOwner(authContext.userId);
            const activeClients = (ownedClients || []).filter((c) => c.isActive !== false);
            return Object.freeze({
                clientId: activeClients.length === 1 ? activeClients[0]._id.toString() : null,
                clientIds: activeClients.map((c) => c._id.toString()),
                workspaces: activeClients.map((c) => ({
                    id: c._id.toString(),
                    name: c.name,
                    slug: c.slug,
                    timezone: c.settings?.timezone || 'UTC',
                })),
            });
        }

        // Tenant-bound roles (client_admin, client_viewer)
        if (!authContext.userClientId) {
            throw new McpError('No workspace associated with this user account', 403, 'NO_WORKSPACE');
        }

        if (authContext.tokenClientId && authContext.tokenClientId !== authContext.userClientId) {
            throw new McpError('Token workspace scope does not match user workspace', 403, 'TENANT_MISMATCH');
        }

        const client = await clientRepository.findById(authContext.userClientId);
        if (!client || !client.isActive) {
            throw new McpError('Workspace not found or inactive', 404, 'WORKSPACE_NOT_FOUND');
        }

        return Object.freeze({
            clientId: client._id.toString(),
            clientIds: [client._id.toString()],
            workspaces: [
                {
                    id: client._id.toString(),
                    name: client.name,
                    slug: client.slug,
                    timezone: client.settings?.timezone || 'UTC',
                },
            ],
        });
    };
}
