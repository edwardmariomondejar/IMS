<div class="space-y-12">
    <!-- Hero Banner -->
    <div class="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 text-white shadow-xl">
        <div class="absolute inset-0 opacity-10 bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px]"></div>
        <div class="relative px-6 py-14 sm:px-12 sm:py-18 lg:py-20 max-w-4xl">
            <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-200 border border-blue-400/30 mb-4">
                Region XII SOCCSKSARGEN Online Assistance
            </span>
            <h1 class="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight">
                Empowering OFWs and Their Families in Region XII
            </h1>
            <p class="mt-4 text-base sm:text-lg text-blue-100 max-w-2xl leading-relaxed">
                Connect directly with the Department of Migrant Workers Regional Office XII. Access approved reintegration programs, track official OHDOS referrals, and receive frontline welfare assistance.
            </p>
            <div class="mt-8 flex flex-wrap gap-3">
                <a href="<?= base_url('track') ?>" class="px-5 py-3 rounded-lg bg-white text-blue-900 font-bold text-sm shadow-md hover:bg-blue-50 transition-all focus:ring-2 focus:ring-white">
                    Track My Concern
                </a>
                <a href="<?= base_url('services') ?>" class="px-5 py-3 rounded-lg bg-blue-700/80 hover:bg-blue-700 text-white font-semibold text-sm border border-blue-400/40 transition-all">
                    View Approved Programs
                </a>
                <a href="<?= base_url('chatbot') ?>" class="px-5 py-3 rounded-lg bg-indigo-600/80 hover:bg-indigo-600 text-white font-semibold text-sm border border-indigo-400/40 transition-all flex items-center gap-2">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
                    Ask MAYA Virtual Guide
                </a>
            </div>
        </div>
    </div>

    <!-- Quick Access Feature Cards -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <!-- Card 1: Track Concern -->
        <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-xs hover:border-blue-300 transition-colors">
            <div class="w-12 h-12 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-4">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/></svg>
            </div>
            <h3 class="text-base font-bold text-slate-900 mb-2">Track Existing Referral</h3>
            <p class="text-xs text-slate-600 leading-relaxed mb-4">
                Input your official Reference Number and Special Tracking Code given by your OHDOS officer to view real-time actions taken.
            </p>
            <a href="<?= base_url('track') ?>" class="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1">
                Enter Tracking Portal &rarr;
            </a>
        </div>

        <!-- Card 2: LGU OHDOS Directory -->
        <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-xs hover:border-emerald-300 transition-colors">
            <div class="w-12 h-12 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
            </div>
            <h3 class="text-base font-bold text-slate-900 mb-2">Find Nearest OHDOS Desk</h3>
            <p class="text-xs text-slate-600 leading-relaxed mb-4">
                Locate designated OFW Help Desks across municipal halls and provincial capitols in Region XII for in-person consultation.
            </p>
            <a href="<?= base_url('ohdos-directory') ?>" class="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1">
                Search OHDOS Directory &rarr;
            </a>
        </div>

        <!-- Card 3: Ask MAYA -->
        <div class="bg-white p-6 rounded-xl border border-slate-200 shadow-xs hover:border-purple-300 transition-colors">
            <div class="w-12 h-12 rounded-lg bg-purple-50 text-purple-700 flex items-center justify-center mb-4">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
            </div>
            <h3 class="text-base font-bold text-slate-900 mb-2">Ask MAYA Virtual Guide</h3>
            <p class="text-xs text-slate-600 leading-relaxed mb-4">
                Instantly inquire about approved DMW programs including SPIMS, Balik Pinay Balik Hanapbuhay, AKSYON, and LDAP.
            </p>
            <a href="<?= base_url('chatbot') ?>" class="text-xs font-semibold text-purple-700 hover:text-purple-800 inline-flex items-center gap-1">
                Chat with MAYA &rarr;
            </a>
        </div>
    </div>

    <!-- Featured Approved Programs Section -->
    <div class="space-y-4">
        <div class="flex items-center justify-between">
            <div>
                <h2 class="text-xl font-bold text-slate-900">Approved DMW Programs & Services</h2>
                <p class="text-xs text-slate-500">Official assistance packages for returning or distressed OFWs in Region XII</p>
            </div>
            <a href="<?= base_url('services') ?>" class="text-xs font-semibold text-blue-700 hover:text-blue-800">
                View all programs &rarr;
            </a>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <?php foreach ($featuredPrograms as $prog): ?>
                <div class="bg-white rounded-xl border border-slate-200 p-6 flex flex-col justify-between hover:shadow-md transition-shadow">
                    <div>
                        <div class="flex items-start justify-between gap-3 mb-2">
                            <h3 class="text-base font-bold text-slate-900">
                                <?= esc($prog['name']) ?>
                                <?php if (!empty($prog['acronym']) && $prog['acronym'] !== '—'): ?>
                                    <span class="text-blue-700 font-semibold">(<?= esc($prog['acronym']) ?>)</span>
                                <?php endif; ?>
                            </h3>
                            <span class="text-[11px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
                                <?= esc($prog['contactDivision']) ?>
                            </span>
                        </div>
                        <p class="text-xs text-slate-600 line-clamp-3 mb-4 leading-relaxed">
                            <?= esc($prog['shortDescription'] ?? $prog['description']) ?>
                        </p>
                    </div>

                    <div class="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span class="text-slate-500">Official DMW Reg. XII Service</span>
                        <a href="<?= base_url('services/' . $prog['id']) ?>" class="font-semibold text-blue-700 hover:underline">
                            Read Program Details &rarr;
                        </a>
                    </div>
                </div>
            <?php endforeach; ?>
        </div>
    </div>
</div>
