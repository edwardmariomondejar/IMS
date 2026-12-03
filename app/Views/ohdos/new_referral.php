<div class="max-w-4xl mx-auto space-y-6">
    <div class="border-b border-slate-200 pb-4 flex items-center justify-between">
        <div>
            <h1 class="text-xl font-bold text-slate-900">Endorse Official OFW Referral</h1>
            <p class="text-xs text-slate-500 mt-1">Official LGU OHDOS Desk intake into DMW Region XII Operating Divisions</p>
        </div>
        <a href="<?= base_url('ohdos/dashboard') ?>" class="text-xs font-semibold text-slate-600 hover:text-slate-800">
            &larr; Back to Dashboard
        </a>
    </div>

    <form method="post" action="<?= base_url('ohdos/referrals/create') ?>" enctype="multipart/form-data" class="space-y-6">
        <?= csrf_field() ?>

        <!-- Section 1: OFW Personal & Contact Information -->
        <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-2 flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-blue-600"></span>
                1. OFW Personal & Contact Information
            </h3>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                        OFW Full Name <span class="text-rose-500">*</span>
                    </label>
                    <input type="text" name="ofwName" required value="<?= old('ofwName') ?>" placeholder="e.g. Maria Teresa Dela Cruz"
                           class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                </div>

                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                        Contact / Mobile Number <span class="text-rose-500">*</span>
                    </label>
                    <input type="text" name="ofwContact" required value="<?= old('ofwContact') ?>" placeholder="e.g. 0917-123-4567"
                           class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                </div>

                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                        Email Address (For Notification Alerts)
                    </label>
                    <input type="email" name="ofwEmail" value="<?= old('ofwEmail') ?>" placeholder="e.g. ofw@gmail.com"
                           class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                </div>

                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                        Municipality / City in Region XII <span class="text-rose-500">*</span>
                    </label>
                    <select name="ofwMunicipalityCity" required
                            class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                        <option value="">Select Municipality / City...</option>
                        <option value="General Santos City" <?= old('ofwMunicipalityCity') === 'General Santos City' ? 'selected' : '' ?>>General Santos City</option>
                        <option value="Koronadal City" <?= old('ofwMunicipalityCity') === 'Koronadal City' ? 'selected' : '' ?>>Koronadal City</option>
                        <option value="Polomolok" <?= old('ofwMunicipalityCity') === 'Polomolok' ? 'selected' : '' ?>>Polomolok</option>
                        <option value="Tupi" <?= old('ofwMunicipalityCity') === 'Tupi' ? 'selected' : '' ?>>Tupi</option>
                        <option value="Surallah" <?= old('ofwMunicipalityCity') === 'Surallah' ? 'selected' : '' ?>>Surallah</option>
                        <option value="Kidapawan City" <?= old('ofwMunicipalityCity') === 'Kidapawan City' ? 'selected' : '' ?>>Kidapawan City</option>
                        <option value="Tacurong City" <?= old('ofwMunicipalityCity') === 'Tacurong City' ? 'selected' : '' ?>>Tacurong City</option>
                        <option value="Alabel" <?= old('ofwMunicipalityCity') === 'Alabel' ? 'selected' : '' ?>>Alabel</option>
                        <option value="Glan" <?= old('ofwMunicipalityCity') === 'Glan' ? 'selected' : '' ?>>Glan</option>
                        <option value="Isulan" <?= old('ofwMunicipalityCity') === 'Isulan' ? 'selected' : '' ?>>Isulan</option>
                    </select>
                </div>

                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                        Passport Number (If available)
                    </label>
                    <input type="text" name="passportNumber" value="<?= old('passportNumber') ?>" placeholder="e.g. P1234567A"
                           class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono">
                </div>

                <div>
                    <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                        Destination Country / Last Employment
                    </label>
                    <input type="text" name="countryOfEmployment" value="<?= old('countryOfEmployment') ?>" placeholder="e.g. Saudi Arabia, UAE, Kuwait, Singapore"
                           class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                </div>
            </div>
        </div>

        <!-- Section 2: Concern Classification & Automatic Routing -->
        <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-2 flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-emerald-600"></span>
                2. Concern Details
            </h3>

            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Concern Category <span class="text-rose-500">*</span>
                </label>
                <select name="concernCategory" id="concernCategorySelect" required
                        class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
                    <option value="">Select Concern Category...</option>
                    <optgroup label="Standard Concern Categories">
                        <option value="Repatriation Assistance" <?= old('concernCategory') === 'Repatriation Assistance' ? 'selected' : '' ?>>Repatriation Assistance (AKSYON)</option>
                        <option value="Contract Violation & Unpaid Wages" <?= old('concernCategory') === 'Contract Violation & Unpaid Wages' ? 'selected' : '' ?>>Contract Violation & Unpaid Wages</option>
                        <option value="Livelihood & Reintegration Assistance" <?= old('concernCategory') === 'Livelihood & Reintegration Assistance' ? 'selected' : '' ?>>Livelihood & Reintegration (BPBH, LDAP, SPIMS)</option>
                        <option value="Physical/Mental Distress & Welfare" <?= old('concernCategory') === 'Physical/Mental Distress & Welfare' ? 'selected' : '' ?>>Physical/Mental Distress & Welfare</option>
                        <option value="Illegal Recruitment & Legal Assistance" <?= old('concernCategory') === 'Illegal Recruitment & Legal Assistance' ? 'selected' : '' ?>>Illegal Recruitment & Legal Assistance</option>
                        <option value="Document Verification & OEC Advisory" <?= old('concernCategory') === 'Document Verification & OEC Advisory' ? 'selected' : '' ?>>Document Verification & OEC Advisory</option>
                    </optgroup>
                    <?php if (!empty($programs)): ?>
                        <optgroup label="Approved DMW Programs">
                            <?php foreach ($programs as $prog): ?>
                                <?php if (($prog['status'] ?? 'Active') !== 'Inactive'): ?>
                                    <option value="<?= esc($prog['name']) ?>" <?= old('concernCategory') === $prog['name'] ? 'selected' : '' ?>>
                                        <?= esc($prog['name']) ?><?= (!empty($prog['acronym']) && $prog['acronym'] !== '—') ? ' (' . esc($prog['acronym']) . ')' : '' ?>
                                    </option>
                                <?php endif; ?>
                            <?php endforeach; ?>
                        </optgroup>
                    <?php endif; ?>
                </select>
                <p class="text-[11px] text-slate-500 mt-1">
                    Referrals are automatically routed to the configured Program Focal based on the selected Concern Category.
                </p>
            </div>

            <div id="autoRoutingNotice" class="hidden p-3 rounded-lg text-xs border"></div>

            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Detailed Summary of Client Concern <span class="text-rose-500">*</span>
                </label>
                <textarea name="concern" rows="4" required placeholder="Provide clear, concise details of the inquiry, employer dispute, repatriation requirement, or livelihood application..."
                          class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"><?= old('concern') ?></textarea>
            </div>
        </div>

        <!-- Section 3: Supporting Documents -->
        <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-2 flex items-center gap-2">
                <span class="w-2 h-2 rounded-full bg-purple-600"></span>
                3. Supporting Documents (Optional)
            </h3>

            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Attach Intake Slips, IDs, Contracts, or Affidavits (PDF, JPG, PNG, DOCX max 10MB)
                </label>
                <input type="file" name="documents[]" multiple 
                       class="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs text-slate-700 file:mr-4 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100">
                <p class="text-[11px] text-slate-400 mt-1">Files are securely validated against executable formats before storage.</p>
            </div>
        </div>

        <!-- Action Buttons -->
        <div class="flex items-center justify-end gap-3 pt-2">
            <a href="<?= base_url('ohdos/dashboard') ?>" class="px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-sm transition-colors border border-slate-300">
                Cancel
            </a>
            <button type="submit" id="submitReferralBtn" class="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold rounded-lg text-sm transition-colors shadow-xs">
                Submit & Issue Tracking Credentials
            </button>
        </div>
    </form>
</div>

<script>
(function() {
    const programs = <?= json_encode($programs ?? []) ?>;
    const categoryMap = {
        'repatriation assistance': ['prog-005', 'prog-003'],
        'repatriation & medical distress': ['prog-005', 'prog-003'],
        'livelihood & reintegration assistance': ['prog-004', 'prog-002', 'prog-001'],
        'livelihood & reintegration': ['prog-004', 'prog-002', 'prog-001'],
        'contract violation & unpaid wages': ['prog-008'],
        'labor dispute & employer breach': ['prog-008'],
        'physical/mental distress & welfare': ['prog-006'],
        'social welfare & family counseling': ['prog-006'],
        'illegal recruitment & legal assistance': ['prog-007'],
        'illegal recruitment & legal aid': ['prog-007'],
        'document verification & oec advisory': ['prog-010', 'prog-011', 'prog-009'],
        'contract verification & oec': ['prog-010', 'prog-011', 'prog-009']
    };

    const selectEl = document.getElementById('concernCategorySelect');
    const noticeEl = document.getElementById('autoRoutingNotice');
    const submitBtn = document.getElementById('submitReferralBtn');

    function updateRoutingNotice() {
        if (!selectEl || !noticeEl) return;
        const val = (selectEl.value || '').trim();
        if (!val) {
            noticeEl.className = 'hidden';
            noticeEl.textContent = '';
            if (submitBtn) submitBtn.disabled = false;
            return;
        }

        const norm = val.toLowerCase();
        const activePrograms = programs.filter(p => (p.status || 'Active') !== 'Inactive');
        let candidates = activePrograms.filter(p => (p.name || '').trim().toLowerCase() === norm || (p.id || '').toLowerCase() === norm);
        if (candidates.length === 0 && categoryMap[norm]) {
            candidates = categoryMap[norm].map(id => activePrograms.find(p => p.id === id)).filter(Boolean);
        }

        const withFocal = candidates.find(p => Array.isArray(p.focals) && p.focals.length > 0);
        if (withFocal) {
            const focalNames = withFocal.focals.map(f => f.fullName).join(', ');
            noticeEl.className = 'p-3 rounded-lg text-xs border bg-blue-50 border-blue-200 text-blue-900';
            noticeEl.textContent = 'Automatic Routing: This referral will be automatically routed to ' + focalNames + ' (' + withFocal.name + ' — ' + (withFocal.contactDivision || 'Protection') + ' Division).';
            if (submitBtn) submitBtn.disabled = false;
        } else {
            noticeEl.className = 'p-3 rounded-lg text-xs border bg-rose-50 border-rose-200 text-rose-900 font-medium';
            noticeEl.textContent = 'No Program Focal is configured for "' + val + '". Submission is blocked until an Administrator assigns an active Program Focal in Admin Settings.';
            if (submitBtn) submitBtn.disabled = true;
        }
    }

    if (selectEl) {
        selectEl.addEventListener('change', updateRoutingNotice);
        updateRoutingNotice();
    }
})();
</script>
