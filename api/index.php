<?php

error_reporting(E_ALL & ~E_DEPRECATED & ~E_USER_DEPRECATED);
ini_set('display_errors', '0');

// Prevent Laravel from stripping the "/api" prefix when invoked via /api/index.php on Vercel
$_SERVER['SCRIPT_NAME'] = '/index.php';
$_SERVER['PHP_SELF'] = '/index.php';

// Ensure writable temporary directories exist on Vercel's read-only filesystem
foreach (['/tmp/views', '/tmp/cache', '/tmp/dompdf'] as $dir) {
    if (!is_dir($dir)) {
        @mkdir($dir, 0777, true);
    }
}

require __DIR__ . '/../public/index.php';

