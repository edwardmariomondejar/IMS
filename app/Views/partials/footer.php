<?php
$office = $regionalOffice ?? [
    'officeName'    => 'Department of Migrant Workers - Regional Office XII',
    'address'       => 'DMW Building, General Santos City, South Cotabato, Philippines',
    'contactNumber' => '(083) 552-8246 / 0917-123-4567',
    'emailAddress'  => 'region12@dmw.gov.ph',
];
?>
<footer class="bg-slate-900 text-slate-300 mt-auto border-t border-slate-800 text-sm">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-8">
            <!-- Col 1: Office info -->
            <div class="md:col-span-2">
                <div class="flex items-center gap-3 mb-4">
                    <div class="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-black text-sm">
                        DMW
                    </div>
                    <div>
                        <div class="font-bold text-white text-base leading-tight"><?= esc($office['officeName']) ?></div>
                        <div class="text-xs text-slate-400">Inquiry Management System (IMS) &bull; Region XII SOCCSKSARGEN</div>
                    </div>
                </div>
                <p class="text-xs text-slate-400 leading-relaxed max-w-lg mb-4">
                    The frontline digital coordination bridge linking Local Government Unit (LGU) OFW Help Desks in One-Stop Shops (OHDOS) directly to DMW Region XII operating divisions for swift grievance resolution, welfare intervention, and reintegration.
                </p>
                <div class="space-y-1.5 text-xs text-slate-300">
                    <div class="flex items-start gap-2">
                        <svg class="w-4 h-4 text-blue-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                        <span><?= esc($office['address']) ?></span>
                    </div>
                    <div class="flex items-center gap-2">
                        <svg class="w-4 h-4 text-blue-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>
                        <span><?= esc($office['contactNumber']) ?></span>
                    </div>
                    <div class="flex items-center gap-2">
                        <svg class="w-4 h-4 text-blue-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>
                        <span><?= esc($office['emailAddress']) ?></span>
                    </div>
                </div>
            </div>

            <!-- Col 2: Public Services -->
            <div>
                <h4 class="text-xs font-semibold text-white uppercase tracking-wider mb-3">Public Services</h4>
                <ul class="space-y-2 text-xs">
                    <li><a href="<?= base_url('services') ?>" class="hover:text-white transition-colors">Approved DMW Programs</a></li>
                    <li><a href="<?= base_url('track') ?>" class="hover:text-white transition-colors">Track Referral by Code</a></li>
                    <li><a href="<?= base_url('feedback') ?>" class="hover:text-white transition-colors">Client Satisfaction Feedback</a></li>
                    <li><a href="<?= base_url('ohdos-directory') ?>" class="hover:text-white transition-colors">OHDOS Directory (Region XII)</a></li>
                    <li><a href="<?= base_url('chatbot') ?>" class="hover:text-white transition-colors">Ask MAYA Virtual Guide</a></li>
                </ul>
            </div>

            <!-- Col 3: Official Operating Divisions -->
            <div>
                <h4 class="text-xs font-semibold text-white uppercase tracking-wider mb-3">Operating Divisions</h4>
                <ul class="space-y-2 text-xs">
                    <li class="flex items-center gap-2">
                        <span class="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                        <span>Protection Division</span>
                    </li>
                    <li class="flex items-center gap-2">
                        <span class="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                        <span>Processing Division</span>
                    </li>
                    <li class="flex items-center gap-2">
                        <span class="w-1.5 h-1.5 rounded-full bg-blue-400"></span>
                        <span>Welfare & Reintegration Division</span>
                    </li>
                </ul>
                <div class="mt-4 p-3 bg-slate-800/80 rounded-lg border border-slate-700/60 text-[11px] text-slate-400">
                    Emergency 24/7 DMW Hotline: <strong class="text-white">1348</strong> (Toll-Free inside the Philippines)
                </div>
            </div>
        </div>

        <div class="mt-8 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-3">
            <div>
                &copy; <?= date('Y') ?> Department of Migrant Workers - Regional Office XII. All Rights Reserved.
            </div>
            <div class="flex items-center gap-4">
                <span>Standardized CodeIgniter 4 + Tailwind CSS Engine</span>
            </div>
        </div>
    </div>
</footer>
