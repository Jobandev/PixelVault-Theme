<?php

// PHP's development server does not apply October's Apache or Nginx rules.
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?? '/');
$staticDirectory = '#^/(?:app/(?:assets|resources)|(?:modules|plugins|themes)/(?:[^/]+/)+(?:assets|resources)|storage/app/(?:media|resources|uploads/public)|storage/temp/public)/#i';
$staticExtension = '/\.(?:css|js|mjs|map|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf|otf|eot|json|wasm)$/i';

if (preg_match('#(?:/\.|[\\\\:\x00-\x1f])#', $path) ||
    preg_match('#^/(?:bootstrap|config|vendor|storage/(?:cms|logs|framework|temp/protected|app/uploads/protected))(?:/|$)#i', $path)) {
    http_response_code(404);
    return;
}

$file = preg_match($staticDirectory, $path) && preg_match($staticExtension, $path)
    ? realpath(__DIR__ . $path)
    : false;
if ($file && is_file($file) && str_starts_with($file, __DIR__ . DIRECTORY_SEPARATOR)) {
    return false;
}

require __DIR__ . '/index.php';
