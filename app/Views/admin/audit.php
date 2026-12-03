<div class="space-y-6">
    <div class="border-b border-slate-200 pb-4">
        <h1 class="text-xl font-bold text-slate-900">System Audit Trail & Client Feedback Registry</h1>
        <p class="text-xs text-slate-500 mt-1">Operational integrity logging for referrals and citizen satisfaction responses</p>
    </div>

    <!-- Client Feedbacks Section -->
    <div class="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div class="p-5 border-b border-slate-200">
            <h2 class="text-sm font-bold text-slate-900">Citizen Satisfaction Responses (Feedbacks)</h2>
        </div>
        <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
                <thead class="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider">
                    <tr>
                        <th class="px-4 py-3">Reference No.</th>
                        <th class="px-4 py-3">Client Name</th>
                        <th class="px-4 py-3">Rating</th>
                        <th class="px-4 py-3">Appreciated Aspects</th>
                        <th class="px-4 py-3">Suggestions / Improvement</th>
                        <th class="px-4 py-3">Date Submitted</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    <?php if (empty($feedbacks)): ?>
                        <tr>
                            <td colspan="6" class="p-8 text-center text-slate-400">No client feedback records submitted yet.</td>
                        </tr>
                    <?php else: ?>
                        <?php foreach ($feedbacks as $fb): ?>
                            <tr class="hover:bg-slate-50/80 transition-colors">
                                <td class="px-4 py-3 font-mono font-bold text-blue-700"><?= esc($fb['referenceNumber']) ?></td>
                                <td class="px-4 py-3 font-medium text-slate-900"><?= esc($fb['ofwName']) ?></td>
                                <td class="px-4 py-3">
                                    <span class="inline-flex items-center px-2 py-0.5 rounded text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                        <?= esc($fb['satisfactionRating']) ?> ★ (<?= esc($fb['overallRating']) ?>)
                                    </span>
                                </td>
                                <td class="px-4 py-3 text-slate-700 max-w-xs"><?= esc($fb['whatTheyAppreciated'] ?: '—') ?></td>
                                <td class="px-4 py-3 text-slate-600 max-w-xs"><?= esc($fb['suggestions'] ?: ($fb['whatCanBeImproved'] ?: '—')) ?></td>
                                <td class="px-4 py-3 text-slate-500 font-mono"><?= ims_format_date($fb['dateSubmitted']) ?></td>
                            </tr>
                        <?php endforeach; ?>
                    <?php endif; ?>
                </tbody>
            </table>
        </div>
    </div>
</div>
