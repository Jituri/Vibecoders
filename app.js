// MoodTracker Application
class MoodTracker {
    constructor() {
        this.selectedMood = null;
        this.moodChart = null;
        this._playlist = [];
        this._remoteResults = [];
        this._searchDebounce = null;
        this._currentTrackIndex = -1;
        this._audioEl = null;
        this._currentYoutubeId = null;
        this._progressTimer = null;
        this.init();
    }

    updateYouTubeButton() {
        const btn = document.getElementById('connect-yt');
        const key = localStorage.getItem('vibecoders-youtube-key');
        if (!btn) return;
        if (key) btn.textContent = 'YouTube connected';
        else btn.textContent = 'Connect YouTube';
    }

    init() {
        this.initTheme();
        this.loadEventListeners();
        this.loadMoodHistory();
        this.updateInsights();
        this.updateChart();
    }

    // YouTube key prompt and storage
    promptYouTubeKey() {
        const existing = localStorage.getItem('vibecoders-youtube-key');
        const btn = document.getElementById('connect-yt');
        if (existing) {
            if (!confirm('YouTube API key is already set. Click OK to remove it, or Cancel to keep it.')) return this.clearYouTubeKey();
        }
        const key = prompt('Paste your YouTube Data API v3 key here (it starts with AIza):', existing || '');
        if (!key) return; // nothing entered
        // basic validation
        if (!key.trim()) return alert('Invalid key');
        localStorage.setItem('vibecoders-youtube-key', key.trim());
        if (btn) btn.textContent = 'YouTube connected';
        alert('YouTube key saved locally. You can now search a broader catalog.');
    }

    clearYouTubeKey() {
        localStorage.removeItem('vibecoders-youtube-key');
        const btn = document.getElementById('connect-yt');
        if (btn) btn.textContent = 'Connect YouTube';
        this._ytResults = [];
        this.renderPlaylist(document.getElementById('music-search')?.value || '');
        alert('YouTube key cleared. Remote YouTube search disabled.');
    }

    // Theme helpers
    initTheme() {
        const saved = localStorage.getItem('vibecoders-theme');
        const preferDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
        const theme = saved || (preferDark ? 'dark' : 'light');
        if (theme === 'dark') document.body.classList.add('dark-mode');
        const btn = document.getElementById('theme-toggle');
        if (btn) {
            btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
            btn.textContent = theme === 'dark' ? '☀️ Light' : '🌙 Dark';
            btn.addEventListener('click', () => this.toggleTheme(btn));
        }
    }

    toggleTheme(btn) {
        const isDark = document.body.classList.toggle('dark-mode');
        localStorage.setItem('vibecoders-theme', isDark ? 'dark' : 'light');
        if (btn) {
            btn.setAttribute('aria-pressed', isDark ? 'true' : 'false');
            btn.textContent = isDark ? '☀️ Light' : '🌙 Dark';
        }
    }

    loadEventListeners() {
        // Tab switching
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchTab(e.target.dataset.tab));
        });

        // Mood selection
        document.querySelectorAll('.mood-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.selectMood(e.currentTarget));
        });

        // Save mood
        document.getElementById('save-mood').addEventListener('click', () => this.saveMood());

        // Clear history
        document.getElementById('clear-history').addEventListener('click', () => this.clearHistory());

        // Filters and export/import
        const applyBtn = document.getElementById('apply-filter');
        const clearFilterBtn = document.getElementById('clear-filter');
        const exportBtn = document.getElementById('export-history');
        const importBtn = document.getElementById('import-history');
        const importFile = document.getElementById('import-file');

        if (applyBtn) applyBtn.addEventListener('click', () => this.applyFilters());
        if (clearFilterBtn) clearFilterBtn.addEventListener('click', () => this.clearFilters());
        if (exportBtn) exportBtn.addEventListener('click', () => this.exportMoods());
        if (importBtn) importBtn.addEventListener('click', () => importFile.click());
        if (importFile) importFile.addEventListener('change', (e) => this.importMoodsFromFile(e.target.files[0]));

        // Delegate event for deleting entries (history-list is static container)
        const historyList = document.getElementById('history-list');
        if (historyList) {
            historyList.addEventListener('click', (e) => {
                const el = e.target.closest('.delete-entry');
                if (el) this.deleteEntry(el.dataset.ts);
            });
        }
        // connect music player close
        const closeMusic = document.getElementById('close-music');
        const musicSearch = document.getElementById('music-search');
        const playToggle = document.getElementById('play-toggle');
        const prevBtn = document.getElementById('prev-track');
        const nextBtn = document.getElementById('next-track');
        const seek = document.getElementById('seek');
        const volume = document.getElementById('volume');
        const playlistEl = document.getElementById('playlist');
        if (closeMusic) closeMusic.addEventListener('click', () => this.closeMusicPlayer());
        if (musicSearch) musicSearch.addEventListener('input', (e) => this._onMusicSearchInput(e.target.value));
        const connectYt = document.getElementById('connect-yt');
        if (connectYt) connectYt.addEventListener('click', () => this.promptYouTubeKey());
        // ensure correct label on load
        this.updateYouTubeButton();
        if (playToggle) playToggle.addEventListener('click', () => this.togglePlay());
        if (prevBtn) prevBtn.addEventListener('click', () => this.prevTrack());
        if (nextBtn) nextBtn.addEventListener('click', () => this.nextTrack());
        if (seek) seek.addEventListener('input', (e) => this.onSeek(e));
        if (volume) volume.addEventListener('input', (e) => this.setVolume(e.target.value));
        if (playlistEl) playlistEl.addEventListener('click', (e) => {
            const p = e.target.closest('.playlist-item');
            if (!p) return;
            if (p.dataset.idx) this.playTrack(parseInt(p.dataset.idx, 10));
            else if (p.dataset.remote === 'true' && p.dataset.url) this.playRemote(p.dataset.url, p.dataset.title, p.dataset.artist);
            else if (p.dataset.youtube === 'true' && p.dataset.videoid) this.playYouTube(p.dataset.videoid, p.dataset.title, p.dataset.artist);
        });
        // Export entry from history
        if (historyList) {
            historyList.addEventListener('click', (e) => {
                const ex = e.target.closest('.export-entry');
                if (ex) this.generatePostcardFromTimestamp(ex.dataset.ts);
            });
        }

        // Keyboard shortcuts: 1..5 to select mood, Enter to save
        document.addEventListener('keydown', (e) => {
            if (['INPUT','TEXTAREA'].includes(document.activeElement.tagName)) return; // avoid when typing
            if (/^[1-5]$/.test(e.key)) {
                const idx = parseInt(e.key, 10) - 1;
                const btns = Array.from(document.querySelectorAll('.mood-btn'));
                if (btns[idx]) btns[idx].click();
            }
            if (e.key === 'Enter') {
                const noteEl = document.getElementById('mood-note');
                if (document.activeElement !== noteEl) document.getElementById('save-mood').click();
            }
        });

        // breathing modal controls
        const startBtn = document.getElementById('start-breathing');
        const stopBtn = document.getElementById('stop-breathing');
        const closeBtn = document.getElementById('close-breathing');
        if (startBtn) startBtn.addEventListener('click', () => this.startBreathing());
        if (stopBtn) stopBtn.addEventListener('click', () => this.stopBreathing());
        if (closeBtn) closeBtn.addEventListener('click', () => this.closeBreathingModal());

        // postcard controls
        const downBtn = document.getElementById('download-postcard');
        const shareBtn = document.getElementById('share-postcard');
        const closePC = document.getElementById('close-postcard');
        if (downBtn) downBtn.addEventListener('click', () => this.downloadPostcard());
        if (shareBtn) shareBtn.addEventListener('click', () => this.sharePostcard());
        if (closePC) closePC.addEventListener('click', () => this.closePostcard());

        // prepare built-in playlist
        this._initPlaylist();
        this._audioEl = document.getElementById('audio-player');
        if (this._audioEl) {
            this._audioEl.addEventListener('timeupdate', (e) => this.onTimeUpdate(e));
            this._audioEl.addEventListener('ended', () => this.nextTrack());
        }

        // prepare youtube results store
        this._ytResults = [];

        // Chatbot controls
        const closeChat = document.getElementById('close-chatbot');
        const chatSend = document.getElementById('chat-send');
        const chatInput = document.getElementById('chat-input');
        const quickSuggest = document.getElementById('quick-suggestions');
        if (closeChat) closeChat.addEventListener('click', () => this.closeChatbotModal());
        if (chatSend) chatSend.addEventListener('click', () => this.handleChatSend());
        if (chatInput) chatInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.handleChatSend(); });
        if (quickSuggest) quickSuggest.addEventListener('click', (e) => {
            const btn = e.target.closest('.suggestion');
            if (btn) this.handleChatSend(btn.textContent.trim());
        });
    }

    switchTab(tabName) {
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

        // Update tab panes
        document.querySelectorAll('.tab-pane').forEach(pane => {
            pane.classList.remove('active');
        });
        document.getElementById(tabName).classList.add('active');

        // Update content based on tab
        if (tabName === 'insights') {
            this.updateInsights();
        } else if (tabName === 'history') {
            this.loadMoodHistory();
        } else if (tabName === 'chart') {
            this.updateChart();
        }
    }

    selectMood(button) {
        // Remove previous selection
        document.querySelectorAll('.mood-btn').forEach(btn => {
            btn.classList.remove('selected');
        });

        // Add selection to clicked button
        button.classList.add('selected');
        this.selectedMood = {
            mood: button.dataset.mood,
            value: parseInt(button.dataset.value)
        };
        // show a small contextual interaction immediately
        this.showMoodInteraction(this.selectedMood.mood, this.selectedMood.value);
    }

    saveMood() {
        if (!this.selectedMood) {
            alert('Please select a mood first!');
            return;
        }

        const note = document.getElementById('mood-note').value;
        const moodEntry = {
            ...this.selectedMood,
            note: note,
            timestamp: new Date().toISOString(),
            date: new Date().toLocaleDateString(),
            time: new Date().toLocaleTimeString()
        };

        // Save to localStorage
        let moods = this.getMoods();
        moods.push(moodEntry);
        localStorage.setItem('moods', JSON.stringify(moods));

        // Show success message
        const successMsg = document.getElementById('success-message');
        successMsg.classList.remove('hidden');
        setTimeout(() => {
            successMsg.classList.add('hidden');
        }, 3000);

        // Reset form
        document.querySelectorAll('.mood-btn').forEach(btn => {
            btn.classList.remove('selected');
        });
        document.getElementById('mood-note').value = '';
        this.selectedMood = null;

        // Update insights and history
        this.updateInsights();
        this.loadMoodHistory();
        this.updateChart();

        // Show instant insight
        this.showInstantInsight(moodEntry);

        // show contextual interaction after saving
        this.showMoodInteraction(moodEntry.mood, moodEntry.value, { onSave: true, entry: moodEntry });
        // prepare postcard preview for this entry so user can export/share
        this.renderPostcard(moodEntry);
    }

    // Show contextual interaction depending on mood and action
    showMoodInteraction(mood, value, opts = {}) {
        const area = document.getElementById('interaction-area');
        if (!area) return;
        area.classList.remove('hidden');
        area.innerHTML = '';

        const container = document.createElement('div');
        container.className = 'interaction-card';

        // Personalized content for sad/awful
        if (mood === 'sad' || mood === 'awful') {
            container.innerHTML = `
                <div class="interaction-icon">🤝</div>
                <div class="interaction-content soft-help">
                    <h4>You're not alone — it's okay to feel ${this.capitalize(mood)}</h4>
                    <p>If you're feeling low, here are a couple of gentle steps you can try right now.</p>
                    <div class="interaction-actions">
                        <button id="open-breathe" class="btn-primary">Try a 2-minute breathing exercise</button>
                        <button id="open-music" class="btn-primary">Play calming music</button>
                        <button id="copy-checkin" class="btn-secondary">Copy a message to check in</button>
                        <button id="open-chatbot" class="btn-secondary">Chat with support</button>
                        <button id="resources-link" class="btn-secondary">Get quick support tips</button>
                    </div>
                </div>
            `;
            area.appendChild(container);

            // attach events for these new dynamic buttons
                setTimeout(() => {
                const open = document.getElementById('open-breathe');
                const copy = document.getElementById('copy-checkin');
                const chat = document.getElementById('open-chatbot');
                const res = document.getElementById('resources-link');
                if (open) open.addEventListener('click', () => this.openBreathingModal());
                const openMusicBtn = document.getElementById('open-music');
                if (openMusicBtn) openMusicBtn.addEventListener('click', () => this.openMusicPlayer());
                if (copy) copy.addEventListener('click', () => this.copyToClipboard(`Hi — I'm feeling ${mood} at the moment and could really use a friend. Can we talk when you have a minute?`));
                if (chat) chat.addEventListener('click', () => this.openChatbotModal(mood));
                if (res) res.addEventListener('click', () => this.showSupportResources());
            }, 10);

            // optionally trigger supportive features automatically when saving
            if (opts.onSave) {
                if (mood === 'awful') {
                    // small delay to let UI update
                    setTimeout(() => { this.openBreathingModal(); setTimeout(()=> this.openChatbotModal(mood), 1300); }, 500);
                    // also offer soothing music
                    setTimeout(() => { this.openMusicPlayer(); }, 900);
                } else if (mood === 'sad') {
                    // gently open music player for sad • not too intrusive
                    setTimeout(() => { this.openMusicPlayer(); }, 600);
                }
            }
        }

        // Positive interactions for happy/amazing (keys 4 & 5 pressers)
        else if (mood === 'happy' || mood === 'amazing') {
            container.innerHTML = `
                <div class="interaction-icon">🎉</div>
                <div class="interaction-content">
                    <h4>Nice — glad you're feeling ${this.capitalize(mood)}!</h4>
                    <p>Celebrate the good feelings — a moment of gratitude helps them stick.</p>
                    <div class="interaction-actions">
                        <button id="make-note" class="btn-primary">Write a gratitude note</button>
                        <button id="share-joy" class="btn-secondary">Share the joy (copy/share)</button>
                        <button id="confetti-btn" class="btn-secondary">Celebrate</button>
                    </div>
                </div>
            `;
            area.appendChild(container);
            setTimeout(() => {
                const noteBtn = document.getElementById('make-note');
                const shareBtn = document.getElementById('share-joy');
                const confettiBtn = document.getElementById('confetti-btn');
                if (noteBtn) noteBtn.addEventListener('click', () => {
                    const textarea = document.getElementById('mood-note');
                    textarea.value = `Today I'm grateful for... `;
                    textarea.focus();
                });
                if (shareBtn) shareBtn.addEventListener('click', () => {
                    const text = `I'm feeling ${mood} today — feeling grateful and happy!`;
                    this.copyToClipboard(text);
                    if (navigator.share) {
                        try { navigator.share({ title: 'Feeling good', text }) } catch(e){}
                    }
                });
                if (confettiBtn) confettiBtn.addEventListener('click', () => this.fireConfetti());
            }, 10);
        }

        // neutral/okay
        else {
            container.innerHTML = `
                <div class="interaction-icon">💬</div>
                <div class="interaction-content">
                    <h4>Thanks for checking in — ${this.capitalize(mood)} is helpful to note.</h4>
                    <p class="quick-tip">Try a short walk, a water break, or jot one small thing you appreciate.</p>
                </div>
            `;
            area.appendChild(container);
        }
    }

    copyToClipboard(text) {
        if (!text) return;
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(() => alert('Message copied — you can paste it into your chat or message app.'))
                .catch(() => alert('Copy failed — please try manually.'));
        } else {
            // fallback
            const ta = document.createElement('textarea');
            ta.value = text; document.body.appendChild(ta); ta.select();
            try { document.execCommand('copy'); alert('Message copied — you can paste it into your chat.'); } catch(e) { alert('Copy failed.'); }
            ta.remove();
        }
    }

    showSupportResources() {
        // simple suggestions — keep general and non-prescriptive
        const area = document.getElementById('interaction-area');
        if (!area) return;
        area.innerHTML = `
            <div class="interaction-card">
                <div class="interaction-icon">🔔</div>
                <div class="interaction-content soft-help">
                    <h4>Quick support ideas</h4>
                    <ul>
                        <li>Text a trusted friend and say you'd like someone to listen.</li>
                        <li>Try the short breathing exercise (safe, non-prescriptive).</li>
                        <li>Do one small soothing thing: warm drink, fresh air, or a shower.</li>
                        <li>If you're in immediate danger or feeling unsafe, contact local emergency services or crisis hotlines.</li>
                    </ul>
                </div>
            </div>
        `;
    }

    openBreathingModal() {
        const modal = document.getElementById('breathing-modal');
        if (!modal) return;
        modal.classList.remove('hidden');
        modal.setAttribute('aria-hidden', 'false');
        this.startBreathing();
    }

    closeBreathingModal() {
        const modal = document.getElementById('breathing-modal');
        if (!modal) return;
        modal.classList.add('hidden');
        modal.setAttribute('aria-hidden', 'true');
        this.stopBreathing();
    }

    startBreathing() {
        const circle = document.getElementById('breath-circle');
        const label = document.getElementById('breath-label');
        if (!circle || !label) return;

        // 2-minute 4-4-6 cycles. Each cycle = 14s, do ~8 cycles ~112s
        let running = true;
        circle.classList.add('breath-pulse');

        let phase = 0; // 0 inhale (4s), 1 hold (4s), 2 exhale (6s)
        let times = [4,4,6];
        let cycleCount = 0;

        const runPhase = async () => {
            if (!running) return;
            const dur = times[phase];
            label.textContent = phase === 0 ? 'Inhale' : phase === 1 ? 'Hold' : 'Exhale';
            for (let s = dur; s >= 1; s--) {
                label.textContent = `${phase === 0 ? 'Inhale' : phase === 1 ? 'Hold' : 'Exhale'} — ${s}`;
                await new Promise(r => setTimeout(r, 1000));
                if (!running) break;
            }
            phase = (phase + 1) % 3;
            if (phase === 0) cycleCount += 1;
            // stop after 8 cycles (~112s)
            if (cycleCount >= 8 || !running) {
                circle.classList.remove('breath-pulse');
                label.textContent = 'Done — nice job.';
                return;
            }
            runPhase();
        };

        // store reference so stopBreathing can cancel
        this._breathRunning = true;
        this._stopBreathing = () => { running = false; this._breathRunning = false; circle.classList.remove('breath-pulse'); label.textContent = 'Stopped'; };
        runPhase();
    }

    stopBreathing() {
        if (this._stopBreathing) this._stopBreathing();
    }

    // Chatbot modal: open/close and chat handlers
    openChatbotModal(initialTopic = '') {
        const modal = document.getElementById('chatbot-modal');
        const messages = document.getElementById('chat-messages');
        const input = document.getElementById('chat-input');
        if (!modal || !messages) return;
        modal.classList.remove('hidden');
        modal.setAttribute('aria-hidden', 'false');
        messages.innerHTML = '';
        this._chatHistory = [];
        // Friendly introduction adapted to mood/initialTopic
        const welcome = initialTopic === 'awful'
            ? "I'm really sorry you're struggling right now. If you want, we can try a few small steps together — breathing, grounding, or just talk about what's on your mind."
            : initialTopic === 'sad'
            ? "Thanks for sharing. I'm here to listen — would you like to talk about what's been going on, or try a quick activity to feel a little better?"
            : "Hi — I'm here if you want to talk. I can suggest coping tips, activities, or just listen. What would you like to try?";
        this._appendBotMessage(welcome);
        if (input) { input.value = ''; input.focus(); }
    }

    closeChatbotModal() {
        const modal = document.getElementById('chatbot-modal');
        if (!modal) return;
        modal.classList.add('hidden');
        modal.setAttribute('aria-hidden', 'true');
    }

    handleChatSend(preFilled = null) {
        const input = document.getElementById('chat-input');
        if (!input) return;
        const text = (preFilled || input.value || '').trim();
        if (!text) return;
        // append user bubble
        this._appendUserMessage(text);
        input.value = '';

        // simulate thinking and then respond
        const messagesEl = document.getElementById('chat-messages');
        if (messagesEl) messagesEl.classList.add('loading');
        setTimeout(() => {
            const reply = this._generateBotReply(text);
            // reply may be array
            const replies = Array.isArray(reply) ? reply : [reply];
            replies.forEach((r, i) => setTimeout(() => this._appendBotMessage(r), i * 350));
            if (messagesEl) messagesEl.classList.remove('loading');
        }, 700 + Math.random() * 600);
    }

    _appendUserMessage(text) {
        const messages = document.getElementById('chat-messages');
        if (!messages) return;
        const el = document.createElement('div');
        el.className = 'chat-bubble user';
        el.innerHTML = `<div>${this._escape(text)}</div><div class="chat-meta">You • ${new Date().toLocaleTimeString()}</div>`;
        messages.appendChild(el);
        messages.scrollTop = messages.scrollHeight;
    }

    _appendBotMessage(text) {
        const messages = document.getElementById('chat-messages');
        if (!messages) return;
        const el = document.createElement('div');
        el.className = 'chat-bubble bot';
        el.innerHTML = `<div>${this._escape(text)}</div><div class="chat-meta">Support Bot • ${new Date().toLocaleTimeString()}</div>`;
        messages.appendChild(el);
        messages.scrollTop = messages.scrollHeight;
    }

    _escape(s) { return String(s).replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'}[c])); }

    _generateBotReply(input) {
        const txt = input.toLowerCase();

        // Safety-handling for urgent language
        const urgent = ['suicide','kill myself','hurt myself','end my life','i want to die','want to die','self harm'];
        for (const term of urgent) if (txt.includes(term)) {
            return [
                "I'm really sorry — I hear that you're in a lot of pain right now.",
                "If you are in immediate danger or fear for your safety, please contact your local emergency services or a crisis hotline right away.",
                "Would you like some resources or steps you can take right now to stay safe?"
            ];
        }

        // anxiety/panic
        if (/(panic|anxious|anxiety|overwhelmed)/.test(txt)) {
            return [
                "That sounds really hard. When anxiety spikes, grounding and breathing can help bring a little relief.",
                "Would you like to try a short grounding exercise or a 2-minute breathing session?"
            ];
        }

        // loneliness
        if (/(alone|lonely|no one|isolated)/.test(txt)) {
            return [
                "Feeling alone is painful — thank you for sharing that with me.",
                "If you feel like it, texting one person a short message like 'Hey — would you be free for a quick call?' can help. I can help you draft something."
            ];
        }

        // sleep related
        if (/(sleep|insomnia|can't sleep|can't fall)/.test(txt)) {
            return [
                "Sleep troubles are rough. Gentle routines (no screens, warm drink, 30-minute wind-down) can help.",
                "Would you like a short relaxation idea or a breathing pattern to try now?"
            ];
        }

        // low energy, exhaustion
        if (/(exhaust|tired|drained|can't|no energy)/.test(txt)) {
            return [
                "Being exhausted makes everything harder. Small and doable steps are kind to yourself — even one tiny win matters.",
                "Would you like a simple 5-minute activity to try that won't be draining?"
            ];
        }

        // general help request
        if (/(help|support|advice|tips|coping|cope)/.test(txt)) {
            return [
                "I can suggest coping tips: breathing, grounding, a quick walk, or a short distraction you enjoy.",
                "Would you like coping tips, motivational words, or a small activity recommendation?"
            ];
        }

        // default supportive response
        const generics = [
            "Thanks for sharing — I'm here with you. What feels hardest right now?",
            "You're doing a brave thing by checking in. Small steps can help — would you like a calming exercise or an uplifting idea?",
            "I hear you. Would you prefer breathing, grounding, a short activity, or talking more about what's on your mind?"
        ];
        return generics[Math.floor(Math.random()*generics.length)];
    }

    // confetti - simple emoji confetti
    fireConfetti() {
        const container = document.getElementById('confetti');
        if (!container) return;
        container.classList.remove('hidden');
        container.innerHTML = '';
        const emojis = ['🎉','✨','💫','🌟','💖','🎈'];
        for (let i=0;i<30;i++){
            const el = document.createElement('div');
            el.className = 'piece';
            el.style.left = (Math.random()*100) + '%';
            el.style.fontSize = (12 + Math.random()*28) + 'px';
            el.textContent = emojis[Math.floor(Math.random()*emojis.length)];
            el.style.animationDelay = (Math.random()*0.6) + 's';
            container.appendChild(el);
        }
        setTimeout(()=>{ container.classList.add('hidden'); container.innerHTML=''; }, 3300);
    }

    showInstantInsight(moodEntry) {
        // Switch to insights tab
        this.switchTab('insights');

        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // Apply filters from UI controls
    applyFilters() {
        const mood = document.getElementById('filter-mood').value;
        const start = document.getElementById('filter-start').value;
        const end = document.getElementById('filter-end').value;
        this.loadMoodHistory({ mood, start, end });
    }

    clearFilters() {
        document.getElementById('filter-mood').value = '';
        document.getElementById('filter-start').value = '';
        document.getElementById('filter-end').value = '';
        this.loadMoodHistory();
    }

    // Delete a single entry by timestamp
    deleteEntry(timestamp) {
        if (!timestamp) return;
        let moods = this.getMoods();
        moods = moods.filter(m => m.timestamp !== timestamp);
        localStorage.setItem('moods', JSON.stringify(moods));
        this.loadMoodHistory();
        this.updateInsights();
        this.updateChart();
    }

    // export moods to JSON file
    exportMoods() {
        const moods = this.getMoods();
        if (!moods || moods.length === 0) {
            alert('No mood data available to export.');
            return;
        }
        const blob = new Blob([JSON.stringify(moods, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `mood-history-${new Date().toISOString().slice(0,10)}.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
    }

    // Postcard / image export helpers
    async generatePostcardFromTimestamp(timestamp) {
        const moods = this.getMoods();
        const entry = moods.find(m => m.timestamp === timestamp);
        if (!entry) return alert('Entry not found');
        this.renderPostcard(entry);
    }

    renderPostcard(entry) {
        const area = document.getElementById('postcard-area');
        const preview = document.getElementById('postcard-preview');
        if (!area || !preview) return;
        // Clear
        preview.innerHTML = '';

        const card = document.createElement('div');
        card.className = 'postcard-card';
        const emoji = document.createElement('div');
        emoji.className = 'postcard-emoji';
        emoji.textContent = this.getMoodEmoji(entry.mood);

        const content = document.createElement('div');
        content.className = 'postcard-content';
        const title = document.createElement('div');
        title.className = 'postcard-title';
        title.textContent = `${this.capitalize(entry.mood)} • ${entry.date}`;

        const note = document.createElement('div');
        note.className = 'postcard-note';
        note.textContent = entry.note || 'A moment to remember.';

        const meta = document.createElement('div');
        meta.className = 'chat-meta';
        meta.textContent = `Logged ${entry.time}`;

        content.appendChild(title);
        content.appendChild(note);
        content.appendChild(meta);

        card.appendChild(emoji);
        card.appendChild(content);

        // For appearance respect theme
        if (document.body.classList.contains('dark-mode')) preview.classList.add('dark'); else preview.classList.remove('dark');

        preview.appendChild(card);
        area.classList.remove('hidden');
        area.setAttribute('aria-hidden', 'false');

        // keep current postcard entry for download/share
        this._currentPostcard = entry;
    }

    async downloadPostcard() {
        const preview = document.getElementById('postcard-preview');
        if (!preview || !window.html2canvas) return alert('Unable to generate image (missing library).');
        try {
            const canvas = await html2canvas(preview, { backgroundColor: null, scale: 2 });
            const url = canvas.toDataURL('image/png');
            const a = document.createElement('a');
            a.href = url;
            const name = this._currentPostcard ? `mood-postcard-${this._currentPostcard.timestamp.slice(0,10)}.png` : `mood-postcard.png`;
            a.download = name;
            document.body.appendChild(a);
            a.click();
            a.remove();
        } catch (err) {
            alert('Failed to generate postcard: ' + err.message);
        }
    }

    async sharePostcard() {
        const preview = document.getElementById('postcard-preview');
        if (!preview || !window.html2canvas) return alert('Unable to generate image (missing library).');
        try {
            const canvas = await html2canvas(preview, { backgroundColor: null, scale: 2 });
            if (navigator.canShare && navigator.canShare({ files: [] })) {
                // convert to blob
                canvas.toBlob(async (blob) => {
                    const file = new File([blob], this._currentPostcard ? `mood-${this._currentPostcard.timestamp}.png` : 'mood-postcard.png', { type: 'image/png' });
                    try { await navigator.share({ files: [file], title: 'Mood Postcard', text: 'Sharing a mood postcard' }); }
                    catch (err) { alert('Share failed: ' + err.message); }
                });
            } else {
                // fallback: open image in a new tab for user to save
                const url = canvas.toDataURL('image/png');
                const w = window.open('about:blank', '_blank');
                if (w) w.document.write(`<img src="${url}" alt="postcard" style="max-width:100%">`);
            }
        } catch (err) {
            alert('Failed to generate or share postcard: ' + err.message);
        }
    }

    closePostcard() {
        const area = document.getElementById('postcard-area');
        if (!area) return;
        area.classList.add('hidden');
        area.setAttribute('aria-hidden', 'true');
        this._currentPostcard = null;
    }

    // import moods from JSON file (merges)
    async importMoodsFromFile(file) {
        if (!file) return;
        try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            if (!Array.isArray(parsed)) throw new Error('Invalid format — expected an array of mood entries.');
            const existing = this.getMoods();
            // avoid duplicate timestamps
            const existingTimestamps = new Set(existing.map(m => m.timestamp));
            const merged = [...existing];
            parsed.forEach(m => {
                if (m.timestamp && !existingTimestamps.has(m.timestamp)) merged.push(m);
            });
            merged.sort((a,b) => new Date(a.timestamp) - new Date(b.timestamp));
            localStorage.setItem('moods', JSON.stringify(merged));
            this.loadMoodHistory();
            this.updateInsights();
            this.updateChart();
            alert('Import complete — new entries merged.');
        } catch (err) {
            alert('Failed to import: ' + err.message);
        }
    }

    // compute current and longest streaks
    computeStreaks(moods) {
        if (!moods || moods.length === 0) return { current: 0, longest: 0 };
        // We consider a streak as consecutive days where mood value >= 3 (okay or better)
        // First, map moods by date (most recent per date)
        const byDate = {};
        moods.forEach(m => {
            const d = new Date(m.timestamp).toISOString().slice(0,10);
            byDate[d] = m; // last logged of that day will overwrite earlier
        });
        const dates = Object.keys(byDate).sort();
        let longest = 0, current = 0, prevDate = null;
        const isGood = (m) => m.value >= 3;
        for (const date of dates) {
            const m = byDate[date];
            if (prevDate) {
                const p = new Date(prevDate);
                const n = new Date(date);
                const diffDays = Math.round((n - p) / (1000*60*60*24));
                if (diffDays === 1 && isGood(m) && isGood(byDate[prevDate])) {
                    current += 1;
                } else {
                    current = isGood(m) ? 1 : 0;
                }
            } else {
                current = isGood(m) ? 1 : 0;
            }
            if (current > longest) longest = current;
            prevDate = date;
        }
        return { current, longest };
    }

    // Music playlist and player methods
    _initPlaylist() {
        // curated calming tracks (sample mp3s) — replace with your own licensed files if desired
        this._playlist = [
            { id: 's1', title: 'Calm Piano', artist: 'SoundHelix', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
            { id: 's2', title: 'Gentle Waves', artist: 'SoundHelix', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
            { id: 's3', title: 'Evening Breeze', artist: 'SoundHelix', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
            { id: 's4', title: 'Quiet Strings', artist: 'SoundHelix', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' },
            { id: 's5', title: 'Soft Pads', artist: 'SoundHelix', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-7.mp3' }
        ];
    }

    openMusicPlayer() {
        const player = document.getElementById('music-player');
        if (!player) return;
        player.classList.remove('hidden');
        player.setAttribute('aria-hidden', 'false');
        this.renderPlaylist();
        const search = document.getElementById('music-search'); if (search) { search.value = ''; search.focus(); }
    }

    closeMusicPlayer() {
        const player = document.getElementById('music-player');
        if (!player) return;
        player.classList.add('hidden');
        player.setAttribute('aria-hidden', 'true');
        if (this._audioEl && !this._audioEl.paused) { this._audioEl.pause(); }
        this._currentTrackIndex = -1;
        // hide youtube player if visible
        const ycont = document.getElementById('youtube-player');
        if (ycont) { ycont.classList.add('hidden'); ycont.setAttribute('aria-hidden', 'true'); ycont.innerHTML = ''; }
        this._currentYoutubeId = null;
        this._updatePlayButton();
    }

    renderPlaylist(filter = '') {
        const list = document.getElementById('playlist');
        if (!list) return;
        const q = (filter || '').toLowerCase().trim();
        list.innerHTML = '';
        this._playlist.forEach((t, idx) => {
            if (q && !(t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q))) return;
            const el = document.createElement('div');
            el.className = 'playlist-item' + (idx === this._currentTrackIndex ? ' active' : '');
            el.dataset.idx = idx;
            el.innerHTML = `<div class='song-meta'><div class='song-title'>${t.title}</div><div class='song-artist'>${t.artist}</div></div>`;
            list.appendChild(el);
        });
        // Render remote results (iTunes) (if any) underneath local list
        if (this._remoteResults && this._remoteResults.length > 0) {
            const divider = document.createElement('div');
            divider.className = 'playlist-divider';
            divider.textContent = 'Search results (online)';
            list.appendChild(divider);
            this._remoteResults.forEach((r) => {
                const el = document.createElement('div');
                el.className = 'playlist-item remote' + ((this._audioEl && this._audioEl.src && this._audioEl.src.includes(r.url)) ? ' active' : '');
                el.dataset.remote = 'true';
                el.dataset.url = r.url || '';
                el.dataset.title = r.title || '';
                el.dataset.artist = r.artist || '';
                el.innerHTML = `<div class='song-meta'><div class='song-title'>${r.title}</div><div class='song-artist'>${r.artist} <span class="remote-label">(iTunes)</span></div></div>`;
                list.appendChild(el);
            });
        }
        // Render YouTube results (if available)
        if (this._ytResults && this._ytResults.length > 0) {
            const divider2 = document.createElement('div');
            divider2.className = 'playlist-divider';
            divider2.textContent = 'Search results (YouTube)';
            list.appendChild(divider2);
            this._ytResults.forEach((r) => {
                const el = document.createElement('div');
                el.className = 'playlist-item youtube' + ((this._currentYoutubeId && this._currentYoutubeId === r.videoId) ? ' active' : '');
                el.dataset.youtube = 'true';
                el.dataset.videoid = r.videoId || '';
                el.dataset.title = r.title || '';
                el.dataset.artist = r.artist || '';
                el.innerHTML = `<div class='song-meta'><div class='song-title'>${r.title}</div><div class='song-artist'>${r.artist} <span class="remote-label">(YouTube)</span></div></div>`;
                list.appendChild(el);
            });
        }
    }

    playTrack(index) {
        if (!this._playlist || !this._playlist[index]) return;
        const track = this._playlist[index];
        this._currentTrackIndex = index;
        if (!this._audioEl) this._audioEl = document.getElementById('audio-player');
        this._audioEl.src = track.url;
        this._audioEl.play().catch(() => {});
        // update now playing UI
        const title = document.getElementById('np-title');
        const artist = document.getElementById('np-artist');
        const emoji = document.getElementById('np-emoji');
        if (title) title.textContent = track.title;
        if (artist) artist.textContent = track.artist;
        if (emoji) emoji.textContent = '🎵';
        this._highlightActive();
        this._updatePlayButton();
    }

    // Play a remote preview URL (e.g., from iTunes)
    playRemote(url, title = '', artist = '') {
        if (!url) return;
        this._currentTrackIndex = -1; // remote now
        if (!this._audioEl) this._audioEl = document.getElementById('audio-player');
        this._audioEl.src = url;
        this._audioEl.play().catch(() => {});
        const titleEl = document.getElementById('np-title');
        const artistEl = document.getElementById('np-artist');
        const emoji = document.getElementById('np-emoji');
        if (titleEl) titleEl.textContent = title || 'Preview';
        if (artistEl) artistEl.textContent = artist || '—';
        if (emoji) emoji.textContent = '🔊';
        this._highlightActive();
        this._updatePlayButton();
    }

    // play a youtube video in the embedded iframe
    playYouTube(videoId, title = '', artist = '') {
        if (!videoId) return;
        // stop audio playback if any
        if (this._audioEl && !this._audioEl.paused) this._audioEl.pause();
        // set current youtube id
        this._currentYoutubeId = videoId;
        // update now playing info
        const titleEl = document.getElementById('np-title');
        const artistEl = document.getElementById('np-artist');
        const emoji = document.getElementById('np-emoji');
        if (titleEl) titleEl.textContent = title || 'YouTube preview';
        if (artistEl) artistEl.textContent = artist || 'YouTube';
        if (emoji) emoji.textContent = '▶️';

        // create iframe inside youtube-player container
        const container = document.getElementById('youtube-player');
        if (!container) return;
        container.innerHTML = '';
        const iframe = document.createElement('iframe');
        iframe.width = '100%'; iframe.height = '100%';
        iframe.src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`;
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
        iframe.allowFullscreen = true;
        container.appendChild(iframe);
        container.classList.remove('hidden'); container.setAttribute('aria-hidden', 'false');

        // update highlights
        this._highlightActive();
        this._updatePlayButton();
    }

    togglePlay() {
        if (!this._audioEl) this._audioEl = document.getElementById('audio-player');
        if (!this._audioEl.src && this._playlist.length) {
            this.playTrack(0); return;
        }
        if (this._audioEl.paused) { this._audioEl.play().catch(() => {}); }
        else { this._audioEl.pause(); }
        this._updatePlayButton();
    }

    prevTrack() {
        if (this._currentTrackIndex <= 0) this.playTrack(this._playlist.length - 1);
        else this.playTrack(this._currentTrackIndex - 1);
    }

    nextTrack() {
        if (this._currentTrackIndex >= this._playlist.length - 1) this.playTrack(0);
        else this.playTrack(this._currentTrackIndex + 1);
    }

    _highlightActive() {
        const items = Array.from(document.querySelectorAll('.playlist-item'));
        items.forEach(i => i.classList.remove('active'));
        // highlight local by idx
        const activeLocal = document.querySelector(`.playlist-item[data-idx="${this._currentTrackIndex}"]`);
        if (activeLocal) activeLocal.classList.add('active');
        // highlight remote if audio src matches remote url
        if (this._audioEl && this._audioEl.src) {
            const remoteActive = items.find(i => i.dataset.remote === 'true' && i.dataset.url && this._audioEl.src.includes(i.dataset.url));
            if (remoteActive) remoteActive.classList.add('active');
        }
    }

    _updatePlayButton() {
        const btn = document.getElementById('play-toggle');
        if (!btn) return;
        if (!this._audioEl) { btn.textContent = 'Play'; return; }
        btn.textContent = this._audioEl.paused ? 'Play' : 'Pause';
    }

    onTimeUpdate() {
        const seek = document.getElementById('seek');
        const elapsed = document.getElementById('time-elapsed');
        const durationEl = document.getElementById('time-duration');
        if (!this._audioEl) return;
        const cur = this._audioEl.currentTime || 0;
        const dur = this._audioEl.duration || 0;
        if (seek && dur) seek.value = Math.floor((cur / dur) * 100);
        if (elapsed) elapsed.textContent = this._formatTime(cur);
        if (durationEl) durationEl.textContent = this._formatTime(dur);
    }

    onSeek(e) {
        const val = parseInt(e.target.value, 10) || 0;
        if (!this._audioEl) return;
        const dur = this._audioEl.duration || 0;
        this._audioEl.currentTime = (val / 100) * dur;
    }

    setVolume(v) {
        if (!this._audioEl) this._audioEl = document.getElementById('audio-player');
        if (!this._audioEl) return;
        this._audioEl.volume = parseFloat(v);
    }

    // Search handler with remote search integration
    _onMusicSearchInput(q) {
        // debounce to avoid too many requests
        if (this._searchDebounce) clearTimeout(this._searchDebounce);
        this._searchDebounce = setTimeout(() => {
            this.searchPlaylist(q);
        }, 350);
    }

    async searchPlaylist(q) {
        // trim and render local filtered results quickly
        const query = (q || '').trim();
        if (!query) {
            // show only local playlist
            this._remoteResults = [];
            this.renderPlaylist('');
            return;
        }

        // show local filtered first
        this.renderPlaylist(query);

        // Only query remote when query length >= 2
        if (query.length < 2) return;

        // show a temporary placeholder while searching
        const list = document.getElementById('playlist');
        if (list) {
            const placeholder = document.createElement('div');
            placeholder.className = 'playlist-item';
            placeholder.textContent = `Searching for "${query}" ...`;
            list.appendChild(placeholder);
        }

        try {
            // iTunes Search API (no key required) - prefer the India store and song entity to find real movie/song tracks
            // Use attribute=songTerm to bias results toward exact song title matches. Fallback to US if IN returns no playable previews.
            let url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&attribute=songTerm&country=IN&limit=50`;
            let res = await fetch(url, { cache: 'no-store' });
            let data = res.ok ? await res.json() : { results: [] };

            // if India results don't provide preview clips, try US store before giving up
            const hasPreview = (data.results || []).some(r => r.previewUrl);
            if (!hasPreview) {
                url = `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&media=music&entity=song&attribute=songTerm&country=US&limit=50`;
                res = await fetch(url, { cache: 'no-store' });
                data = res.ok ? await res.json() : { results: [] };
            }

            // Map results to our internal format - include only playable previewUrl items and dedupe by trackId/previewUrl
            const raw = (data.results || []).filter(r => r.previewUrl);
            const seen = new Set();
            this._remoteResults = raw.reduce((acc, r) => {
                const key = r.trackId || r.previewUrl;
                if (seen.has(key)) return acc;
                seen.add(key);
                acc.push({
                    id: `remote_${r.trackId || Math.random().toString(36).slice(2)}`,
                    title: r.trackName || r.collectionName || 'Unknown',
                    artist: r.artistName || 'Unknown',
                    url: r.previewUrl,
                    source: 'itunes',
                    artwork: r.artworkUrl60 || r.artworkUrl100
                });
                return acc;
            }, []);

            // re-render playlist showing both local and remote results (remote separated)
            this.renderPlaylist(query);

            // If we have a YouTube key saved, query YouTube too and show video results
            const key = localStorage.getItem('vibecoders-youtube-key');
            if (key) {
                try {
                    const yurl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=25&q=${encodeURIComponent(query)}` + `&key=${encodeURIComponent(key)}`;
                    const yres = await fetch(yurl, { cache: 'no-store' });
                    if (yres.ok) {
                        const ydata = await yres.json();
                        this._ytResults = (ydata.items || []).filter(i => i.id && i.id.videoId).map(i => ({
                            id: `yt_${i.id.videoId}`,
                            videoId: i.id.videoId,
                            title: i.snippet.title,
                            artist: i.snippet.channelTitle,
                            source: 'youtube',
                            artwork: (i.snippet.thumbnails && (i.snippet.thumbnails.default && i.snippet.thumbnails.default.url)) || ''
                        }));
                        // re-render to show youtube results
                        this.renderPlaylist(query);
                    }
                } catch (e) {
                    console.warn('YouTube search failed', e.message);
                    this._ytResults = [];
                }
            }

        } catch (err) {
            // if remote fails, ignore and keep local results
            console.warn('Remote music search failed:', err.message);
        }
    }

    _formatTime(sec) {
        if (!isFinite(sec) || sec <= 0) return '0:00';
        const s = Math.floor(sec % 60); const m = Math.floor(sec / 60);
        return `${m}:${s.toString().padStart(2,'0')}`;
    }

    getMoods() {
        const moods = localStorage.getItem('moods');
        return moods ? JSON.parse(moods) : [];
    }

    updateInsights() {
        const moods = this.getMoods();
        const insightsContent = document.getElementById('insights-content');

        if (moods.length === 0) {
            insightsContent.innerHTML = '<p class="empty-state">Log your first mood to see insights!</p>';
            return;
        }

        // Calculate statistics
        const totalMoods = moods.length;
        const averageMood = (moods.reduce((sum, m) => sum + m.value, 0) / totalMoods).toFixed(1);
        const lastMood = moods[moods.length - 1];
        const moodCounts = this.getMoodCounts(moods);
        const mostFrequent = this.getMostFrequentMood(moodCounts);

        // Get trend
        const trend = this.getMoodTrend(moods);

        // Get tips based on current mood
        const tips = this.getTipsForMood(lastMood.mood);

        // Get streaks
        const streaks = this.computeStreaks(moods);

        insightsContent.innerHTML = `
            <div class="insight-card">
                <h3>🎯 Current Status</h3>
                <p><strong>Latest Mood:</strong> ${this.getMoodEmoji(lastMood.mood)} ${this.capitalize(lastMood.mood)}</p>
                <p><strong>Logged:</strong> ${lastMood.date} at ${lastMood.time}</p>
                ${lastMood.note ? `<p><strong>Note:</strong> "${lastMood.note}"</p>` : ''}
            </div>

            <div class="stats-grid">
                <div class="stat-card">
                    <span class="stat-value">${totalMoods}</span>
                    <span class="stat-label">Total Entries</span>
                </div>
                <div class="stat-card">
                    <span class="stat-value">${averageMood}/5</span>
                    <span class="stat-label">Average Mood</span>
                </div>
                <div class="stat-card">
                    <span class="stat-value">${this.getMoodEmoji(mostFrequent)}</span>
                    <span class="stat-label">Most Frequent</span>
                </div>
                <div class="stat-card">
                    <span class="stat-value">${trend}</span>
                    <span class="stat-label">Trend</span>
                </div>
                <div class="stat-card">
                    <span class="stat-value">${streaks.current}</span>
                    <span class="stat-label">Current Streak</span>
                </div>
                <div class="stat-card">
                    <span class="stat-value">${streaks.longest}</span>
                    <span class="stat-label">Longest Streak</span>
                </div>
            </div>

            <div class="tips-section">
                <h4>💡 Personalized Tips for You</h4>
                <ul>
                    ${tips.map(tip => `<li>${tip}</li>`).join('')}
                </ul>
            </div>
        `;
    }

    getMoodCounts(moods) {
        const counts = {};
        moods.forEach(m => {
            counts[m.mood] = (counts[m.mood] || 0) + 1;
        });
        return counts;
    }

    getMostFrequentMood(counts) {
        return Object.keys(counts).reduce((a, b) => counts[a] > counts[b] ? a : b);
    }

    getMoodTrend(moods) {
        if (moods.length < 2) return '➡️';
        
        const recent = moods.slice(-5);
        const firstHalf = recent.slice(0, Math.ceil(recent.length / 2));
        const secondHalf = recent.slice(Math.ceil(recent.length / 2));
        
        const firstAvg = firstHalf.reduce((sum, m) => sum + m.value, 0) / firstHalf.length;
        const secondAvg = secondHalf.reduce((sum, m) => sum + m.value, 0) / secondHalf.length;
        
        if (secondAvg > firstAvg + 0.3) return '📈 Improving';
        if (secondAvg < firstAvg - 0.3) return '📉 Declining';
        return '➡️ Stable';
    }

    getTipsForMood(mood) {
        const tips = {
            amazing: [
                'You\'re doing great! Keep up the positive momentum.',
                'Share your happiness with others - it\'s contagious!',
                'Capture this moment - write about what makes you feel amazing.',
                'Consider helping someone else today to spread the joy.'
            ],
            happy: [
                'Great to see you feeling happy! Celebrate small wins.',
                'Practice gratitude - list 3 things you\'re thankful for.',
                'Maintain healthy habits that contribute to your happiness.',
                'Connect with loved ones and share positive energy.'
            ],
            okay: [
                'It\'s perfectly fine to feel neutral. Be kind to yourself.',
                'Try a short walk or light exercise to boost your mood.',
                'Listen to uplifting music or watch something funny.',
                'Reach out to a friend for a quick chat.'
            ],
            sad: [
                'It\'s okay to feel sad. Allow yourself to process emotions.',
                'Talk to someone you trust about how you\'re feeling.',
                'Try journaling to express your thoughts and feelings.',
                'Practice self-care: rest, hydrate, and be gentle with yourself.',
                'Remember that this feeling is temporary.'
            ],
            awful: [
                'You\'re going through a tough time, but you\'re not alone.',
                'Please reach out to a trusted friend, family member, or professional.',
                'Focus on basic self-care: sleep, nutrition, and rest.',
                'Break tasks into tiny, manageable steps.',
                'Consider professional support if feelings persist.',
                'Remember: This is temporary, and you deserve support.'
            ]
        };

        return tips[mood] || tips.okay;
    }

    getMoodEmoji(mood) {
        const emojis = {
            amazing: '😄',
            happy: '😊',
            okay: '😐',
            sad: '😢',
            awful: '😭'
        };
        return emojis[mood] || '😐';
    }

    capitalize(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    loadMoodHistory(filters = null) {
        const moods = this.getMoods();
        const historyList = document.getElementById('history-list');

        if (!moods || moods.length === 0) {
            historyList.innerHTML = '<p class="empty-state">No mood entries yet. Start logging your mood!</p>';
            return;
        }

        // Apply optional filtering (mood, date range)
        let filtered = moods;
        if (filters) {
            if (filters.mood) filtered = filtered.filter(m => m.mood === filters.mood);
            if (filters.start) filtered = filtered.filter(m => new Date(m.timestamp) >= new Date(filters.start));
            if (filters.end) filtered = filtered.filter(m => new Date(m.timestamp) <= new Date(filters.end + 'T23:59:59'));
        }

        // Show moods in reverse order (newest first)
        const reversedMoods = [...filtered].reverse();

        if (reversedMoods.length === 0) {
            historyList.innerHTML = '<p class="empty-state">No entries match your filters.</p>';
            return;
        }
        
        historyList.innerHTML = reversedMoods.map((mood, index) => `
            <div class="history-item">
                <div class="history-header">
                    <div class="history-mood">
                        <span class="history-mood-emoji">${this.getMoodEmoji(mood.mood)}</span>
                        <span>${this.capitalize(mood.mood)}</span>
                    </div>
                    <div class="history-date">${mood.date} • ${mood.time}</div>
                </div>
                ${mood.note ? `<div class="history-note">"${mood.note}"</div>` : ''}
                    <div class="history-actions">
                        <button class="export-entry" data-ts="${mood.timestamp}" aria-label="Export entry">Export</button>
                        <button class="delete-entry" data-ts="${mood.timestamp}" aria-label="Delete entry">Delete</button>
                    </div>
            </div>
        `).join('');
    }

    updateChart() {
        const moods = this.getMoods();
        const chartContainer = document.querySelector('.chart-container');
        const chartEmpty = document.getElementById('chart-empty');

        if (moods.length < 2) {
            chartContainer.style.display = 'none';
            chartEmpty.style.display = 'block';
            return;
        }

        chartContainer.style.display = 'block';
        chartEmpty.style.display = 'none';

        // Prepare data for chart (last 10 entries)
        const recentMoods = moods.slice(-10);
        const labels = recentMoods.map(m => m.date);
        const data = recentMoods.map(m => m.value);

        // Destroy existing chart if it exists
        if (this.moodChart) {
            this.moodChart.destroy();
        }

        // Create new chart
        const ctx = document.getElementById('moodChart').getContext('2d');
        this.moodChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Mood Level',
                    data: data,
                    borderColor: '#667eea',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 3,
                    fill: true,
                    tension: 0.4,
                    pointRadius: 6,
                    pointHoverRadius: 8,
                    pointBackgroundColor: '#667eea',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        display: true,
                        labels: {
                            font: {
                                size: 14,
                                weight: 'bold'
                            }
                        }
                    },
                    tooltip: {
                        backgroundColor: 'rgba(0, 0, 0, 0.8)',
                        padding: 12,
                        titleFont: {
                            size: 14
                        },
                        bodyFont: {
                            size: 13
                        },
                        callbacks: {
                            label: function(context) {
                                const moodLabels = ['', 'Awful', 'Sad', 'Okay', 'Happy', 'Amazing'];
                                return `Mood: ${moodLabels[context.parsed.y]} (${context.parsed.y}/5)`;
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        max: 5,
                        ticks: {
                            stepSize: 1,
                            callback: function(value) {
                                const labels = ['', 'Awful', 'Sad', 'Okay', 'Happy', 'Amazing'];
                                return labels[value] || '';
                            },
                            font: {
                                size: 12,
                                weight: 'bold'
                            }
                        },
                        grid: {
                            color: 'rgba(0, 0, 0, 0.05)'
                        }
                    },
                    x: {
                        ticks: {
                            font: {
                                size: 11
                            },
                            maxRotation: 45,
                            minRotation: 45
                        },
                        grid: {
                            display: false
                        }
                    }
                }
            }
        });
    }

    clearHistory() {
        if (confirm('Are you sure you want to clear all mood history? This cannot be undone.')) {
            localStorage.removeItem('moods');
            this.loadMoodHistory();
            this.updateInsights();
            this.updateChart();
        }
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new MoodTracker();
});

