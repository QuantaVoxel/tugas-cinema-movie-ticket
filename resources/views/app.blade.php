<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="description" content="Cinema Ticket — Pemesanan tiket bioskop online dengan pemilihan kursi interaktif dan verifikasi pembayaran cepat.">
        <meta name="theme-color" content="#EEF0F3">

        <link rel="icon" href="/favicon.ico" sizes="any">
        <link rel="icon" href="/favicon.svg" type="image/svg+xml">
        <link rel="apple-touch-icon" href="/apple-touch-icon.png">

        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link
            href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@400;500;600;700&display=swap"
            rel="stylesheet"
        >

        @fonts

        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx', "resources/js/pages/{$page['component']}.tsx"])
        <x-inertia::head>
            <title>{{ config('app.name', 'Cinema Ticket') }}</title>
        </x-inertia::head>
    </head>
    <body class="font-sans antialiased bg-[var(--bg-page)] text-[var(--text-primary)] selection:bg-[#6DBFE6]/25 selection:text-[#23262D]">
        <x-inertia::app />
    </body>
</html>
