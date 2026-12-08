import { PageHeader } from '../components/ui/PageHeader';
import MetaTags from '../components/MetaTags';
import { McpIntegrationSettings } from '../components/settings/McpIntegrationSettings';
import styles from '../styles/modules/pages/SettingsPage.module.scss';

export function McpIntegrationPage() {
    return (
        <div className={styles.pageContainer}>
            <MetaTags
                title="AI & MCP Integration - ObserveX"
                description="Connect Cursor, Claude, ChatGPT, and MCP clients to your ObserveX API monitoring workspace."
                canonical="/integrations/mcp"
                robots="noindex, nofollow"
            />
            <PageHeader
                title="AI & MCP"
                description="Connect MCP clients to your workspace"
                breadcrumbs={[
                    { label: 'Home', href: '/client/dashboard' },
                    { label: 'AI & MCP' },
                ]}
            />
            <McpIntegrationSettings />
        </div>
    );
}
