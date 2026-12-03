<div class="max-w-4xl mx-auto space-y-6">
    <!-- Breadcrumb -->
    <nav class="flex items-center gap-2 text-xs text-slate-500">
        <a href="<?= base_url('services') ?>" class="hover:text-blue-700">DMW Approved Programs</a>
        <span>/</span>
        <span class="text-slate-800 font-medium"><?= esc($program['name']) ?></span>
    </nav>

    <!-- Header Card -->
    <div class="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-xs">
        <div class="flex flex-wrap items-center justify-between gap-4 mb-4">
            <span class="text-xs font-semibold px-3 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                <?= esc($program['contactDivision']) ?> Division
            </span>
            <span class="text-xs text-slate-500">
                Official Record: <?= esc($program['id']) ?> &bull; Updated: <?= esc($program['lastUpdated'] ?? '2026-03-25') ?>
            </span>
        </div>

        <h1 class="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">
            <?= esc($program['name']) ?>
            <?php if (!empty($program['acronym']) && $program['acronym'] !== '—'): ?>
                <span class="text-blue-700 font-semibold">(<?= esc($program['acronym']) ?>)</span>
            <?php endif; ?>
        </h1>

        <p class="text-sm text-slate-600 mt-4 leading-relaxed">
            <?= esc($program['fullDescription'] ?? $program['description']) ?>
        </p>
    </div>

    <!-- Structured Content Sections -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <!-- Target Beneficiaries -->
        <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
            <h3 class="text-sm font-bold uppercase tracking-wider text-slate-900 mb-3 flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-blue-600"></span>
                Who May Avail / Target Beneficiaries
            </h3>
            <p class="text-xs text-slate-700 leading-relaxed">
                <?= nl2br(esc($program['targetBeneficiaries'] ?? $program['eligibility'] ?? 'OFWs in Region XII')) ?>
            </p>
        </div>

        <!-- Services Provided -->
        <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
            <h3 class="text-sm font-bold uppercase tracking-wider text-slate-900 mb-3 flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-emerald-600"></span>
                Services / Assistance Provided
            </h3>
            <div class="text-xs text-slate-700 leading-relaxed space-y-1">
                <?= nl2br(esc($program['servicesProvided'] ?? (is_array($program['benefits'] ?? null) ? implode("\n", $program['benefits']) : 'Assistance packages per DMW guidelines.'))) ?>
            </div>
        </div>

        <!-- Basic Requirements -->
        <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs md:col-span-2">
            <h3 class="text-sm font-bold uppercase tracking-wider text-slate-900 mb-3 flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-amber-500"></span>
                Basic Documentary Requirements
            </h3>
            <div class="text-xs text-slate-700 leading-relaxed bg-slate-50 p-4 rounded-lg border border-slate-200 font-mono whitespace-pre-wrap">
<?= esc($program['basicRequirementsText'] ?? (is_array($program['requirements'] ?? null) ? implode("\n", $program['requirements']) : 'Standard government identification and proof of OFW status.')) ?>
            </div>
        </div>

        <!-- How to Apply -->
        <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
            <h3 class="text-sm font-bold uppercase tracking-wider text-slate-900 mb-3 flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-purple-600"></span>
                How to Apply / Avail
            </h3>
            <p class="text-xs text-slate-700 leading-relaxed">
                <?= nl2br(esc($program['howToApply'] ?? 'Coordinate with your assigned OHDOS desk officer or DMW Regional Office XII.')) ?>
            </p>
        </div>

        <!-- Contact & Referral -->
        <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
            <h3 class="text-sm font-bold uppercase tracking-wider text-slate-900 mb-3 flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-indigo-600"></span>
                Contact / Referral Information
            </h3>
            <p class="text-xs text-slate-700 leading-relaxed">
                <?= nl2br(esc($program['contactInfo'] ?? 'DMW Regional Office XII Welfare and Reintegration Division.')) ?>
            </p>
            <div class="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                <a href="<?= base_url('ohdos-directory') ?>" class="text-xs font-semibold text-blue-700 hover:underline">
                    Locate Nearest OHDOS &rarr;
                </a>
                <a href="<?= base_url('chatbot') ?>" class="text-xs font-semibold text-indigo-700 hover:underline">
                    Ask MAYA about this &rarr;
                </a>
            </div>
        </div>
    </div>
</div>
