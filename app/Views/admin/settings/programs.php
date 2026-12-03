<div class="space-y-6">
    <!-- Admin Settings Tabs Navigation -->
    <div class="border-b border-slate-200">
        <nav class="flex space-x-6 text-sm font-medium">
            <a href="<?= base_url('admin/settings/divisions') ?>" 
               class="border-b-2 pb-3 px-1 text-slate-500 hover:text-slate-800 border-transparent transition-colors flex items-center gap-2">
                1. Operating Divisions
            </a>
            <a href="<?= base_url('admin/settings/programs') ?>" 
               class="border-b-2 pb-3 px-1 text-blue-700 font-bold border-blue-700 flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-blue-700"></span>
                2. Approved DMW Program Information
            </a>
        </nav>
    </div>

    <!-- Header & Action -->
    <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
            <h1 class="text-xl font-bold text-slate-900">Approved DMW Program Information</h1>
            <p class="text-xs text-slate-500 mt-1">Single source of truth powering the Public Services catalog and Ask MAYA Chatbot knowledge base</p>
        </div>
        <button type="button" onclick="openAddProgramModal()" 
                class="px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs rounded-lg transition-colors shadow-xs flex items-center gap-1.5 shrink-0">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
            <span>+ Add Approved Program</span>
        </button>
    </div>

    <!-- Programs Table -->
    <div class="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
                <thead class="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase tracking-wider">
                    <tr>
                        <th class="px-4 py-3">Program Name</th>
                        <th class="px-4 py-3">Acronym</th>
                        <th class="px-4 py-3">Program Focals</th>
                        <th class="px-4 py-3">Division</th>
                        <th class="px-4 py-3">Target Beneficiaries</th>
                        <th class="px-4 py-3">Status</th>
                        <th class="px-4 py-3">Last Updated</th>
                        <th class="px-4 py-3 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    <?php foreach ($programs as $prog): ?>
                        <tr class="hover:bg-slate-50/80 transition-colors">
                            <td class="px-4 py-3 font-bold text-slate-900 max-w-xs">
                                <div><?= esc($prog['name']) ?></div>
                                <div class="text-[11px] text-slate-500 line-clamp-1 font-normal"><?= esc($prog['shortDescription'] ?? $prog['description']) ?></div>
                            </td>
                            <td class="px-4 py-3 font-mono font-semibold text-blue-700">
                                <?= esc($prog['acronym']) ?>
                            </td>
                            <td class="px-4 py-3 text-slate-700">
                                <?php 
                                $focals = $prog['focals'] ?? [];
                                if (!empty($focals)): 
                                ?>
                                    <div class="flex flex-wrap gap-1 max-w-xs">
                                        <?php foreach ($focals as $f): ?>
                                            <span class="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-800 border border-slate-200">
                                                <span class="font-semibold"><?= esc($f['fullName']) ?></span>
                                                <?php if (!empty($f['division'])): ?>
                                                    <span class="text-[10px] text-slate-500 ml-1">(<?= esc($f['division']) ?>)</span>
                                                <?php endif; ?>
                                            </span>
                                        <?php endforeach; ?>
                                    </div>
                                <?php else: ?>
                                    <span class="inline-flex items-center text-[10px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-300 font-medium">
                                        No assigned focal
                                    </span>
                                <?php endif; ?>
                            </td>
                            <td class="px-4 py-3 text-slate-700">
                                <?= esc($prog['contactDivision']) ?>
                            </td>
                            <td class="px-4 py-3 text-slate-600 max-w-xs line-clamp-2">
                                <?= esc($prog['targetBeneficiaries'] ?? $prog['eligibility'] ?? 'OFWs in Region XII') ?>
                            </td>
                            <td class="px-4 py-3">
                                <?= ims_status_badge($prog['status'] ?? 'Active') ?>
                            </td>
                            <td class="px-4 py-3 text-slate-500 font-mono">
                                <?= esc($prog['lastUpdated'] ?? '2026-03-25') ?>
                            </td>
                            <td class="px-4 py-3 text-right space-x-1">
                                <button type="button" 
                                        onclick='openEditProgramModal(<?= json_encode($prog) ?>)'
                                        class="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors">
                                    Edit
                                </button>
                                <form method="post" action="<?= base_url('admin/settings/programs/' . $prog['id'] . '/toggle') ?>" class="inline">
                                    <?= csrf_field() ?>
                                    <button type="submit" 
                                            class="px-2.5 py-1 rounded text-xs font-semibold transition-colors <?= ($prog['status'] ?? 'Active') === 'Active' ? 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200' ?>">
                                        <?= ($prog['status'] ?? 'Active') === 'Active' ? 'Deactivate' : 'Activate' ?>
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

<!-- Modal: Add Program -->
<div id="addProgramModal" class="fixed inset-0 z-50 hidden bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
    <div class="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full p-6 space-y-4 my-8 max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 class="text-sm font-bold text-slate-900">Add Approved DMW Program Record</h3>
            <button type="button" onclick="closeAddProgramModal()" class="text-slate-400 hover:text-slate-600 text-lg">&times;</button>
        </div>

        <form method="post" action="<?= base_url('admin/settings/programs') ?>" class="space-y-4">
            <?= csrf_field() ?>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div class="sm:col-span-2">
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                        1. Program Name <span class="text-rose-500">*</span>
                    </label>
                    <input type="text" name="name" required placeholder="e.g. Balik Pinay, Balik Hanapbuhay"
                           class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500">
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                        2. Acronym
                    </label>
                    <input type="text" name="acronym" placeholder="e.g. BPBH (or —)"
                           class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono">
                </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div class="sm:col-span-2">
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                        Program Focals (Authorized DMW Personnel)
                    </label>
                    <div class="p-3 bg-slate-50 border border-slate-300 rounded-lg max-h-36 overflow-y-auto space-y-1.5">
                        <?php foreach ($focalUsers as $u): ?>
                            <label class="flex items-center gap-2 text-xs text-slate-800 hover:bg-white p-1 rounded cursor-pointer">
                                <input type="checkbox" name="program_focal_ids[]" value="<?= esc($u['id']) ?>"
                                       class="rounded border-slate-300 text-blue-900 focus:ring-blue-800">
                                <span>
                                    <strong class="text-slate-900"><?= esc($u['fullName']) ?></strong>
                                    <span class="text-slate-500 text-[11px]">(<?= esc($u['division'] ?? $u['role']) ?>)</span>
                                </span>
                            </label>
                        <?php endforeach; ?>
                    </div>
                    <p class="text-[10px] text-slate-500 mt-1">Select one or multiple DMW personnel as designated Program Focals.</p>
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                        Managing Division
                    </label>
                    <select name="contactDivision" class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500">
                        <?php foreach ($divisions as $d): ?>
                            <option value="<?= esc($d['name']) ?>"><?= esc($d['name']) ?> Division</option>
                        <?php endforeach; ?>
                    </select>
                </div>
            </div>

            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    3. Short Description <span class="text-rose-500">*</span>
                </label>
                <input type="text" name="shortDescription" required placeholder="One sentence summary for catalog listings and cards..."
                       class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500">
            </div>

            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    4. Full Description <span class="text-rose-500">*</span>
                </label>
                <textarea name="fullDescription" rows="3" required placeholder="Comprehensive background and policy mandate..."
                          class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
            </div>

            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    5. Who May Avail / Target Beneficiaries <span class="text-rose-500">*</span>
                </label>
                <textarea name="targetBeneficiaries" rows="2" required placeholder="Specific qualifications, distress criteria, professions..."
                          class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
            </div>

            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    6. Basic Documentary Requirements <span class="text-rose-500">*</span>
                </label>
                <textarea name="basicRequirementsText" rows="3" required placeholder="Bullet points of valid IDs, certifications, passport requirements..."
                          class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"></textarea>
            </div>

            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    7. Services / Assistance Provided <span class="text-rose-500">*</span>
                </label>
                <textarea name="servicesProvided" rows="2" required placeholder="Grants, starter kits, flights, legal aid, teaching items..."
                          class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                        8. How to Apply / Avail <span class="text-rose-500">*</span>
                    </label>
                    <textarea name="howToApply" rows="2" required placeholder="Steps to apply via OHDOS desk or regional division..."
                              class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                        9. Contact / Referral Information <span class="text-rose-500">*</span>
                    </label>
                    <textarea name="contactInfo" rows="2" required placeholder="Focal division, official email, direct hotline..."
                              class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
                </div>
            </div>

            <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onclick="closeAddProgramModal()" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-xs transition-colors">
                    Cancel
                </button>
                <button type="submit" class="px-5 py-2 bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-lg text-xs transition-colors shadow-xs">
                    Create Approved Program
                </button>
            </div>
        </form>
    </div>
</div>

<!-- Modal: Edit Program -->
<div id="editProgramModal" class="fixed inset-0 z-50 hidden bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
    <div class="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-2xl w-full p-6 space-y-4 my-8 max-h-[90vh] overflow-y-auto">
        <div class="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 class="text-sm font-bold text-slate-900">Edit Approved DMW Program Record</h3>
            <button type="button" onclick="closeEditProgramModal()" class="text-slate-400 hover:text-slate-600 text-lg">&times;</button>
        </div>

        <form id="editProgramForm" method="post" action="" class="space-y-4">
            <?= csrf_field() ?>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div class="sm:col-span-2">
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                        1. Program Name <span class="text-rose-500">*</span>
                    </label>
                    <input type="text" id="editProgName" name="name" required
                           class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500">
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                        2. Acronym
                    </label>
                    <input type="text" id="editProgAcronym" name="acronym"
                           class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono">
                </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div class="sm:col-span-2">
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                        Program Focals (Authorized DMW Personnel)
                    </label>
                    <div class="p-3 bg-slate-50 border border-slate-300 rounded-lg max-h-36 overflow-y-auto space-y-1.5" id="editProgFocalsContainer">
                        <?php foreach ($focalUsers as $u): ?>
                            <label class="flex items-center gap-2 text-xs text-slate-800 hover:bg-white p-1 rounded cursor-pointer">
                                <input type="checkbox" name="program_focal_ids[]" value="<?= esc($u['id']) ?>"
                                       class="edit-focal-checkbox rounded border-slate-300 text-blue-900 focus:ring-blue-800">
                                <span>
                                    <strong class="text-slate-900"><?= esc($u['fullName']) ?></strong>
                                    <span class="text-slate-500 text-[11px]">(<?= esc($u['division'] ?? $u['role']) ?>)</span>
                                </span>
                            </label>
                        <?php endforeach; ?>
                    </div>
                    <p class="text-[10px] text-slate-500 mt-1">Select one or multiple DMW personnel as designated Program Focals.</p>
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                        Managing Division
                    </label>
                    <select id="editProgDiv" name="contactDivision" class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500">
                        <?php foreach ($divisions as $d): ?>
                            <option value="<?= esc($d['name']) ?>"><?= esc($d['name']) ?> Division</option>
                        <?php endforeach; ?>
                    </select>
                </div>
            </div>

            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    3. Short Description <span class="text-rose-500">*</span>
                </label>
                <input type="text" id="editProgShort" name="shortDescription" required
                       class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500">
            </div>

            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    4. Full Description <span class="text-rose-500">*</span>
                </label>
                <textarea id="editProgFull" name="fullDescription" rows="3" required
                          class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
            </div>

            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    5. Who May Avail / Target Beneficiaries <span class="text-rose-500">*</span>
                </label>
                <textarea id="editProgTarget" name="targetBeneficiaries" rows="2" required
                          class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
            </div>

            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    6. Basic Documentary Requirements <span class="text-rose-500">*</span>
                </label>
                <textarea id="editProgReqs" name="basicRequirementsText" rows="3" required
                          class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"></textarea>
            </div>

            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                    7. Services / Assistance Provided <span class="text-rose-500">*</span>
                </label>
                <textarea id="editProgServices" name="servicesProvided" rows="2" required
                          class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                        8. How to Apply / Avail <span class="text-rose-500">*</span>
                    </label>
                    <textarea id="editProgApply" name="howToApply" rows="2" required
                              class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
                </div>
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1">
                        9. Contact / Referral Information <span class="text-rose-500">*</span>
                    </label>
                    <textarea id="editProgContact" name="contactInfo" rows="2" required
                              class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"></textarea>
                </div>
            </div>

            <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button type="button" onclick="closeEditProgramModal()" class="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-lg text-xs transition-colors">
                    Cancel
                </button>
                <button type="submit" class="px-5 py-2 bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-lg text-xs transition-colors shadow-xs">
                    Update Approved Program
                </button>
            </div>
        </form>
    </div>
</div>

<script>
function openAddProgramModal() {
    document.getElementById('addProgramModal').classList.remove('hidden');
}
function closeAddProgramModal() {
    document.getElementById('addProgramModal').classList.add('hidden');
}
function openEditProgramModal(prog) {
    document.getElementById('editProgramForm').action = '<?= base_url('admin/settings/programs/') ?>' + prog.id + '/update';
    document.getElementById('editProgName').value = prog.name || '';
    document.getElementById('editProgAcronym').value = prog.acronym || '';
    const focalIds = Array.isArray(prog.focals) ? prog.focals.map(f => f.user_id || f.id) : (prog.program_focal_id ? [prog.program_focal_id] : []);
    document.querySelectorAll('.edit-focal-checkbox').forEach(cb => {
        cb.checked = focalIds.includes(cb.value);
    });
    if (document.getElementById('editProgDiv')) {
        document.getElementById('editProgDiv').value = prog.contactDivision || '';
    }
    document.getElementById('editProgShort').value = prog.shortDescription || prog.description || '';
    document.getElementById('editProgFull').value = prog.fullDescription || prog.description || '';
    document.getElementById('editProgTarget').value = prog.targetBeneficiaries || prog.eligibility || '';
    document.getElementById('editProgReqs').value = prog.basicRequirementsText || (Array.isArray(prog.requirements) ? prog.requirements.join('\n') : '');
    document.getElementById('editProgServices').value = prog.servicesProvided || (Array.isArray(prog.benefits) ? prog.benefits.join('\n') : '');
    document.getElementById('editProgApply').value = prog.howToApply || '';
    document.getElementById('editProgContact').value = prog.contactInfo || '';
    document.getElementById('editProgramModal').classList.remove('hidden');
}
function closeEditProgramModal() {
    document.getElementById('editProgramModal').classList.add('hidden');
}
</script>
