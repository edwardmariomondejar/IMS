<div class="space-y-8">
    <!-- Division Welcome Banner -->
    <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
            <h1 class="text-xl font-bold text-slate-900"><?= esc($division) ?> Division Operational Queue</h1>
            <p class="text-xs text-slate-500 mt-1">Logged in as <?= esc($currentUser['fullName']) ?> &bull; DMW Region XII</p>
        </div>
        <a href="<?= base_url('dmw/referrals') ?>" class="inline-flex items-center gap-2 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs rounded-lg transition-colors shadow-xs">
            <span>Manage All Assigned Referrals &rarr;</span>
        </a>
    </div>

    <!-- Metrics -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
            <div class="text-xs font-semibold text-slate-500">Division Referrals</div>
            <div class="text-2xl font-bold text-slate-900 mt-1"><?= $stats['total'] ?></div>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
            <div class="text-xs font-semibold text-amber-600">Pending Intake</div>
            <div class="text-2xl font-bold text-amber-600 mt-1"><?= $stats['pending'] ?></div>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
            <div class="text-xs font-semibold text-blue-600">Active Review</div>
            <div class="text-2xl font-bold text-blue-600 mt-1"><?= $stats['underReview'] ?></div>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
            <div class="text-xs font-semibold text-emerald-600">Resolved Cases</div>
            <div class="text-2xl font-bold text-emerald-600 mt-1"><?= $stats['resolved'] ?></div>
        </div>
    </div>

    <!-- Active Referral Queue -->
    <div class="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div class="p-5 border-b border-slate-200 flex items-center justify-between">
            <h2 class="text-sm font-bold text-slate-900">Active Division Referrals Queue</h2>
            <a href="<?= base_url('dmw/referrals') ?>" class="text-xs font-semibold text-blue-700 hover:text-blue-800">
                View Full Queue &rarr;
            </a>
        </div>

        <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
                <thead class="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider">
                    <tr>
                        <th class="px-4 py-3">Reference No.</th>
                        <th class="px-4 py-3">OFW Name</th>
                        <th class="px-4 py-3">Endorsing OHDOS</th>
                        <th class="px-4 py-3">Category</th>
                        <th class="px-4 py-3">Status</th>
                        <th class="px-4 py-3">Date Submitted</th>
                        <th class="px-4 py-3 text-right">Action</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    <?php if (empty($referrals)): ?>
                        <tr>
                            <td colspan="7" class="p-8 text-center text-slate-400">
                                No active referrals assigned to the <?= esc($division) ?> division at this time.
                            </td>
                        </tr>
                    <?php else: ?>
                        <?php foreach ($referrals as $ref): ?>
                            <tr class="hover:bg-slate-50/80 transition-colors">
                                <td class="px-4 py-3 font-mono font-bold text-blue-700">
                                    <?= esc($ref['referenceNumber']) ?>
                                </td>
                                <td class="px-4 py-3 font-medium text-slate-900">
                                    <?= esc($ref['ofwName']) ?>
                                </td>
                                <td class="px-4 py-3 text-slate-600">
                                    <?= esc($ref['ohdosName']) ?>
                                </td>
                                <td class="px-4 py-3 text-slate-600">
                                    <?= esc($ref['concernCategory']) ?>
                                </td>
                                <td class="px-4 py-3">
                                    <?= ims_status_badge($ref['status']) ?>
                                </td>
                                <td class="px-4 py-3 text-slate-500">
                                    <?= ims_format_date($ref['dateSubmitted'], 'M d, Y') ?>
                                </td>
                                <td class="px-4 py-3 text-right">
                                    <a href="<?= base_url('dmw/referrals/' . $ref['id']) ?>" 
                                       class="px-2.5 py-1 rounded bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold transition-colors">
                                        Take Action
                                    </a>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                    <?php endif; ?>
                </tbody>
            </table>
        </div>
    </div>
</div>
