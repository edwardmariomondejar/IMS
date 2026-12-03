<div class="space-y-8">
    <div class="border-b border-slate-200 pb-5">
        <h1 class="text-2xl font-bold text-slate-900">Find Nearest OFW Help Desk (OHDOS)</h1>
        <p class="text-sm text-slate-600 mt-1">
            Directory of established OFW Help Desks in One-Stop Shops across LGUs in Region XII SOCCSKSARGEN.
        </p>
    </div>

    <!-- Province Filter Toolbar -->
    <div class="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-wrap items-center gap-2">
        <span class="text-xs font-semibold text-slate-500 uppercase tracking-wider mr-2">Province / City:</span>
        <?php 
        $provinces = ['All', 'South Cotabato', 'Cotabato', 'Sultan Kudarat', 'Sarangani', 'General Santos City'];
        foreach ($provinces as $prov): ?>
            <a href="<?= base_url('ohdos-directory?province=' . urlencode($prov)) ?>" 
               class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors <?= $selectedProvince === $prov ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200' ?>">
                <?= esc($prov) ?>
            </a>
        <?php endforeach; ?>
    </div>

    <!-- Locations Cards Grid -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <?php foreach ($locations as $loc): ?>
            <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs hover:border-blue-300 transition-colors flex flex-col justify-between">
                <div>
                    <div class="flex items-start justify-between gap-2 mb-2">
                        <span class="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <?= esc($loc['province']) ?>
                        </span>
                        <span class="text-xs text-slate-500"><?= esc($loc['officeHall']) ?></span>
                    </div>

                    <h3 class="text-base font-bold text-slate-900 mb-1"><?= esc($loc['locationName']) ?></h3>
                    <p class="text-xs text-slate-600 mb-4"><?= esc($loc['municipalityCity']) ?></p>

                    <div class="space-y-2 text-xs text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200/80 mb-4">
                        <?php if (!empty($loc['deskOfficer'])): ?>
                            <div>
                                <span class="font-semibold text-slate-700">Desk Officer:</span>
                                <span><?= esc($loc['deskOfficer']) ?></span>
                            </div>
                        <?php endif; ?>
                        <?php if (!empty($loc['operatingHours'])): ?>
                            <div>
                                <span class="font-semibold text-slate-700">Hours:</span>
                                <span><?= esc($loc['operatingHours']) ?></span>
                            </div>
                        <?php endif; ?>
                        <?php if (!empty($loc['address'])): ?>
                            <div>
                                <span class="font-semibold text-slate-700">Address:</span>
                                <span><?= esc($loc['address']) ?></span>
                            </div>
                        <?php endif; ?>
                        <?php if (!empty($loc['contactNumber'])): ?>
                            <div>
                                <span class="font-semibold text-slate-700">Contact:</span>
                                <span class="text-blue-700 font-mono"><?= esc($loc['contactNumber']) ?></span>
                            </div>
                        <?php endif; ?>
                    </div>
                </div>

                <div class="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span class="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                        <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
                        Active LGU Desk
                    </span>
                    <a href="<?= base_url('services') ?>" class="text-blue-700 font-semibold hover:underline">
                        Services &rarr;
                    </a>
                </div>
            </div>
        <?php endforeach; ?>
    </div>
</div>
