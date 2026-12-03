<div class="max-w-md mx-auto my-8">
    <div class="bg-white rounded-2xl border border-slate-200 shadow-md p-8">
        <div class="text-center mb-6">
            <div class="w-12 h-12 rounded-xl bg-blue-700 text-white flex items-center justify-center font-bold text-xl mx-auto mb-3 shadow-xs">
                DMW
            </div>
            <h1 class="text-xl font-bold text-slate-900">Officer Portal Login</h1>
            <p class="text-xs text-slate-500 mt-1">Authorized access for LGU OHDOS, DMW Personnel, and Administrators</p>
        </div>

        <form method="post" action="<?= base_url('login') ?>" autocomplete="off" class="space-y-4">
            <?= csrf_field() ?>

            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Username
                </label>
                <input type="text" name="username" id="loginUsername" required 
                       autocomplete="username"
                       value="<?= esc(old('username') ?? '') ?>"
                       placeholder="Enter your system username"
                       class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
            </div>

            <div>
                <label class="block text-xs font-semibold uppercase tracking-wider text-slate-700 mb-1.5">
                    Password
                </label>
                <input type="password" name="password" id="loginPassword" required 
                       autocomplete="current-password"
                       placeholder="Enter your security password"
                       class="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
            </div>

            <div class="pt-2">
                <button type="submit" class="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-lg text-sm transition-colors shadow-xs">
                    Sign In to Portal
                </button>
            </div>
        </form>
    </div>
</div>
