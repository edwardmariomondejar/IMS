<div class="space-y-6">
    <!-- Admin Settings Tabs Navigation -->
    <div class="border-b border-slate-200">
        <nav class="flex space-x-6 text-sm font-medium">
            <a href="<?= base_url('admin/settings/divisions') ?>" 
               class="border-b-2 pb-3 px-1 text-blue-700 font-bold border-blue-700 flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-blue-700"></span>
                1. Operating Divisions
            </a>
            <a href="<?= base_url('admin/settings/programs') ?>" 
               class="border-b-2 pb-3 px-1 text-slate-500 hover:text-slate-800 border-transparent transition-colors flex items-center gap-2">
                2. Approved DMW Program Information
            </a>
        </nav>
    </div>

    <!-- Header & Action -->
    <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
            <h1 class="text-xl font-bold text-slate-900">Manage DMW Operating Divisions</h1>
            <p class="text-xs text-slate-500 mt-1">Single source of truth for referral routing, personnel assignment, and services categorization</p>
        </div>
        <button type="button" onclick="openAddDivisionModal()" 
                class="px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs rounded-lg transition-colors shadow-xs flex items-center gap-1.5 shrink-0">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
            <span>Add Operating Division</span>
        </button>
    </div>

    <!-- Divisions Table -->
    <div class="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
                <thead class="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider">
                    <tr>
                        <th class="px-4 py-3">Division Name</th>
                        <th class="px-4 py-3">Code</th>
                        <th class="px-4 py-3">Description</th>
                        <th class="px-4 py-3">Focal Person / Email</th>
                        <th class="px-4 py-3">Status</th>
                        <th class="px-4 py-3 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    <?php foreach ($divisions as $div): ?>
                        <tr class="hover:bg-slate-50/80 transition-colors">
                            <td class="px-4 py-3 font-bold text-slate-900">
                                <?= esc($div['name']) ?>
                            </td>
                            <td class="px-4 py-3 font-mono font-semibold text-blue-700">
                                <?= esc($div['code'] ?? '—') ?>
                            </td>
                            <td class="px-4 py-3 text-slate-600 max-w-sm">
                                <?= esc($div['description']) ?>
                            </td>
                            <td class="px-4 py-3 text-slate-700">
                                <div class="font-medium"><?= esc($div['focalPerson'] ?: '—') ?></div>
                                <div class="text-[11px] text-slate-500 font-mono"><?= esc($div['email'] ?: '—') ?></div>
                            </td>
                            <td class="px-4 py-3">
                                <?= ims_status_badge($div['status']) ?>
                            </td>
                            <td class="px-4 py-3 text-right space-x-1">
                                <button type="button" 
                                        onclick='openEditDivisionModal(<?= json_encode($div) ?>)'
                                        class="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors">
                                    Edit
                                </button>
                                <form method="post" action="<?= base_url('admin/settings/divisions/' . $div['id'] . '/toggle') ?>" class="inline">
                                    <?= csrf_field() ?>
                                    <button type="submit" 
                                            class="px-2.5 py-1 rounded text-xs font-semibold transition-colors <?= $div['status'] === 'Active' ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200' ?>">
                                        <?= $div['status'] === 'Active' ? 'Deactivate' : 'Activate' ?>
                                    </button>
                                </form>
                            </td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    </div>
</div>

<!-- Modal: Add Division -->
<div id="addDivisionModal" class="fixed inset-0 z-50 hidden bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
    <div class="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 class="text-sm font-bold text-slate-900">Add New Operating Division</h3>
            <button type="button" onclick="closeAddDivisionModal()" class="text-slate-400 hover:text-slate-600 text-lg">&times;</button>
        </div>

        <form method="post" action="<?= base_url('admin/settings/divisions') ?>" class="space-y-4">
            <?= csrf_field() ?>
            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Division Name <span class="text-rose-500">*</span>
                </label>
                <input type="text" name="name" required placeholder="e.g. Protection"
                       class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
            </div>

            <div class="grid grid-cols-2 gap-3">
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                        Division Code
                    </label>
                    <input type="text" name="code" placeholder="e.g. PROT"
                           class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono uppercase">
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                        Official Email
                    </label>
                    <input type="email" name="email" placeholder="division@dmw.gov.ph"
                           class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                </div>
            </div>

            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Designated Focal Person
                </label>
                <input type="text" name="focalPerson" placeholder="e.g. Officer Maria Santos"
                       class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
            </div>

            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Functional Description <span class="text-rose-500">*</span>
                </label>
                <textarea name="description" rows="3" required placeholder="Describe responsibilities and areas of jurisdiction..."
                          class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"></textarea>
            </div>

            <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onclick="closeAddDivisionModal()" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-xs transition-colors">
                    Cancel
                </button>
                <button type="submit" class="px-5 py-2 bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-lg text-xs transition-colors shadow-xs">
                    Save Division
                </button>
            </div>
        </form>
    </div>
</div>

<!-- Modal: Edit Division -->
<div id="editDivisionModal" class="fixed inset-0 z-50 hidden bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
    <div class="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-lg w-full p-6 space-y-4">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 class="text-sm font-bold text-slate-900">Edit Operating Division</h3>
            <button type="button" onclick="closeEditDivisionModal()" class="text-slate-400 hover:text-slate-600 text-lg">&times;</button>
        </div>

        <form id="editDivisionForm" method="post" action="" class="space-y-4">
            <?= csrf_field() ?>
            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Division Name <span class="text-rose-500">*</span>
                </label>
                <input type="text" id="editDivName" name="name" required
                       class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
            </div>

            <div class="grid grid-cols-2 gap-3">
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                        Division Code
                    </label>
                    <input type="text" id="editDivCode" name="code"
                           class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono uppercase">
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                        Official Email
                    </label>
                    <input type="email" id="editDivEmail" name="email"
                           class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                </div>
            </div>

            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Designated Focal Person
                </label>
                <input type="text" id="editDivFocal" name="focalPerson"
                       class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
            </div>

            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Functional Description <span class="text-rose-500">*</span>
                </label>
                <textarea id="editDivDesc" name="description" rows="3" required
                          class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"></textarea>
            </div>

            <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onclick="closeEditDivisionModal()" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-xs transition-colors">
                    Cancel
                </button>
                <button type="submit" class="px-5 py-2 bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-lg text-xs transition-colors shadow-xs">
                    Update Division
                </button>
            </div>
        </form>
    </div>
</div>

<script>
function openAddDivisionModal() {
    document.getElementById('addDivisionModal').classList.remove('hidden');
}
function closeAddDivisionModal() {
    document.getElementById('addDivisionModal').classList.add('hidden');
}
function openEditDivisionModal(div) {
    document.getElementById('editDivisionForm').action = '<?= base_url('admin/settings/divisions/') ?>' + div.id + '/update';
    document.getElementById('editDivName').value = div.name || '';
    document.getElementById('editDivCode').value = div.code || '';
    document.getElementById('editDivEmail').value = div.email || '';
    document.getElementById('editDivFocal').value = div.focalPerson || '';
    document.getElementById('editDivDesc').value = div.description || '';
    document.getElementById('editDivisionModal').classList.remove('hidden');
}
function closeEditDivisionModal() {
    document.getElementById('editDivisionModal').classList.add('hidden');
}
</script>
