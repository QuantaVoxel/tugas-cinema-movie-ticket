<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" data-theme="dark" class="dark">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="description" content="Cinema Ticket — Pemesanan tiket bioskop online dengan pemilihan kursi interaktif dan verifikasi pembayaran cepat.">
        <meta name="theme-color" content="#0B0E14">

        <script>
            (function () {
                try {
                    var key = 'cinema-ticket:theme';
                    var stored = localStorage.getItem(key);
                    var theme = stored === 'light' || stored === 'dark' ? stored : 'dark';
                    var root = document.documentElement;
                    root.setAttribute('data-theme', theme);
                    root.classList.toggle('dark', theme === 'dark');
                    root.style.colorScheme = theme;
                    var meta = document.querySelector('meta[name="theme-color"]');
                    if (meta) {
                        meta.setAttribute('content', theme === 'dark' ? '#0B0E14' : '#ECEFF5');
                    }
                } catch (e) {
                    var fallbackRoot = document.documentElement;
                    fallbackRoot.setAttribute('data-theme', 'dark');
                    fallbackRoot.classList.add('dark');
                    fallbackRoot.style.colorScheme = 'dark';
                }
            })();
        </script>

        <link rel="icon" href="/favicon.ico" sizes="any">
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        <link rel="apple-touch-icon" href="/apple-touch-icon.png">

        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link
            href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
            rel="stylesheet"
        >

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ config('app.name', 'Cinema Ticket') }}</title>
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased bg-[var(--bg-canvas)] text-[var(--text-primary)] selection:bg-[var(--accent-secondary-soft)] selection:text-[var(--text-primary)]">
        <x-inertia::app />
    </body>
</html>
