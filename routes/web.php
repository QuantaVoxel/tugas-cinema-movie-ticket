<?php

use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

if (file_exists(__DIR__.'/auth.php')) {
    require __DIR__.'/auth.php';
}

foreach ([__DIR__.'/customer/*.php', __DIR__.'/admin/*.php'] as $pattern) {
    $routeFiles = glob($pattern);

    if (is_array($routeFiles)) {
        sort($routeFiles);

        foreach ($routeFiles as $routeFile) {
            require $routeFile;
        }
    }
}
