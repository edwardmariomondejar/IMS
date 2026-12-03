<?php
if (defined('ENVIRONMENT') && ENVIRONMENT === 'production') {
    include __DIR__ . '/production.php';
    return;
}
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="robots" content="noindex">
    <title><?= esc($title ?? 'Application Error') ?></title>
</head>
<body style="font-family: monospace; background: #f8fafc; color: #0f172a; padding: 2rem;">
    <h2><?= esc($title ?? 'Error') ?></h2>
    <p><?= esc($message ?? 'An unexpected error occurred.') ?></p>
</body>
</html>
