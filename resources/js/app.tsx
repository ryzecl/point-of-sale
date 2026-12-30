import { createInertiaApp } from '@inertiajs/react';
import type { ResolvedComponent } from '@inertiajs/react';
import { TooltipProvider } from '@/components/ui/tooltip';
import { initializeTheme } from '@/hooks/use-appearance';
import AppLayout from '@/layouts/app-layout';
import AuthLayout from '@/layouts/auth-layout';
import SettingsLayout from '@/layouts/settings/layout';

const appName = import.meta.env.VITE_APP_NAME || 'Laravel';

const appPages = import.meta.glob<{ default: ResolvedComponent }>(
    './pages/**/*.tsx',
);
const modulePages = import.meta.glob<{ default: ResolvedComponent }>(
    '../../app/Modules/*/Resources/js/Pages/**/*.tsx',
);

createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    resolve: async (name) => {
        if (name.includes('::')) {
            const [moduleName, pagePath] = name.split('::');
            const key = `../../app/Modules/${moduleName}/Resources/js/Pages/${pagePath}.tsx`;
            const loader = modulePages[key];

            if (!loader) {
                throw new Error(`Inertia module page not found: ${key}`);
            }

            const pageModule = await loader();

            return pageModule.default;
        }

        const key = `./pages/${name}.tsx`;
        const loader = appPages[key];

        if (!loader) {
            throw new Error(`Inertia page not found: ${key}`);
        }

        const pageModule = await loader();

        return pageModule.default;
    },
    layout: (name) => {
        switch (true) {
            case name === 'landing/Index':
            case name.startsWith('OnlineOrdering::public/'):
                return null;
            case name.startsWith('auth/'):
                return AuthLayout;
            case name.startsWith('settings/'):
                return [AppLayout, SettingsLayout];
            default:
                return AppLayout;
        }
    },
    strictMode: true,
    withApp(app) {
        return <TooltipProvider delayDuration={0}>{app}</TooltipProvider>;
    },
    progress: {
        color: '#4B5563',
    },
});

// This will set light / dark mode on load...
initializeTheme();
