<?php

return [
    'paths' => ['api/*', 'sanctum/csrf-cookie', 'up'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_filter(explode(',', env(
        'CORS_ALLOWED_ORIGINS',
        'https://kasir-cuci.vercel.app,https://cuci-kasir.vercel.app,http://localhost:5173'
    ))),

    'allowed_origins_patterns' => [
        '#^https://kasir-cuci-[a-z0-9-]+-biu18\.vercel\.app$#',
    ],

    'allowed_headers' => ['*'],

    'exposed_headers' => ['Content-Disposition'],

    'max_age' => 0,

    'supports_credentials' => false,
];

