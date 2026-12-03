<div class="space-y-6">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
            <h1 class="text-xl font-bold text-slate-900">My Endorsed Referrals</h1>
            <p class="text-xs text-slate-500 mt-1">Full registry of inquiries and cases endorsed by your OHDOS desk</p>
        </div>
        <a href="<?= base_url('ohdos/referrals/new') ?>" class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg transition-colors shadow-xs">
            + New Referral
        </a>
    </div>

    <!-- Referral Registry Table -->
    <div class="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
                <thead class="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider">
                    <tr>
                        <th class="px-4 py-3">Reference No.</th>
                        <th class="px-4 py-3">Tracking Code</th>
                        <th class="px-4 py-3">OFW Name</th>
                        <th class="px-4 py-3">Category</th>
                        <th class="px-4 py-3">Assigned Division</th>
                        <th class="px-4 py-3">Status</th>
                        <th class="px-4 py-3">Date Submitted</th>
                        <th class="px-4 py-3 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    <?php if (empty($referrals)): ?>
                        <tr>
                            <td colspan="8" class="p-8 text-center text-slate-400">
                                No referrals on record for your desk.
                            </td>
                        </tr>
                    <?php else: ?>
                        <?php foreach ($referrals as $ref): ?>
                            <tr class="hover:bg-slate-50/80 transition-colors">
                                <td class="px-4 py-3 font-mono font-bold text-blue-700">
                                    <?= esc($ref['referenceNumber']) ?>
                                </td>
                                <td class="px-4 py-3 font-mono font-semibold text-slate-600">
                                    <?= esc($ref['specialTrackingCode']) ?>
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
                                        View Detail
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
