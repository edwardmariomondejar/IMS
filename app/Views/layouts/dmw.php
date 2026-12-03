<!DOCTYPE html>
<html lang="en" class="h-full bg-slate-50 text-slate-900 antialiased">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= esc($title ?? 'DMW Regional Personnel Portal') ?></title>
    <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="flex flex-col min-h-screen">
    <?= view('partials/navbar') ?>

    <div class="border-b border-slate-200 bg-white">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between">
            <div class="flex items-center gap-2 text-xs text-slate-500">
                <a href="<?= base_url('dmw/dashboard') ?>" class="hover:text-blue-700">DMW Personnel Operations</a>
                <span>/</span>
                <span class="text-slate-800 font-semibold"><?= esc($title ?? 'Dashboard') ?></span>
            </div>
            <div class="text-xs font-semibold px-2.5 py-1 rounded bg-blue-50 text-blue-700 border border-blue-200">
                DMW Region XII Operational Queue
            </div>
        </div>
    </div>

    <main class="flex-grow">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <?= view('partials/alerts') ?>
            <?= $content ?? '' ?>
        </div>
    </main>

    <?= view('partials/footer') ?>
</body>
</html>
