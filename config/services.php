<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Third Party Services
    |--------------------------------------------------------------------------
    |
    | This file is for storing the credentials for third party services such
    | as Resend, Postmark, AWS, and more. This file provides the de facto
    | location for this type of information, allowing packages to have
    | a conventional file to locate the various service credentials.
    |
    */

    'postmark' => [
        'key' => env('POSTMARK_API_KEY'),
    ],

    'resend' => [
        'key' => env('RESEND_API_KEY'),
    ],

    'ses' => [
        'key' => env('AWS_ACCESS_KEY_ID'),
        'secret' => env('AWS_SECRET_ACCESS_KEY'),
        'region' => env('AWS_DEFAULT_REGION', 'us-east-1'),
    ],

    'slack' => [
        'notifications' => [
            'bot_user_oauth_token' => env('SLACK_BOT_USER_OAUTH_TOKEN'),
            'channel' => env('SLACK_BOT_USER_DEFAULT_CHANNEL'),
        ],
    ],

    'kinocheck' => [
        'base_url' => env('KINOCHECK_BASE_URL', 'https://api.kinocheck.com'),
        'api_key' => env('KINOCHECK_API_KEY'),
        'timeout_seconds' => (int) env('KINOCHECK_TIMEOUT_SECONDS', 8),
        'cache_ttl_list' => (int) env('KINOCHECK_CACHE_TTL_LIST', 1800),
        'cache_ttl_movie' => (int) env('KINOCHECK_CACHE_TTL_MOVIE', 43200),
    ],

    'omdb' => [
        'base_url' => env('OMDB_BASE_URL', 'https://www.omdbapi.com'),
        'api_key' => env('OMDB_API_KEY'),
        'timeout_seconds' => (int) env('OMDB_TIMEOUT_SECONDS', 8),
        'cache_ttl_search' => (int) env('OMDB_CACHE_TTL_SEARCH', 1800),
        'cache_ttl_detail' => (int) env('OMDB_CACHE_TTL_DETAIL', 43200),
    ],

];
