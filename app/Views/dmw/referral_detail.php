<div class="max-w-4xl mx-auto space-y-6">
    <div class="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
            <h1 class="text-xl font-bold text-slate-900">Manage Referral &bull; <?= esc($referral['referenceNumber']) ?></h1>
            <p class="text-xs text-slate-500 mt-1">Intake by <?= esc($referral['ohdosName']) ?> &bull; <?= esc($referral['assignedDivision']) ?> Division</p>
        </div>
        <a href="<?= base_url('dmw/referrals') ?>" class="text-xs font-semibold text-slate-600 hover:text-slate-800">
            &larr; Back to Division Queue
        </a>
    </div>

    <!-- Case Header Card -->
    <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
            <span class="text-xs text-slate-500">Current Status:</span>
            <div class="mt-1"><?= ims_status_badge($referral['status']) ?></div>
        </div>
        <div>
            <span class="text-xs text-slate-500">Date Endorsed:</span>
            <div class="text-xs font-bold text-slate-800 mt-1"><?= ims_format_date($referral['dateSubmitted']) ?></div>
        </div>
        <div>
            <span class="text-xs text-slate-500">Last Updated:</span>
            <div class="text-xs font-bold text-slate-800 mt-1"><?= ims_format_date($referral['dateUpdated']) ?></div>
        </div>
        <div>
            <span class="text-xs text-slate-500">Tracking Code:</span>
            <div class="text-xs font-mono font-bold text-blue-700 mt-1"><?= esc($referral['specialTrackingCode']) ?></div>
        </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <!-- Action Taken & Status Update Form -->
        <div class="md:col-span-2 space-y-6">
            <!-- Update Form Card -->
            <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
                <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-2 mb-4 flex items-center gap-2">
                    <span class="w-2 h-2 rounded-full bg-blue-600"></span>
                    Update Referral Action & Status
                </h3>

                <form method="post" action="<?= base_url('dmw/referrals/' . $referral['id'] . '/update') ?>" class="space-y-4">
                    <?= csrf_field() ?>

                    <div>
                        <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                            Referral Status <span class="text-rose-500">*</span>
                        </label>
                        <select name="status" required
                                class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                            <?php 
                            $statuses = ['Submitted', 'Assigned', 'Under Review', 'Action Taken', 'For Additional Information', 'Resolved'];
                            foreach ($statuses as $st): ?>
                                <option value="<?= $st ?>" <?= $referral['status'] === $st ? 'selected' : '' ?>>
                                    <?= $st ?>
                                </option>
                            <?php endforeach; ?>
                        </select>
                    </div>

                    <div>
                        <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                            Public Response / Guidance (Visible to OFW on Public Tracking) <span class="text-rose-500">*</span>
                        </label>
                        <textarea name="response" rows="3" required placeholder="Provide an official public update or instruction that the OFW will read..."
                                  class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"><?= esc($referral['response']) ?></textarea>
                    </div>

                    <div>
                        <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                            Action Taken (Intervention Details)
                        </label>
                        <textarea name="actionTaken" rows="3" placeholder="e.g. Endorsed to POLO/MWO Riyadh, scheduled conciliation conference, or enrolled in BPBH starter kit grant..."
                                  class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"><?= esc($referral['actionTaken']) ?></textarea>
                    </div>

                    <div>
                        <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                            Internal Operational Remarks
                        </label>
                        <input type="text" name="remarks" value="<?= esc($referral['remarks']) ?>" placeholder="Internal notes for division officers"
                               class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                    </div>

                    <div class="pt-2">
                        <button type="submit" class="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-lg text-sm transition-colors shadow-xs">
                            Save Operational Update
                        </button>
                    </div>
                </form>
            </div>

            <!-- Case Concern Details -->
            <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-3">
                <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-2">
                    Endorsed Concern Description
                </h3>
                <div class="text-xs text-slate-800 bg-slate-50 p-4 rounded-lg border border-slate-200 leading-relaxed">
                    <?= nl2br(esc($referral['concern'])) ?>
                </div>
            </div>
        </div>

        <!-- Sidebar Details -->
        <div class="space-y-6">
            <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-3 text-xs">
                <h3 class="font-bold uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-2">
                    Client OFW Profile
                </h3>
                <div>
                    <span class="text-slate-500">Full Name:</span>
                    <div class="font-semibold text-slate-900 mt-0.5"><?= esc($referral['ofwName']) ?></div>
                </div>
                <div>
                    <span class="text-slate-500">Contact Number:</span>
                    <div class="font-semibold text-slate-900 mt-0.5"><?= esc($referral['ofwContact']) ?></div>
                </div>
                <div>
                    <span class="text-slate-500">Email:</span>
                    <div class="font-semibold text-slate-900 mt-0.5"><?= esc($referral['ofwEmail'] ?: 'None') ?></div>
                </div>
                <div>
                    <span class="text-slate-500">Municipality / City:</span>
                    <div class="font-semibold text-slate-900 mt-0.5"><?= esc($referral['ofwMunicipalityCity']) ?></div>
                </div>
                <div>
                    <span class="text-slate-500">Endorsing OHDOS Desk:</span>
                    <div class="font-semibold text-slate-900 mt-0.5"><?= esc($referral['ohdosName']) ?></div>
                </div>
            </div>

            <!-- Attached Supporting Documents -->
            <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs text-xs space-y-2">
                <h3 class="font-bold uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-2 mb-2">
                    Attached Files
                </h3>
                <?php if (empty($referral['documents'])): ?>
                    <div class="text-slate-400 py-2">No documents attached.</div>
                <?php else: ?>
                    <?php foreach ($referral['documents'] as $doc): ?>
                        <div class="p-2.5 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-between gap-2">
                            <span class="font-medium text-slate-800 truncate mr-2"><?= esc($doc['fileName']) ?></span>
                            <div class="flex items-center gap-2 shrink-0">
                                <span class="text-slate-500 text-[10px] font-mono"><?= esc($doc['fileSize']) ?></span>
                                <?php if (!empty($doc['fileUrl'])): ?>
                                    <a href="<?= esc($doc['fileUrl']) ?>" class="text-[11px] font-semibold text-blue-700 hover:text-blue-900">Download</a>
                                <?php endif; ?>
                            </div>
                        </div>
                    <?php endforeach; ?>
                <?php endif; ?>
            </div>
        </div>
    </div>
</div>
