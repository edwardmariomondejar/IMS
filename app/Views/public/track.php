<div class="max-w-3xl mx-auto space-y-8">
    <div class="text-center max-w-xl mx-auto">
        <h1 class="text-2xl sm:text-3xl font-bold text-slate-900">Track My Concern</h1>
        <p class="text-xs sm:text-sm text-slate-600 mt-2">
            Enter your official Reference Number and Special Tracking Code issued by your OHDOS Desk Officer to view real-time actions taken by DMW Region XII.
        </p>
    </div>

    <!-- Query Form Card -->
    <div class="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-xs">
        <form method="post" action="<?= base_url('track') ?>" class="space-y-4">
            <?= csrf_field() ?>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                        Reference Number <span class="text-rose-500">*</span>
                    </label>
                    <input type="text" name="referenceNumber" required 
                           value="<?= esc($refNumber ?? '') ?>" 
                           placeholder="e.g. DMW12-2026-000001"
                           class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono uppercase">
                    <p class="text-[11px] text-slate-400 mt-1">Given upon initial desk endorsement</p>
                </div>

                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                        Special Tracking Code <span class="text-rose-500">*</span>
                    </label>
                    <input type="text" name="specialTrackingCode" required 
                           value="<?= esc($trackingCode ?? '') ?>" 
                           placeholder="e.g. 6-Character Code"
                           class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono uppercase">
                    <p class="text-[11px] text-slate-400 mt-1">Found on your tracking slip</p>
                </div>
            </div>

            <div class="pt-2">
                <button type="submit" class="w-full sm:w-auto px-6 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-lg text-sm transition-colors shadow-xs">
                    Verify & View Status
                </button>
            </div>
        </form>
    </div>

    <!-- Error Notice -->
    <?php if (!empty($error)): ?>
        <div class="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-xl text-xs sm:text-sm font-medium flex items-start gap-3">
            <svg class="w-5 h-5 text-rose-600 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
            <div><?= esc($error) ?></div>
        </div>
    <?php endif; ?>

    <!-- Tracking Result Display -->
    <?php if (!empty($result)): ?>
        <div class="bg-white rounded-xl border border-slate-200 shadow-md overflow-hidden">
            <div class="bg-slate-900 text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <div class="text-xs text-slate-400 font-mono">Reference No.</div>
                    <div class="text-base font-bold font-mono text-emerald-400"><?= esc($result['referenceNumber']) ?></div>
                </div>
                <div>
                    <?= ims_status_badge($result['status']) ?>
                </div>
            </div>

            <div class="p-6 sm:p-8 space-y-6">
                <!-- OFW & Case Overview -->
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-lg border border-slate-200">
                    <div>
                        <span class="text-slate-500">OFW Beneficiary:</span>
                        <div class="font-bold text-slate-900 mt-0.5"><?= esc($result['ofwName']) ?></div>
                    </div>
                    <div>
                        <span class="text-slate-500">Municipality / City:</span>
                        <div class="font-bold text-slate-900 mt-0.5"><?= esc($result['ofwMunicipalityCity'] ?? 'Region XII') ?></div>
                    </div>
                    <div>
                        <span class="text-slate-500">Assigned Division:</span>
                        <div class="font-bold text-blue-700 mt-0.5"><?= esc($result['assignedDivision']) ?> Division</div>
                    </div>
                    <div>
                        <span class="text-slate-500">Concern Category:</span>
                        <div class="font-bold text-slate-900 mt-0.5"><?= esc($result['concernCategory']) ?></div>
                    </div>
                </div>

                <!-- Concern Details -->
                <div>
                    <h4 class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Submitted Concern Summary</h4>
                    <p class="text-xs sm:text-sm text-slate-800 bg-white p-3 rounded-lg border border-slate-200 leading-relaxed">
                        <?= nl2br(esc($result['concern'])) ?>
                    </p>
                </div>

                <!-- Official DMW Response / Remarks -->
                <div class="border-t border-slate-200 pt-5">
                    <h4 class="text-xs font-bold uppercase tracking-wider text-blue-800 mb-2 flex items-center gap-2">
                        <span class="w-2 h-2 rounded-full bg-blue-600"></span>
                        Official DMW Region XII Action & Remarks
                    </h4>
                    <div class="p-4 rounded-lg bg-blue-50/60 border border-blue-200 text-xs sm:text-sm text-slate-800 leading-relaxed font-medium">
                        <?= nl2br(esc($result['response'] ?: 'Your referral is actively undergoing evaluation by the designated division officer.')) ?>
                    </div>
                    <div class="mt-2 text-[11px] text-slate-500 text-right">
                        Last Updated: <?= ims_format_date($result['dateUpdated']) ?>
                    </div>
                </div>

                <!-- Resolved Feedback CTA -->
                <?php if ($result['status'] === 'Resolved'): ?>
                    <div class="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div>
                            <div class="text-xs font-bold text-emerald-900">Case Resolved</div>
                            <div class="text-[11px] text-emerald-700">How was your service experience? Please submit a quick satisfaction feedback rating.</div>
                        </div>
                        <a href="<?= base_url('feedback?ref=' . urlencode($result['referenceNumber'])) ?>" 
                           class="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-semibold text-xs rounded-lg transition-colors shrink-0">
                            Give Feedback &rarr;
                        </a>
                    </div>
                <?php endif; ?>
            </div>
        </div>
    <?php endif; ?>
</div>
