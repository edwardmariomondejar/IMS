<div class="space-y-8">
    <!-- Header -->
    <div class="border-b border-slate-200 pb-5">
        <h1 class="text-2xl font-bold text-slate-900">Approved DMW Programs & Services</h1>
        <p class="text-sm text-slate-600 mt-1">
            Official government programs, livelihood packages, and emergency assistance windows for OFWs in Region XII.
        </p>
    </div>

    <!-- Filters & Search Toolbar -->
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <!-- Division Pills -->
        <div class="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
            <span class="text-xs font-semibold text-slate-500 uppercase tracking-wider mr-2">Division:</span>
            <a href="<?= base_url('services?division=All' . ($search ? '&search=' . urlencode($search) : '')) ?>" 
               class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors <?= $selectedDivision === 'All' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200' ?>">
                All Divisions
            </a>
            <?php foreach ($divisions as $div): ?>
                <a href="<?= base_url('services?division=' . urlencode($div['name']) . ($search ? '&search=' . urlencode($search) : '')) ?>" 
                   class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors <?= $selectedDivision === $div['name'] ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200' ?>">
                    <?= esc($div['name']) ?>
                </a>
            <?php endforeach; ?>
        </div>

        <!-- Search Input -->
        <form method="get" action="<?= base_url('services') ?>" class="w-full md:w-72">
            <?php if ($selectedDivision !== 'All'): ?>
                <input type="hidden" name="division" value="<?= esc($selectedDivision) ?>">
            <?php endif; ?>
            <div class="relative">
                <input type="text" name="search" value="<?= esc($search) ?>" placeholder="Search programs or keywords..."
                       class="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                <svg class="w-4 h-4 text-slate-400 absolute left-3 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
            </div>
        </form>
    </div>

    <!-- Programs Grid -->
    <?php if (empty($programs)): ?>
        <div class="bg-white rounded-xl border border-slate-200 p-12 text-center">
            <svg class="w-12 h-12 text-slate-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            <h3 class="text-sm font-bold text-slate-800">No approved programs found</h3>
            <p class="text-xs text-slate-500 mt-1">Try adjusting your division filter or search keyword.</p>
        </div>
    <?php else: ?>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <?php foreach ($programs as $prog): ?>
                <div class="bg-white rounded-xl border border-slate-200 shadow-xs hover:border-blue-300 transition-all flex flex-col justify-between overflow-hidden">
                    <div class="p-6">
                        <div class="flex items-start justify-between gap-3 mb-3">
                            <h3 class="text-base font-bold text-slate-900 leading-snug">
                                <?= esc($prog['name']) ?>
                                <?php if (!empty($prog['acronym']) && $prog['acronym'] !== '—'): ?>
                                    <span class="text-blue-700 font-semibold">(<?= esc($prog['acronym']) ?>)</span>
                                <?php endif; ?>
                            </h3>
                            <span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200 shrink-0">
                                <?= esc($prog['contactDivision']) ?>
                            </span>
                        </div>

                        <p class="text-xs text-slate-600 mb-4 leading-relaxed">
                            <?= esc($prog['shortDescription'] ?? $prog['description']) ?>
                        </p>

                        <!-- Target Beneficiaries & Requirements Snippet -->
                        <div class="space-y-2 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200/80 mb-4">
                            <div>
                                <span class="font-semibold text-slate-700">Target Beneficiaries:</span>
                                <span class="text-slate-600"><?= esc($prog['targetBeneficiaries'] ?? $prog['eligibility'] ?? 'OFWs in Region XII') ?></span>
                            </div>
                            <?php if (!empty($prog['contactInfo'])): ?>
                                <div>
                                    <span class="font-semibold text-slate-700">Contact Division:</span>
                                    <span class="text-slate-600"><?= esc($prog['contactInfo']) ?></span>
                                </div>
                            <?php endif; ?>
                        </div>
                    </div>

                    <div class="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span class="text-slate-500 font-medium">Last Updated: <?= esc($prog['lastUpdated'] ?? '2026-03-25') ?></span>
                        <a href="<?= base_url('services/' . $prog['id']) ?>" class="font-bold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1">
                            Full Requirements & Application &rarr;
                        </a>
                    </div>
                </div>
            <?php endforeach; ?>
        </div>
    <?php endif; ?>
</div>
