<div class="space-y-8">
    <!-- Top Welcome Banner -->
    <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
            <h1 class="text-xl font-bold text-slate-900">Welcome, <?= esc($currentUser['fullName']) ?></h1>
            <p class="text-xs text-slate-500 mt-1">LGU OFW Help Desk in One-Stop Shop (OHDOS) &bull; Official Referral Intake</p>
        </div>
        <a href="<?= base_url('ohdos/referrals/new') ?>" class="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg transition-colors shadow-xs">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
            <span>+ Create Official Referral</span>
        </a>
    </div>

    <!-- Stat Metric Cards -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
            <div class="text-xs font-semibold text-slate-500">Total Endorsed</div>
            <div class="text-2xl font-bold text-slate-900 mt-1"><?= $stats['total'] ?></div>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
            <div class="text-xs font-semibold text-amber-600">Pending Review</div>
            <div class="text-2xl font-bold text-amber-600 mt-1"><?= $stats['pending'] ?></div>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
            <div class="text-xs font-semibold text-blue-600">Action In Progress</div>
            <div class="text-2xl font-bold text-blue-600 mt-1"><?= $stats['underReview'] ?></div>
        </div>
        <div class="bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
            <div class="text-xs font-semibold text-emerald-600">Resolved Cases</div>
            <div class="text-2xl font-bold text-emerald-600 mt-1"><?= $stats['resolved'] ?></div>
        </div>
    </div>

    <!-- Recent Endorsed Referrals Table -->
    <div class="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div class="p-5 border-b border-slate-200 flex items-center justify-between">
            <h2 class="text-sm font-bold text-slate-900">Recent Endorsed Referrals</h2>
            <a href="<?= base_url('ohdos/referrals') ?>" class="text-xs font-semibold text-blue-700 hover:text-blue-800">
                View All Referrals &rarr;
            </a>
        </div>

        <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
                <thead class="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider">
                    <tr>
                        <th class="px-4 py-3">Reference No.</th>
                        <th class="px-4 py-3">OFW Name</th>
                        <th class="px-4 py-3">Concern Category</th>
                        <th class="px-4 py-3">Assigned Division</th>
                        <th class="px-4 py-3">Status</th>
                        <th class="px-4 py-3">Date Submitted</th>
                        <th class="px-4 py-3 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    <?php if (empty($referrals)): ?>
                        <tr>
                            <td colspan="7" class="p-8 text-center text-slate-400">
                                No referrals created yet. Click "+ Create Official Referral" to endorse your first case.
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
                                    <?= esc($ref['concernCategory']) ?>
                                </td>
                                <td class="px-4 py-3 text-slate-700 font-medium">
                                    <?= esc($ref['assignedDivision']) ?>
                                </td>
                                <td class="px-4 py-3">
                                    <?= ims_status_badge($ref['status']) ?>
                                </td>
                                <td class="px-4 py-3 text-slate-500">
                                    <?= ims_format_date($ref['dateSubmitted'], 'M d, Y') ?>
                                </td>
                                <td class="px-4 py-3 text-right">
                                    <a href="<?= base_url('ohdos/referrals/' . $ref['id']) ?>" 
                                       class="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors">
                                        View Details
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
