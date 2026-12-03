<?php
$currentUser = ims_current_user();
$currentUri = service('uri')->getPath();
?>
<header class="bg-white border-b border-slate-200 sticky top-0 z-40">
    <!-- Top Government Masthead -->
    <div class="bg-slate-900 text-slate-300 text-xs py-1.5 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div class="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
                <span class="inline-block w-2 h-2 rounded-full bg-emerald-400"></span>
                <span>Republic of the Philippines &bull; Department of Migrant Workers &bull; Region XII</span>
            </div>
            <div class="flex items-center gap-4 text-slate-400">
                <span>Hotline: 1348</span>
                <span>&bull;</span>
                <span>region12@dmw.gov.ph</span>
            </div>
        </div>
    </div>

    <!-- Main Navigation Bar -->
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between h-16">
            <!-- Branding -->
            <div class="flex items-center gap-3">
                <a href="<?= base_url('/') ?>" class="flex items-center gap-3 group">
                    <div class="w-10 h-10 rounded-lg bg-blue-700 text-white flex items-center justify-center font-black text-lg tracking-wider shadow-sm group-hover:bg-blue-800 transition-colors">
                        DMW
                    </div>
                    <div>
                        <div class="text-sm font-bold text-slate-900 leading-tight">DMW Region XII</div>
                        <div class="text-[11px] font-medium text-slate-500">Inquiry Management System (IMS)</div>
                    </div>
                </a>
            </div>

            <!-- Public / Role Navigation -->
            <nav class="hidden md:flex items-center gap-1 text-sm font-medium text-slate-600">
                <?php if (!$currentUser || $currentUser['role'] === 'OFW/Public'): ?>
                    <a href="<?= base_url('/') ?>" class="px-3 py-2 rounded-md hover:text-blue-700 hover:bg-slate-50 transition-colors <?= $currentUri === '' || $currentUri === '/' ? 'text-blue-700 font-semibold bg-blue-50/60' : '' ?>">Home</a>
                    <a href="<?= base_url('services') ?>" class="px-3 py-2 rounded-md hover:text-blue-700 hover:bg-slate-50 transition-colors <?= str_contains($currentUri, 'services') ? 'text-blue-700 font-semibold bg-blue-50/60' : '' ?>">DMW Programs</a>
                    <a href="<?= base_url('track') ?>" class="px-3 py-2 rounded-md hover:text-blue-700 hover:bg-slate-50 transition-colors <?= str_contains($currentUri, 'track') ? 'text-blue-700 font-semibold bg-blue-50/60' : '' ?>">Track My Concern</a>
                    <a href="<?= base_url('feedback') ?>" class="px-3 py-2 rounded-md hover:text-blue-700 hover:bg-slate-50 transition-colors <?= str_contains($currentUri, 'feedback') ? 'text-blue-700 font-semibold bg-blue-50/60' : '' ?>">Client Feedback</a>
                    <a href="<?= base_url('ohdos-directory') ?>" class="px-3 py-2 rounded-md hover:text-blue-700 hover:bg-slate-50 transition-colors <?= str_contains($currentUri, 'ohdos-directory') ? 'text-blue-700 font-semibold bg-blue-50/60' : '' ?>">Find OHDOS</a>
                    <a href="<?= base_url('chatbot') ?>" class="px-3 py-2 rounded-md inline-flex items-center gap-1.5 text-blue-700 bg-blue-50 hover:bg-blue-100 transition-colors font-semibold">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
                        Ask MAYA
                    </a>
                <?php elseif ($currentUser['role'] === 'OHDOS'): ?>
                    <a href="<?= base_url('ohdos/dashboard') ?>" class="px-3 py-2 rounded-md hover:text-blue-700 hover:bg-slate-50 transition-colors <?= str_contains($currentUri, 'ohdos/dashboard') ? 'text-blue-700 font-semibold bg-blue-50/60' : '' ?>">Dashboard</a>
                    <a href="<?= base_url('ohdos/referrals/new') ?>" class="px-3 py-2 rounded-md text-emerald-700 font-semibold bg-emerald-50 hover:bg-emerald-100 transition-colors">+ New Referral</a>
                    <a href="<?= base_url('ohdos/referrals') ?>" class="px-3 py-2 rounded-md hover:text-blue-700 hover:bg-slate-50 transition-colors <?= str_contains($currentUri, 'ohdos/referrals') && !str_contains($currentUri, 'new') ? 'text-blue-700 font-semibold bg-blue-50/60' : '' ?>">My Endorsed Referrals</a>
                    <a href="<?= base_url('services') ?>" class="px-3 py-2 rounded-md hover:text-blue-700 hover:bg-slate-50 transition-colors">Programs</a>
                    <a href="<?= base_url('chatbot') ?>" class="px-3 py-2 rounded-md hover:text-blue-700 hover:bg-slate-50 transition-colors">Ask MAYA</a>
                <?php elseif ($currentUser['role'] === 'DMW Personnel'): ?>
                    <a href="<?= base_url('dmw/dashboard') ?>" class="px-3 py-2 rounded-md hover:text-blue-700 hover:bg-slate-50 transition-colors <?= str_contains($currentUri, 'dmw/dashboard') ? 'text-blue-700 font-semibold bg-blue-50/60' : '' ?>">Dashboard</a>
                    <a href="<?= base_url('dmw/referrals') ?>" class="px-3 py-2 rounded-md hover:text-blue-700 hover:bg-slate-50 transition-colors <?= str_contains($currentUri, 'dmw/referrals') ? 'text-blue-700 font-semibold bg-blue-50/60' : '' ?>">Assigned Queue (<?= esc($currentUser['division'] ?? 'Division') ?>)</a>
                    <a href="<?= base_url('services') ?>" class="px-3 py-2 rounded-md hover:text-blue-700 hover:bg-slate-50 transition-colors">Programs</a>
                    <a href="<?= base_url('chatbot') ?>" class="px-3 py-2 rounded-md hover:text-blue-700 hover:bg-slate-50 transition-colors">Ask MAYA</a>
                <?php elseif ($currentUser['role'] === 'Administrator'): ?>
                    <a href="<?= base_url('admin/dashboard') ?>" class="px-3 py-2 rounded-md hover:text-blue-700 hover:bg-slate-50 transition-colors <?= str_contains($currentUri, 'admin/dashboard') ? 'text-blue-700 font-semibold bg-blue-50/60' : '' ?>">Overview</a>
                    <a href="<?= base_url('admin/settings/divisions') ?>" class="px-3 py-2 rounded-md hover:text-blue-700 hover:bg-slate-50 transition-colors <?= str_contains($currentUri, 'settings/divisions') ? 'text-blue-700 font-semibold bg-blue-50/60' : '' ?>">Divisions</a>
                    <a href="<?= base_url('admin/settings/programs') ?>" class="px-3 py-2 rounded-md hover:text-blue-700 hover:bg-slate-50 transition-colors <?= str_contains($currentUri, 'settings/programs') ? 'text-blue-700 font-semibold bg-blue-50/60' : '' ?>">Approved Programs</a>
                    <a href="<?= base_url('admin/users') ?>" class="px-3 py-2 rounded-md hover:text-blue-700 hover:bg-slate-50 transition-colors <?= str_contains($currentUri, 'admin/users') ? 'text-blue-700 font-semibold bg-blue-50/60' : '' ?>">User Accounts</a>
                    <a href="<?= base_url('admin/audit') ?>" class="px-3 py-2 rounded-md hover:text-blue-700 hover:bg-slate-50 transition-colors <?= str_contains($currentUri, 'admin/audit') ? 'text-blue-700 font-semibold bg-blue-50/60' : '' ?>">Audit Logs</a>
                <?php endif; ?>
            </nav>

            <!-- User Auth Profile / Login Button -->
            <div class="flex items-center gap-3">
                <?php if ($currentUser): ?>
                    <div class="flex items-center gap-2 pl-3 border-l border-slate-200">
                        <div class="text-right hidden sm:block">
                            <div class="text-xs font-bold text-slate-800 leading-tight"><?= esc($currentUser['fullName']) ?></div>
                            <div class="text-[10px] font-semibold text-blue-700 uppercase tracking-wider"><?= esc($currentUser['role']) ?><?= !empty($currentUser['division']) ? ' (' . esc($currentUser['division']) . ')' : '' ?></div>
                        </div>
                        <a href="<?= base_url('logout') ?>" class="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors border border-rose-200">
                            Sign Out
                        </a>
                    </div>
                <?php else: ?>
                    <a href="<?= base_url('login') ?>" class="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors shadow-xs">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 16l-4-4m0 0l4-4m-4 4h14m-5 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h7a3 3 0 013 3v1"/></svg>
                        Officer Login
                    </a>
                <?php endif; ?>
            </div>
        </div>
    </div>
</header>
