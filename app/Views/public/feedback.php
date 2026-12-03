<div class="max-w-2xl mx-auto space-y-6">
    <div class="text-center">
        <h1 class="text-2xl sm:text-3xl font-bold text-slate-900">Client Satisfaction Feedback</h1>
        <p class="text-xs sm:text-sm text-slate-600 mt-2">
            Help DMW Region XII improve our front-line services and LGU OHDOS coordination by sharing your honest feedback.
        </p>
    </div>

    <div class="bg-white rounded-xl border border-slate-200 p-6 sm:p-8 shadow-xs">
        <form method="post" action="<?= base_url('feedback') ?>" class="space-y-5">
            <?= csrf_field() ?>

            <!-- Reference Number -->
            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Referral Reference Number <span class="text-rose-500">*</span>
                </label>
                <input type="text" name="referenceNumber" required 
                       value="<?= esc($refNumber ?? '') ?>" 
                       placeholder="e.g. DMW12-2026-000001"
                       class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono">
            </div>

            <!-- Client / OFW Name (Optional) -->
            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Your Name (Optional / Anonymous if blank)
                </label>
                <input type="text" name="ofwName" placeholder="Juan dela Cruz"
                       class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
            </div>

            <!-- 5-Star Rating -->
            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Overall Satisfaction Rating <span class="text-rose-500">*</span>
                </label>
                <div class="grid grid-cols-5 gap-2 sm:gap-3">
                    <?php 
                    $ratings = [
                        1 => ['1', 'Poor', 'bg-rose-50 border-rose-200 hover:bg-rose-100 text-rose-800'],
                        2 => ['2', 'Fair', 'bg-amber-50 border-amber-200 hover:bg-amber-100 text-amber-800'],
                        3 => ['3', 'Satisfactory', 'bg-blue-50 border-blue-200 hover:bg-blue-100 text-blue-800'],
                        4 => ['4', 'Very Good', 'bg-indigo-50 border-indigo-200 hover:bg-indigo-100 text-indigo-800'],
                        5 => ['5', 'Outstanding', 'bg-emerald-50 border-emerald-200 hover:bg-emerald-100 text-emerald-800'],
                    ];
                    foreach ($ratings as $score => $r): ?>
                        <label class="flex flex-col items-center justify-center p-3 rounded-lg border cursor-pointer transition-all <?= $r[2] ?>">
                            <input type="radio" name="satisfactionRating" value="<?= $score ?>" <?= $score === 5 ? 'checked' : '' ?> class="sr-only">
                            <span class="text-lg font-bold"><?= $score ?> ★</span>
                            <span class="text-[10px] font-semibold mt-1 text-center"><?= $r[1] ?></span>
                        </label>
                    <?php endforeach; ?>
                </div>
            </div>

            <!-- Appreciated -->
            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    What did you appreciate most about the assistance?
                </label>
                <input type="text" name="whatTheyAppreciated" placeholder="e.g. Fast response, courteous officer, clear instructions"
                       class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
            </div>

            <!-- Areas for Improvement -->
            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    What areas can be improved?
                </label>
                <input type="text" name="whatCanBeImproved" placeholder="e.g. Shorter waiting times, more hotline lines"
                       class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
            </div>

            <!-- Comments / Suggestions -->
            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Additional Comments or Suggestions
                </label>
                <textarea name="comments" rows="3" placeholder="Share your message to DMW Region XII leadership..."
                          class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"></textarea>
            </div>

            <div class="pt-2">
                <button type="submit" class="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-lg text-sm transition-colors shadow-xs">
                    Submit Client Feedback
                </button>
            </div>
        </form>
    </div>
</div>
