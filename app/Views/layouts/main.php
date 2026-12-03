<!DOCTYPE html>
<html lang="en" class="h-full bg-slate-50 text-slate-900 antialiased">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= esc($title ?? 'DMW Region XII - Inquiry Management System (IMS)') ?></title>
    <!-- Tailwind CSS CDN for production-ready styling in CI4 -->
    <script src="https://cdn.tailwindcss.com"></script>
    <script>
        tailwind.config = {
            theme: {
                extend: {
                    colors: {
                        brand: {
                            50: '#eff6ff',
                            100: '#dbeafe',
                            500: '#3b82f6',
                            600: '#2563eb',
                            700: '#1d4ed8',
                            800: '#1e40af',
                            900: '#1e3a8a',
                        }
                    }
                }
            }
        }
    </script>
</head>
<body class="flex flex-col min-h-screen">
    <!-- Navbar partial -->
    <?= view('partials/navbar') ?>

    <!-- Main Content Area -->
    <main class="flex-grow">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <!-- Flash Alerts -->
            <?= view('partials/alerts') ?>

            <!-- Page View Content -->
            <?= $content ?? '' ?>
        </div>
    </main>

    <!-- Footer partial (single source of truth for regional office info) -->
    <?= view('partials/footer') ?>
</body>
</html>
