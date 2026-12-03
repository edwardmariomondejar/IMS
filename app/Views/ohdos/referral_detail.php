<div class="max-w-4xl mx-auto space-y-6">
    <div class="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
            <h1 class="text-xl font-bold text-slate-900">Referral Details &bull; <?= esc($referral['referenceNumber']) ?></h1>
            <p class="text-xs text-slate-500 mt-1">Endorsed to DMW Region XII <?= esc($referral['assignedDivision']) ?> Division</p>
        </div>
        <a href="<?= base_url('ohdos/referrals') ?>" class="text-xs font-semibold text-slate-600 hover:text-slate-800">
            &larr; Back to Referrals
        </a>
    </div>

    <!-- Official Tracking Slip Banner -->
    <div class="bg-slate-900 text-white p-6 rounded-xl shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
            <div class="text-xs text-slate-400 uppercase tracking-wider font-semibold">Special Tracking Code (Issue to OFW)</div>
            <div class="text-3xl font-black font-mono tracking-widest text-emerald-400 mt-1"><?= esc($referral['specialTrackingCode']) ?></div>
            <div class="text-[11px] text-slate-400 mt-1">Client can track progress on the public portal using this code and their Reference Number.</div>
        </div>
        <div>
            <?= ims_status_badge($referral['status']) ?>
        </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <!-- Main Referral Info -->
        <div class="md:col-span-2 space-y-6">
            <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
                <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-2">
                    Case Summary & Concern
                </h3>
                <div class="text-xs text-slate-800 bg-slate-50 p-4 rounded-lg border border-slate-200 leading-relaxed">
                    <?= nl2br(esc($referral['concern'])) ?>
                </div>

                <div class="pt-2">
                    <h4 class="text-xs font-bold uppercase tracking-wider text-blue-800 mb-1.5">Latest DMW Division Response</h4>
                    <div class="text-xs text-slate-800 bg-blue-50/60 p-4 rounded-lg border border-blue-200 leading-relaxed font-medium">
                        <?= nl2br(esc($referral['response'] ?: 'Under active evaluation by assigned division officer.')) ?>
                    </div>
                </div>

                <?php if (!empty($referral['actionTaken'])): ?>
                    <div class="pt-2">
                        <h4 class="text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Action Taken History</h4>
                        <div class="text-xs text-slate-700 bg-slate-50 p-4 rounded-lg border border-slate-200 leading-relaxed font-mono">
                            <?= nl2br(esc($referral['actionTaken'])) ?>
                        </div>
                    </div>
                <?php endif; ?>
            </div>

            <!-- Documents -->
            <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
                <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-2 mb-3">
                    Attached Supporting Documents
                </h3>
                <?php if (empty($referral['documents'])): ?>
                    <div class="text-xs text-slate-400 py-3">No supporting files attached to this intake record.</div>
                <?php else: ?>
                    <div class="space-y-2">
                        <?php foreach ($referral['documents'] as $doc): ?>
                            <div class="flex items-center justify-between p-3 rounded-lg border border-slate-200 text-xs bg-slate-50 gap-3">
                                <span class="font-medium text-slate-800 truncate"><?= esc($doc['fileName']) ?></span>
                                <div class="flex items-center gap-3 shrink-0">
                                    <span class="text-slate-500 font-mono"><?= esc($doc['fileSize']) ?></span>
                                    <?php if (!empty($doc['fileUrl'])): ?>
                                        <a href="<?= esc($doc['fileUrl']) ?>" class="font-semibold text-blue-700 hover:text-blue-900">Download</a>
                                    <?php endif; ?>
                                </div>
                            </div>
                        <?php endforeach; ?>
                    </div>
                <?php endif; ?>
            </div>
        </div>

        <!-- Sidebar Info -->
        <div class="space-y-6">
            <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-3 text-xs">
                <h3 class="font-bold uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-2">
                    Beneficiary Info
                </h3>
                <div>
                    <span class="text-slate-500">OFW Name:</span>
                    <div class="font-semibold text-slate-900 mt-0.5"><?= esc($referral['ofwName']) ?></div>
                </div>
                <div>
                    <span class="text-slate-500">Contact Number:</span>
                    <div class="font-semibold text-slate-900 mt-0.5"><?= esc($referral['ofwContact']) ?></div>
                </div>
                <div>
                    <span class="text-slate-500">Email:</span>
                    <div class="font-semibold text-slate-900 mt-0.5"><?= esc($referral['ofwEmail'] ?: 'Not provided') ?></div>
                </div>
                <div>
                    <span class="text-slate-500">Municipality:</span>
                    <div class="font-semibold text-slate-900 mt-0.5"><?= esc($referral['ofwMunicipalityCity']) ?></div>
                </div>
                <div>
                    <span class="text-slate-500">Date Endorsed:</span>
                    <div class="font-semibold text-slate-900 mt-0.5"><?= ims_format_date($referral['dateSubmitted']) ?></div>
                </div>
            </div>
        </div>
    </div>
</div>
