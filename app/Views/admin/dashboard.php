<div class="space-y-8">
    <!-- Admin Header -->
    <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
            <h1 class="text-xl font-bold text-slate-900">System Administration Overview</h1>
            <p class="text-xs text-slate-500 mt-1">DMW Region XII Inquiry Management System &bull; System Monitoring & Governance</p>
        </div>
        <div class="flex items-center gap-2">
            <a href="<?= base_url('admin/settings/divisions') ?>" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors border border-slate-300">
                Divisions
            </a>
            <a href="<?= base_url('admin/settings/programs') ?>" class="px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg transition-colors shadow-xs">
                Approved Programs
            </a>
        </div>
    </div>

    <!-- Metrics -->
    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div class="text-[11px] font-semibold text-slate-500">Total Referrals</div>
            <div class="text-xl font-bold text-slate-900 mt-1"><?= $stats['totalReferrals'] ?></div>
        </div>
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div class="text-[11px] font-semibold text-emerald-600">Resolved Cases</div>
            <div class="text-xl font-bold text-emerald-600 mt-1"><?= $stats['resolvedCount'] ?></div>
        </div>
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div class="text-[11px] font-semibold text-blue-600">Resolution Rate</div>
            <div class="text-xl font-bold text-blue-600 mt-1"><?= $stats['resolutionRate'] ?>%</div>
        </div>
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div class="text-[11px] font-semibold text-purple-600">Active Users</div>
            <div class="text-xl font-bold text-purple-600 mt-1"><?= $stats['totalUsers'] ?></div>
        </div>
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div class="text-[11px] font-semibold text-indigo-600">Operating Divisions</div>
            <div class="text-xl font-bold text-indigo-600 mt-1"><?= $stats['totalDivisions'] ?></div>
        </div>
        <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
            <div class="text-[11px] font-semibold text-teal-600">Approved Programs</div>
            <div class="text-xl font-bold text-teal-600 mt-1"><?= $stats['totalPrograms'] ?></div>
        </div>
    </div>

    <!-- Recent System Activity -->
    <div class="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div class="p-5 border-b border-slate-200 flex items-center justify-between">
            <h2 class="text-sm font-bold text-slate-900">Recent Inter-Agency Referrals</h2>
            <a href="<?= base_url('admin/audit') ?>" class="text-xs font-semibold text-blue-700 hover:text-blue-800">
                View Audit Trail &rarr;
            </a>
        </div>

        <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
                <thead class="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider">
                    <tr>
                        <th class="px-4 py-3">Reference No.</th>
                        <th class="px-4 py-3">OFW Name</th>
                        <th class="px-4 py-3">Assigned Division</th>
                        <th class="px-4 py-3">Originating Desk</th>
                        <th class="px-4 py-3">Status</th>
                        <th class="px-4 py-3">Last Updated</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    <?php foreach ($recentReferrals as $ref): ?>
                        <tr class="hover:bg-slate-50/80 transition-colors">
                            <td class="px-4 py-3 font-mono font-bold text-blue-700"><?= esc($ref['referenceNumber']) ?></td>
                            <td class="px-4 py-3 font-medium text-slate-900"><?= esc($ref['ofwName']) ?></td>
                            <td class="px-4 py-3 text-slate-700 font-medium"><?= esc($ref['assignedDivision']) ?></td>
                            <td class="px-4 py-3 text-slate-600"><?= esc($ref['ohdosName']) ?></td>
                            <td class="px-4 py-3"><?= ims_status_badge($ref['status']) ?></td>
                            <td class="px-4 py-3 text-slate-500"><?= ims_format_date($ref['dateUpdated']) ?></td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    </div>
</div>
