import { createInertiaApp } from '@inertiajs/react';
import { ThemeProvider } from '@/lib/theme';

const appName = import.meta.env.VITE_APP_NAME || 'Cinema Ticket';

void createInertiaApp({
    title: (title) => (title ? `${title} - ${appName}` : appName),
    progress: {
        color: '#D43227',
    },
    withApp: (app) => <ThemeProvider>{app}</ThemeProvider>,
});
