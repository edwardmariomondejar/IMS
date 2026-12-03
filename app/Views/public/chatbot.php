<div class="max-w-3xl mx-auto space-y-6">
    <!-- Chat Header -->
    <div class="bg-white rounded-xl border border-slate-200 p-6 shadow-xs flex items-center justify-between gap-4">
        <div class="flex items-center gap-4">
            <div class="w-12 h-12 rounded-xl bg-blue-700 text-white flex items-center justify-center font-bold text-lg shadow-sm">
                M
            </div>
            <div>
                <h1 class="text-lg font-bold text-slate-900 leading-tight">Ask MAYA &bull; Virtual Assistant</h1>
                <p class="text-xs text-slate-500">Official DMW Region XII Information Assistant (Strictly bounded to Approved Programs)</p>
            </div>
        </div>
        <div class="hidden sm:block text-right">
            <span class="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                Official Guide
            </span>
        </div>
    </div>

    <!-- Official Policy Notice -->
    <div class="p-3.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 leading-relaxed">
        <strong>Official Compliance Notice:</strong> Ask MAYA answers questions exclusively using verified DMW Region XII Approved Program Information (SPIMS, BPBH, AKSYON, LDAP). Ask MAYA cannot invent requirements, create official referrals, or make case approval decisions. Official case endorsements must be filed in person at your nearest LGU OHDOS desk.
    </div>

    <!-- Chat Messages Window -->
    <div class="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[520px]">
        <div id="chatMessages" class="flex-grow p-6 overflow-y-auto space-y-4 bg-slate-50/60">
            <!-- Welcome Bot Message -->
            <div class="flex items-start gap-3 max-w-xl">
                <div class="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                    M
                </div>
                <div class="bg-white p-4 rounded-xl rounded-tl-none border border-slate-200 shadow-2xs text-xs text-slate-800 leading-relaxed">
                    Mabuhay! I am <strong>MAYA</strong>, your virtual guide for the Department of Migrant Workers (DMW) Region XII.
                    <br><br>
                    I can assist you with official information regarding our approved programs:
                    <ul class="list-disc list-inside mt-2 space-y-1 font-medium text-slate-700">
                        <li><strong>SPIMS:</strong> Sa ‘Pinas, Ikaw ang Ma’am at Sir (Public school teacher items)</li>
                        <li><strong>BPBH:</strong> Balik Pinay, Balik Hanapbuhay (Livelihood for female OFWs)</li>
                        <li><strong>AKSYON:</strong> 24/7 Emergency crisis assistance & repatriation</li>
                        <li><strong>LDAP:</strong> Livelihood Development Assistance for returning OFWs</li>
                    </ul>
                    <br>
                    How can I help you or your family today?
                </div>
            </div>
        </div>

        <!-- Quick Prompts Toolbar -->
        <div class="px-6 py-2.5 bg-slate-100/80 border-t border-slate-200 flex flex-wrap gap-2 text-xs">
            <span class="text-slate-500 font-medium py-1">Quick prompts:</span>
            <button type="button" onclick="sendPrompt('What livelihood programs are available?')" class="px-2.5 py-1 bg-white hover:bg-blue-50 text-blue-700 rounded-md border border-slate-200 shadow-2xs transition-colors">
                What livelihood programs are available?
            </button>
            <button type="button" onclick="sendPrompt('What is BPBH?')" class="px-2.5 py-1 bg-white hover:bg-blue-50 text-blue-700 rounded-md border border-slate-200 shadow-2xs transition-colors">
                What is BPBH?
            </button>
            <button type="button" onclick="sendPrompt('Tell me about SPIMS for teachers')" class="px-2.5 py-1 bg-white hover:bg-blue-50 text-blue-700 rounded-md border border-slate-200 shadow-2xs transition-colors">
                Tell me about SPIMS
            </button>
            <button type="button" onclick="sendPrompt('Where is the nearest OHDOS desk?')" class="px-2.5 py-1 bg-white hover:bg-blue-50 text-blue-700 rounded-md border border-slate-200 shadow-2xs transition-colors">
                Find OHDOS desk
            </button>
        </div>

        <!-- Chat Input Form -->
        <form id="chatForm" onsubmit="handleChatSubmit(event)" class="p-4 bg-white border-t border-slate-200 flex items-center gap-3">
            <input type="text" id="chatInput" placeholder="Ask about programs, requirements, or tracking..." required
                   class="flex-grow px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-lg text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500">
            <button type="submit" id="chatSendBtn" class="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold text-xs sm:text-sm rounded-lg transition-colors flex items-center gap-1.5 shrink-0">
                <span>Send</span>
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"/></svg>
            </button>
        </form>
    </div>
</div>

<script>
async function handleChatSubmit(e) {
    e.preventDefault();
    const input = document.getElementById('chatInput');
    const q = input.value.trim();
    if (!q) return;

    input.value = '';
    appendMessage('user', q);

    const sendBtn = document.getElementById('chatSendBtn');
    sendBtn.disabled = true;

    try {
        const res = await fetch('<?= base_url('api/chat') ?>', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query: q })
        });
        const data = await res.json();
        appendMessage('bot', data.answer || 'Thank you for inquiring with DMW Region XII.');
    } catch (err) {
        appendMessage('bot', 'An error occurred connecting to the service. Please try again or visit your local OHDOS desk.');
    } finally {
        sendBtn.disabled = false;
    }
}

function sendPrompt(text) {
    document.getElementById('chatInput').value = text;
    document.getElementById('chatForm').dispatchEvent(new Event('submit'));
}

function appendMessage(sender, text) {
    const container = document.getElementById('chatMessages');
    const msgDiv = document.createElement('div');
    
    if (sender === 'user') {
        msgDiv.className = 'flex items-start justify-end gap-3';
        msgDiv.innerHTML = `
            <div class="bg-blue-700 text-white p-3.5 rounded-xl rounded-tr-none text-xs max-w-lg leading-relaxed shadow-2xs whitespace-pre-wrap">${escapeHtml(text)}</div>
        `;
    } else {
        msgDiv.className = 'flex items-start gap-3 max-w-xl';
        // Parse basic markdown bold and bullet points
        let formatted = escapeHtml(text)
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/\n/g, '<br>');

        msgDiv.innerHTML = `
            <div class="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">M</div>
            <div class="bg-white p-4 rounded-xl rounded-tl-none border border-slate-200 shadow-2xs text-xs text-slate-800 leading-relaxed">${formatted}</div>
        `;
    }
    
    container.appendChild(msgDiv);
    container.scrollTop = container.scrollHeight;
}

function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
</script>
