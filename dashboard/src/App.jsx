import { useCallback, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { PageTransition } from './components/layout/PageTransition';
import { NavigationProgressBar } from './components/layout/NavigationProgressBar';
import { PageFallback } from './components/ui/PageFallback';
import { ThemeProvider } from './contexts/ThemeContext';
import { ToastProvider } from './contexts/ToastContext';
import { PwaProvider } from './contexts/PwaContext';
import ErrorBoundary from './components/ErrorBoundary';
import ScrollToTop from './components/ScrollToTop';
import OfflineIndicator from './components/pwa/OfflineIndicator';


import LandingPage from './pages/LandingPage';
const Login = lazy(() => import('./components/Login'));
const DashboardLayout = lazy(() => import('./components/layout/DashboardLayout').then(m => ({ default: m.DashboardLayout })));
const OnboardSuperAdminPage = lazy(() => import('./pages/OnboardSuperAdminPage').then(m => ({ default: m.OnboardSuperAdminPage })));
const ClientDashboardPage = lazy(() => import('./pages/ClientDashboardPage').then(m => ({ default: m.ClientDashboardPage })));
const AnalyticsOverviewPage = lazy(() => import('./pages/AnalyticsOverviewPage').then(m => ({ default: m.AnalyticsOverviewPage })));
const EndpointAnalyticsPage = lazy(() => import('./pages/EndpointAnalyticsPage').then(m => ({ default: m.EndpointAnalyticsPage })));
const ClientsListPage = lazy(() => import('./pages/ClientsListPage').then(m => ({ default: m.ClientsListPage })));
const CreateClientPage = lazy(() => import('./pages/CreateClientPage').then(m => ({ default: m.CreateClientPage })));
const ClientDetailsPage = lazy(() => import('./pages/ClientDetailsPage').then(m => ({ default: m.ClientDetailsPage })));
const CreateClientUserPage = lazy(() => import('./pages/CreateClientUserPage').then(m => ({ default: m.CreateClientUserPage })));
const ApiKeysPage = lazy(() => import('./pages/ApiKeysPage').then(m => ({ default: m.ApiKeysPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then(m => ({ default: m.SettingsPage })));
const McpIntegrationPage = lazy(() => import('./pages/McpIntegrationPage').then(m => ({ default: m.McpIntegrationPage })));
const McpOAuthConsentPage = lazy(() => import('./pages/McpOAuthConsentPage').then(m => ({ default: m.McpOAuthConsentPage })));
const DocumentationPage = lazy(() => import('./pages/DocumentationPage').then(m => ({ default: m.DocumentationPage })));
const ActivityLogsPage = lazy(() => import('./pages/ActivityLogsPage').then(m => ({ default: m.ActivityLogsPage })));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage').then(m => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import('./pages/TermsPage').then(m => ({ default: m.TermsPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then(m => ({ default: m.AboutPage })));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage').then(m => ({ default: m.ResetPasswordPage })));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then(m => ({ default: m.NotFoundPage })));
const PublicDocsPage = lazy(() => import('./pages/PublicDocsPage').then(m => ({ default: m.PublicDocsPage })));

function ProtectedRoute({ children, superAdminOnly }) {
    const { isSuperAdmin } = useAuth();
    if (superAdminOnly && !isSuperAdmin) {
        return <Navigate to="/client/dashboard" replace />;
    }
    return children;
}

function AuthenticatedRoutes({ onLogout }) {
    const location = useLocation();
    return (
        <DashboardLayout onLogout={onLogout}>
            <Suspense fallback={<PageFallback message="Loading view..." subtitle="Preparing dashboard analytics" />}>
                <PageTransition pageKey={location.pathname}>
                    <Routes location={location}>
                        <Route path="/" element={<Navigate to="/client/dashboard" replace />} />
                        <Route path="/client/dashboard" element={<ClientDashboardPage />} />
                        <Route path="/analytics" element={<AnalyticsOverviewPage />} />
                        <Route path="/analytics/endpoints" element={<EndpointAnalyticsPage />} />
                        <Route path="/admin/clients" element={
                            <ProtectedRoute superAdminOnly><ClientsListPage /></ProtectedRoute>
                        } />
                        <Route path="/admin/clients/create" element={
                            <ProtectedRoute superAdminOnly><CreateClientPage /></ProtectedRoute>
                        } />
                        <Route path="/admin/clients/:id" element={<ClientDetailsPage />} />
                        <Route path="/admin/clients/:id/users/create" element={<CreateClientUserPage />} />
                        <Route path="/admin/clients/:id/api-keys" element={<ApiKeysPage />} />
                        <Route path="/settings" element={<SettingsPage />} />
                        <Route path="/integrations/mcp" element={<McpIntegrationPage />} />
                        <Route path="/docs" element={<DocumentationPage />} />
                        <Route path="/activity" element={<ActivityLogsPage />} />
                        <Route path="*" element={<Navigate to="/404" replace />} />
                    </Routes>
                </PageTransition>
            </Suspense>
        </DashboardLayout>
    );
}

function isProtectedPath(pathname) {
    return (
        pathname.startsWith('/client') ||
        pathname.startsWith('/analytics') ||
        pathname.startsWith('/admin') ||
        pathname === '/settings' ||
        pathname === '/activity' ||
        pathname.startsWith('/integrations')
    );
}

function AuthGate() {
    const { isLoading, isAuthenticated, logout } = useAuth();
    const queryClient = useQueryClient();
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = useCallback(async () => {
        await logout();
        queryClient.clear();
        navigate('/', { replace: true });
    }, [logout, queryClient, navigate]);

    if (isLoading && (
        isProtectedPath(location.pathname) ||
        location.pathname === '/' ||
        location.pathname === '/login' ||
        location.pathname === '/forgot-password' ||
        location.pathname === '/onboard-super-admin'
    )) {
        return (
            <div style={{ height: '100vh', display: 'grid', placeItems: 'center' }}>
                <PageFallback message="Loading view..." subtitle="Preparing dashboard analytics" />
            </div>
        );
    }

    if (isAuthenticated) {
        return (
            <Suspense fallback={<PageFallback />}>
                <Routes location={location}>
                    {/* REDIRECT AUTH PAGES IF ALREADY LOGGED IN */}
                    <Route path="/login" element={<Navigate to="/client/dashboard" replace />} />
                    <Route path="/forgot-password" element={<Navigate to="/client/dashboard" replace />} />
                    <Route path="/onboard-super-admin" element={<Navigate to="/client/dashboard" replace />} />
                    <Route path="/reset-password" element={<ResetPasswordPage />} />
                    <Route path="/" element={<Navigate to="/client/dashboard" replace />} />

                    {/* PUBLIC STATIC PAGES */}
                    <Route path="/privacy" element={<PrivacyPage />} />
                    <Route path="/terms" element={<TermsPage />} />
                    <Route path="/about" element={<AboutPage />} />

                    {/* 404 NOT FOUND */}
                    <Route path="/404" element={<NotFoundPage />} />

                    {/* MCP OAUTH 2.1 CONSENT */}
                    <Route path="/mcp/oauth/authorize" element={<McpOAuthConsentPage />} />

                    {/* AUTHENTICATED DASHBOARD SHELL */}
                    <Route
                        path="*"
                        element={<AuthenticatedRoutes onLogout={handleLogout} />}
                    />
                </Routes>
            </Suspense>
        );
    }

    return (
        <Suspense fallback={<PageFallback />}>
            <PageTransition pageKey={location.pathname}>
                <Routes location={location}>
                    {/* LANDING PAGE */}
                    <Route path="/" element={<LandingPage />} />

                    {/* PRIVACY POLICY */}
                    <Route path="/privacy" element={<PrivacyPage />} />

                    {/* TERMS OF SERVICE */}
                    <Route path="/terms" element={<TermsPage />} />

                    {/* ABOUT */}
                    <Route path="/about" element={<AboutPage />} />

                    {/* DOCUMENTATION (PUBLIC) */}
                    <Route path="/docs" element={<PublicDocsPage />} />

                    {/* SUPER ADMIN SETUP */}
                    <Route path="/onboard-super-admin" element={<OnboardSuperAdminPage />} />

                    {/* LOGIN */}
                    <Route path="/login" element={<Login />} />
                    <Route path="/forgot-password" element={<Navigate to="/login?mode=forgot" replace />} />

                    {/* RESET PASSWORD */}
                    <Route path="/reset-password" element={<ResetPasswordPage />} />

                    {/* MCP OAUTH 2.1 CONSENT */}
                    <Route path="/mcp/oauth/authorize" element={<McpOAuthConsentPage />} />

                    {/* REDIRECT PROTECTED PATHS TO LANDING HOMEPAGE WHEN UNAUTHENTICATED */}
                    <Route path="/client/*" element={<Navigate to="/" replace />} />
                    <Route path="/analytics/*" element={<Navigate to="/" replace />} />
                    <Route path="/admin/*" element={<Navigate to="/" replace />} />
                    <Route path="/settings" element={<Navigate to="/" replace />} />
                    <Route path="/activity" element={<Navigate to="/" replace />} />

                    {/* 404 NOT FOUND */}
                    <Route path="/404" element={<NotFoundPage />} />

                    {/* MCP OAUTH 2.1 CONSENT */}
                    <Route path="/mcp/oauth/authorize" element={<McpOAuthConsentPage />} />

                    {/* FALLBACK */}
                    <Route path="*" element={<NotFoundPage />} />
                </Routes>
            </PageTransition>
        </Suspense>
    );
}

function AppWithProviders() {
    const queryClient = useQueryClient();
    const navigate = useNavigate();

    const handleUnauthorized = useCallback(() => {
        queryClient.clear();
        navigate('/', { replace: true });
    }, [queryClient, navigate]);

    return (
        <AuthProvider onUnauthorized={handleUnauthorized}>
            <AuthGate />
        </AuthProvider>
    );
}

function App() {
    return (
        <ErrorBoundary>
            <ThemeProvider>
                <PwaProvider>
                    <ToastProvider>
                        <BrowserRouter>
                            <NavigationProgressBar />
                            <ScrollToTop />
                            <OfflineIndicator />
                            <AppWithProviders />
                        </BrowserRouter>
                    </ToastProvider>
                </PwaProvider>
            </ThemeProvider>
        </ErrorBoundary>
    );
}

export default App;
