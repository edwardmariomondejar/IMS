<div class="space-y-6">
    <div class="border-b border-slate-200 pb-4">
        <h1 class="text-xl font-bold text-slate-900"><?= esc($division) ?> Division Referral Registry</h1>
        <p class="text-xs text-slate-500 mt-1">Full operational list of cases routed to DMW Region XII <?= esc($division) ?> Division</p>
    </div>

    <!-- Referral Table -->
    <div class="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
                <thead class="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider">
                    <tr>
                        <th class="px-4 py-3">Reference No.</th>
                        <th class="px-4 py-3">OFW Name</th>
                        <th class="px-4 py-3">Municipality</th>
                        <th class="px-4 py-3">Endorsing OHDOS</th>
                        <th class="px-4 py-3">Category</th>
                        <th class="px-4 py-3">Status</th>
                        <th class="px-4 py-3">Date Submitted</th>
                        <th class="px-4 py-3 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    <?php if (empty($referrals)): ?>
                        <tr>
                            <td colspan="8" class="p-8 text-center text-slate-400">
                                No referrals assigned to this division.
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
                                    <?= esc($ref['ofwMunicipalityCity']) ?>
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
                                        Review & Update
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
