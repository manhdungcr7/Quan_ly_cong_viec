/**
 * Dashboard Management - Core
 * Khoa An ninh điều tra - Quản lý công việc
 * Build Version: 20250823-6
 */
(function(global){
    var BUILD='20250823-6';
    // If a newer (lexicographically greater) build is active, abort early
    if(global.__DASHBOARD_BUILD && global.__DASHBOARD_BUILD>BUILD){
        console.warn('[DashboardCore] Skip older build '+BUILD+'; active '+global.__DASHBOARD_BUILD);
        return;
    }
    // If same build already fully initialized, abort (idempotent load)
    if(global.__DASHBOARD_BUILD === BUILD && global.__DASHBOARD_READY){
        console.warn('[DashboardCore] Duplicate script load ignored (build '+BUILD+')');
        return;
    }
    global.__DASHBOARD_BUILD = BUILD;
    if(!global.__DASHBOARD_LOADS) global.__DASHBOARD_LOADS = 0;
    global.__DASHBOARD_LOADS++;
    try { console.log('%c[DashboardCore] Build '+BUILD+' (load #'+global.__DASHBOARD_LOADS+')','color:#0f766e;font-weight:600'); } catch{}

    // Guard: only define the class once; reuse existing if present
    var DashboardManager = global.DashboardManager;
    if(!DashboardManager){
        DashboardManager = class DashboardManager {
    constructor() {
        this.currentModule = 'dashboard';
        this.isMobile = window.innerWidth <= 768;
    // Exams module requires explicit user interaction to load
    this._allowExams = false;
        this._initComplete = false; // Flag to track initialization completion
        this.modules = {
            dashboard: () => this.renderDashboard(),
            documents: () => this.loadDocumentsModule(),
            schedules: () => this.loadSchedulesModule(),
            research: () => this.loadResearchModule(),
            assets: () => this.loadAssetsModule(),
            staff: () => this.loadStaffModule(),
            projects: () => this.loadProjectsModule(),
            // Deprecated alias to avoid hard error if stale menu exists
            'hoso-bai': () => this.renderDeprecatedModuleNotice('Hồ sơ bài'),
            // New modules for added menu items
            'van-ban-phap-ly': () => this.openLegalDocsDialog(),
            'khao-thi': () => this._allowExams ? this.openExamsModule() : console.log('[Dashboard] khao-thi requested but not enabled yet'),
            // (Nếu React lỗi sẽ tự fallback trong openExamsModule / _fallbackForModule)
            'danh-muc': () => this.loadHandbookModule(),
            // Utility groups
            reminders: () => this.openRemindersModule?.() || this.renderRemindersStandalone(),
            reports: () => this.openReportsModule?.() || this.renderReportsPlaceholder()
        };
        
        // Đảm bảo StorageManager được khởi tạo
        this.initializeStorage().then(() => {
            this.init();
        });
    }

    async initializeStorage() {
        if (!window.storageManager) {
            window.storageManager = new StorageManager();
            // Đợi storage khởi tạo xong
            await new Promise(resolve => setTimeout(resolve, 100));
        }
    }

    init() {
        console.log('Dashboard Manager initializing...');
        // Reset to dashboard module explicitly when initializing
        this.currentModule = 'dashboard';
        // Clear any persistent state that might interfere
        this.clearModuleState();
        // Remove deprecated menu items in case of cached HTML
        this.pruneDeprecatedMenuItems && this.pruneDeprecatedMenuItems();
        this.setupEventListeners();
    this.initSidebarToggle && this.initSidebarToggle();
        this.updateUserInfo();
        this.handleResponsive();
        // Force load dashboard as default module
        this.loadModule('dashboard');
        
        // Extra safety: force dashboard again after a short delay to override any other modules
        setTimeout(() => {
            if (this.currentModule !== 'dashboard') {
                console.warn('[Dashboard] Non-dashboard module detected after init, forcing dashboard...');
                this.forceLoadDashboard();
            }
            // Mark initialization as complete
            this._initComplete = true;
            console.log('[Dashboard] Initialization complete, user interactions now enabled');
        }, 100);
        
        this.startAutoRefresh();
    this.initNotifications();
    this.initSmartSidebarSearch && this.initSmartSidebarSearch();
        console.log('Dashboard Manager initialized successfully');
    }

    // Force load dashboard and prevent other modules from taking over
    forceLoadDashboard() {
        console.log('[Dashboard] Force loading dashboard module');
        this.currentModule = 'dashboard';
        
        // Clear the content area and render dashboard
        const container = this.getContentContainer();
        if (container) {
            container.innerHTML = '';
            this.renderDashboard();
        }
        
        // Force highlight dashboard nav
        this.highlightActiveNav();
        this.renderBreadcrumbs();
    }

    // Clear any persistent module state that might interfere
    clearModuleState() {
        try {
            // Clear any module-related localStorage that might persist state
            const keys = Object.keys(localStorage);
            keys.forEach(key => {
                if (key.includes('currentModule') || key.includes('activeModule') || key.includes('lastModule')) {
                    localStorage.removeItem(key);
                }
            });
            // Reset any global module state
            if (window.currentActiveModule) {
                delete window.currentActiveModule;
            }
            // Force dashboard in any global state tracking
            window.currentActiveModule = 'dashboard';
        } catch (e) {
            // Silent fail if localStorage access fails
        }
    }

    // Remove deprecated/hidden modules from sidebar to avoid showing stale menu due to caching
    pruneDeprecatedMenuItems() {
        try {
            const deprecated = ['hoso-bai'];
            deprecated.forEach(key => {
                document.querySelectorAll(`.dashboard-sidebar [data-module="${key}"]`).forEach(el => {
                    const li = el.closest('li') || el;
                    li.parentNode && li.parentNode.removeChild(li);
                });
            });
        } catch (e) {
            console.warn('pruneDeprecatedMenuItems failed:', e);
        }
    }

    // Sidebar toggle (collapse/expand) with persisted state
    initSidebarToggle() {
        const sidebar = document.querySelector('.dashboard-sidebar');
        const btn = document.getElementById('sidebarToggle');
        if (!sidebar || !btn) return;
        const prefKey = 'dashboard.sidebarCollapsed';
        const apply = (collapsed) => {
            sidebar.classList.toggle('collapsed', !!collapsed);
            const mainLayout = document.querySelector('.dashboard-main');
            if (mainLayout) {
                mainLayout.classList.toggle('sidebar-collapsed', !!collapsed);
            }
            btn.setAttribute('aria-expanded', String(!collapsed));
            btn.title = collapsed ? 'Mở rộng' : 'Thu hẹp';
            const icon = document.getElementById('sidebarToggleIcon');
            if (icon) {
                // Simple visual cue: flip rectangles order by opacity
                const rects = icon.querySelectorAll('rect');
                if (rects.length >= 2) {
                    rects[0].setAttribute('opacity', collapsed ? '0.55' : '0.9');
                    rects[1].setAttribute('opacity', collapsed ? '0.9' : '0.55');
                }
            }
        };
        // Load preference
        const saved = localStorage.getItem(prefKey) === '1';
        apply(saved);
        // Bind click
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            const next = !sidebar.classList.contains('collapsed');
            localStorage.setItem(prefKey, next ? '1' : '0');
            apply(next);
        });
    }
    updateUserInfo() {
        const user = getCurrentUser?.() || window.storageManager?.getCurrentUser();
        if (!user) return;
        const userNameEl = document.getElementById('userName');
        const userEmailEl = document.getElementById('userEmail');
        const userAvatarEl = document.querySelector('.user-avatar');
        if (userNameEl) userNameEl.textContent = `Xin chào, ${user.fullName || user.username}`;
        if (userEmailEl) userEmailEl.textContent = user.email || 'user@khoa-anninh.edu.vn';
        if (userAvatarEl) {
            const initials = (user.fullName || user.username || 'U')
                .split(' ').map(word => word[0]).join('').substring(0, 2).toUpperCase();
            userAvatarEl.textContent = initials;
        }
    }

    setupEventListeners() {
        const sidebar = document.querySelector('.dashboard-sidebar');
        if (sidebar) {
            sidebar.addEventListener('click', (e) => {
                const navLink = e.target.closest('.nav-link');
                if (navLink && navLink.dataset.module) {
                    e.preventDefault();
                    if (navLink.dataset.module === 'khao-thi') {
                        // Mark that user explicitly requested exams module
                        this._allowExams = true;
                    }
                    this.loadModule(navLink.dataset.module);
                }
            });
            // Sidebar quick filter
            const search = sidebar.querySelector('#sidebarSearch');
            if (search) {
                let t; // Timer for debouncing search input
                search.addEventListener('input', (e) => {
                    clearTimeout(t);
                    const q = (e.target.value || '').toLowerCase().trim();
                    localStorage.setItem('dashboard.sidebarSearch', q);
                    t = setTimeout(() => {
                        const items = sidebar.querySelectorAll('.nav-links li');
                        let visible = 0;
                        items.forEach(li => {
                            const text = (li.textContent || '').toLowerCase();
                            const show = (!q || text.includes(q));
                            li.style.display = show ? '' : 'none';
                            if (show) visible++;
                        });
                        // Show empty state if no results
                        let empty = sidebar.querySelector('#sidebarSearchEmpty');
                        if (!empty) {
                            empty = document.createElement('div');
                            empty.id = 'sidebarSearchEmpty';
                            empty.className = 'sidebar-search-empty';
                            const holder = sidebar.querySelector('.sidebar-search');
                            (holder || sidebar).appendChild(empty);
                        }
                        empty.textContent = 'Không tìm thấy mục nào';
                        empty.style.display = visible === 0 && q ? '' : 'none';
                    }, 120);
                });
                // restore saved query
                const saved = localStorage.getItem('dashboard.sidebarSearch') || '';
                if (saved) {
                    search.value = saved;
                    search.dispatchEvent(new Event('input'));
                }
            }
        }
        window.addEventListener('resize', () => this.handleResponsive());
        this.ensureSidebarVisible();
        // Breadcrumb navigation
        const bc = document.getElementById('breadcrumbs');
        if (bc) {
            bc.addEventListener('click', (e) => {
                const a = e.target.closest('a');
                if (!a) return;
                e.preventDefault();
                // Only support Home for now
                const label = (a.textContent || '').trim();
                if (label === 'Trang chủ') this.loadModule('dashboard');
            });
        }
    }

    ensureSidebarVisible() {
        const sidebar = document.querySelector('.dashboard-sidebar');
        if (!sidebar) return;
        sidebar.style.display = '';
        sidebar.classList.remove('hidden');
        sidebar.removeAttribute('aria-hidden');
    }

    // Simple in-app notifications (offline)
    initNotifications() {
        const bell = document.getElementById('notifBell');
        const drop = document.getElementById('notifDropdown');
        const badge = document.getElementById('notifBadge');
        const list = document.getElementById('notifList');
        const markAll = document.getElementById('notifMarkAll');
        const clearBtn = document.getElementById('notifClear');
        if (!bell || !drop || !badge || !list) return;
        const key = 'notifications.v1';
        const getAll = () => JSON.parse(localStorage.getItem(key) || '[]');
        const setAll = (arr) => localStorage.setItem(key, JSON.stringify(arr||[]));
        // Sound setting (persisted)
        const settingsKey = 'settings.soundNotifications';
        const getSound = () => localStorage.getItem(settingsKey) === '1';
        const setSound = (v) => localStorage.setItem(settingsKey, v ? '1' : '0');
        const render = () => {
            const items = getAll().sort((a,b)=> (b.createdAt||'').localeCompare(a.createdAt||''));
            const unread = items.filter(x=>!x.read).length;
            badge.textContent = String(unread);
            badge.hidden = unread === 0;
            list.innerHTML = items.map(x => `
                <li class="${x.read?'':'unread'}">
                    <div style="font-weight:600;color:#0f172a">${this.escapeHtml(x.title||'Thông báo')}</div>
                    <div style="font-size:12px;color:#475569">${this.escapeHtml(x.body||'')}</div>
                    <div style="font-size:11px;color:#64748b;margin-top:4px">${new Date(x.createdAt||Date.now()).toLocaleString('vi-VN')}</div>
                </li>
            `).join('');
            // also refresh right-side panel, if present
            try { this.renderNotificationsPanel && this.renderNotificationsPanel(); } catch {}
            // Inject sound toggle once
            try {
                if (!drop.querySelector('#notifSoundToggle')) {
                    const div = document.createElement('div');
                    div.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:8px 12px;border-top:1px solid #e5e7eb;gap:10px;';
                    div.innerHTML = `<label style="font-size:12px;color:#334155;">Âm thanh thông báo</label><input id="notifSoundToggle" type="checkbox" ${getSound()?'checked':''}/>`;
                    drop.appendChild(div);
                    div.querySelector('#notifSoundToggle').addEventListener('change', (e)=> setSound(!!e.target.checked));
                }
            } catch {}
        };
        render();
        bell.addEventListener('click', () => {
            const open = drop.hasAttribute('hidden');
            if (open) drop.removeAttribute('hidden'); else drop.setAttribute('hidden','');
            bell.setAttribute('aria-expanded', String(open));
        });
        document.addEventListener('click', (e) => {
            if (!drop.contains(e.target) && !bell.contains(e.target)) {
                drop.setAttribute('hidden','');
                bell.setAttribute('aria-expanded','false');
            }
        });
        markAll && markAll.addEventListener('click', () => {
            const items = getAll().map(x=>({ ...x, read:true }));
            setAll(items); render();
        });
        clearBtn && clearBtn.addEventListener('click', () => { setAll([]); render(); });
        // Expose a simple API to add notifications
        const beep = () => {
            try {
                const Ctx = window.AudioContext || window.webkitAudioContext; if (!Ctx) return;
                const ctx = new Ctx();
                const o = ctx.createOscillator(); const g = ctx.createGain();
                o.type = 'sine'; o.frequency.setValueAtTime(880, ctx.currentTime);
                g.gain.setValueAtTime(0.0001, ctx.currentTime);
                g.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.03);
                g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.25);
                o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.26);
            } catch {}
        };
        window.notify = (title, body, level='info') => {
            const n = { id: 'n_'+Date.now(), title, body, level, createdAt: new Date().toISOString(), read:false };
            const arr = getAll(); arr.push(n); setAll(arr); render();
            if (getSound()) beep();
        };

        // Deadline alerts: notify tasks that will expire within 1 hour
        const DEADLINE_KEY = 'notified.deadlines';
        const notified = new Set((() => { try { return JSON.parse(localStorage.getItem(DEADLINE_KEY)||'[]'); } catch { return []; } })());
        const saveNotified = () => localStorage.setItem(DEADLINE_KEY, JSON.stringify(Array.from(notified)));
        const checkDeadlines = () => {
            try {
                const reminders = this.getReminders();
                const now = Date.now();
                const soon = 60 * 60 * 1000; // 1h
                reminders.forEach(r => {
                    if (r.status === 'done' || !r.deadline) return;
                    const t = new Date(r.deadline).getTime(); if (isNaN(t)) return;
                    if (t >= now && (t - now) <= soon) {
                        const k = 'r_'+r.id+'_h1';
                        if (!notified.has(k)) {
                            window.notify('Nhắc việc sắp đến hạn', `${r.title||'Công việc'} hết hạn trong 1 giờ`, 'warning');
                            notified.add(k); saveNotified();
                        }
                    }
                });
            } catch {}
        };
        try { clearInterval(this._deadlineTimer); } catch {}
        this._deadlineTimer = setInterval(checkDeadlines, 60 * 1000);
        setTimeout(checkDeadlines, 2000);
    }

    handleResponsive() {
        const container = document.querySelector('.dashboard-container');
        if (!container) return;
        container.classList.toggle('narrow', window.innerWidth < 900);
    }

    loadModule(moduleId) {
        const id = moduleId || 'dashboard';
        
        // Debug: log module loads to identify what's calling khao-thi
        if (id === 'khao-thi') {
            console.log('[Dashboard] Loading khao-thi (exams) module...');
            // During initialization, prevent khao-thi from loading
            if (!this._initComplete) {
                console.log('[Dashboard] Init not complete yet, deferring khao-thi load');
                return; // simply stop; dashboard already default
            }
            if (!this._allowExams) {
                console.log('[Dashboard] Exams module not yet enabled, ignoring request');
                return;
            }
        }
        
        this.currentModule = id;
        // Reset custom breadcrumbs when switching modules
        this._customBreadcrumbs = null;
        try {
            const fn = this.modules?.[id];
            if (typeof fn === 'function') {
                fn();
            } else {
                // Unknown id -> fallback renderer
                this._fallbackForModule(id);
            }
        } catch (e) {
            console.error('Load module failed:', id, e);
            // Attempt a graceful fallback instead of a generic error screen
            this._fallbackForModule(id, e);
        } finally {
            this.renderBreadcrumbs();
            this.highlightActiveNav();
        }
    }

    // Explicitly enable exams (khao-thi) module after user consent/feature ready
    enableExamsModule() {
        this._allowExams = true;
        console.log('[Dashboard] Exams module enabled');
    }

    highlightActiveNav() {
        const links = document.querySelectorAll('.dashboard-sidebar .nav-link');
        links.forEach(a => {
            const isActive = a.dataset.module === this.currentModule;
            a.classList.toggle('active', !!isActive);
        });
        
        // Extra safety: ensure dashboard/trang chủ is marked active when currentModule is 'dashboard'
        if (this.currentModule === 'dashboard') {
            // Remove active from all links first
            links.forEach(a => a.classList.remove('active'));
            // Then specifically mark dashboard as active
            const dashboardLink = document.querySelector('.dashboard-sidebar .nav-link[data-module="dashboard"]');
            if (dashboardLink) {
                dashboardLink.classList.add('active');
            }
        }
    }

    renderBreadcrumbs() {
        const bc = document.getElementById('breadcrumbs');
        if (!bc) return;
        const map = {
            dashboard: ['Trang chủ'],
            documents: ['Trang chủ', 'Quản lý văn bản'],
            schedules: ['Trang chủ', 'Lịch công tác'],
            research: ['Trang chủ', 'Nghiên cứu khoa học'],
            assets: ['Trang chủ', 'Quản lý tài sản'],
            staff: ['Trang chủ', 'Quản lý cán bộ'],
            projects: ['Trang chủ', 'Quản lý dự án'],
            'hoso-bai': ['Trang chủ', 'Hồ sơ bài (đã gỡ bỏ)'],
            'van-ban-phap-ly': ['Trang chủ', 'Văn bản pháp lý'],
            'khao-thi': ['Trang chủ', 'Công tác khảo thí'],
            'danh-muc': ['Trang chủ', 'Sổ tay công tác'],
            reminders: ['Trang chủ', 'Nhắc việc'],
            reports: ['Trang chủ', 'Báo cáo tổng hợp']
        };
        const arr = this._customBreadcrumbs && this._customBreadcrumbs.length
            ? ['Trang chủ', ...this._customBreadcrumbs]
            : (map[this.currentModule] || ['Trang chủ']);
        bc.innerHTML = arr.map((t,i) => i===arr.length-1
            ? `<span class="current">${this.escapeHtml(t)}</span>`
            : `<a href="#">${this.escapeHtml(t)}</a><span class="sep">›</span>`
        ).join(' ');
    }

    _fallbackForModule(id, err) {
        // Prefer module-specific fallbacks
    if (id === 'van-ban-phap-ly') return this.renderLegalDocsFallback();
    // IMPORTANT: do NOT directly call exams fallback here; let openExamsModule handle retries
    if (id === 'khao-thi') return this.openExamsModule?.();
        if (id === 'hoso-bai') return this.renderDeprecatedModuleNotice('Hồ sơ bài');
        // Generic placeholder as last resort
        return this.renderPlaceholder('Module', 'puzzle-piece', '/');
    }

    renderDeprecatedModuleNotice(name = 'Module') {
        const container = this.getContentContainer();
        if (!container) return;
        container.innerHTML = `
            <div class="module-header">
                <h2><i class="fas fa-file"></i> ${this.escapeHtml(name)} (đã gỡ bỏ)</h2>
            </div>
            <div class="placeholder" style="padding:16px;color:#475569;">
                Mục này đã được loại bỏ khỏi hệ thống. Vui lòng sử dụng các mục khác trong menu bên trái.
            </div>
        `;
    }

    setBreadcrumbs(parts) { this._customBreadcrumbs = Array.isArray(parts) ? parts.slice() : null; this.renderBreadcrumbs(); }

    toast(message = '', type = 'info') {
        let box = document.getElementById('toast-container');
        if (!box) {
            box = document.createElement('div');
            box.id = 'toast-container';
            box.style.position = 'fixed';
            box.style.top = '12px';
            box.style.right = '12px';
            box.style.zIndex = '9999';
            box.style.display = 'flex';
            box.style.flexDirection = 'column';
            box.style.gap = '8px';
            document.body.appendChild(box);
        }
        const el = document.createElement('div');
        el.textContent = String(message || '');
        el.style.padding = '8px 12px';
        el.style.borderRadius = '8px';
        el.style.color = '#0f172a';
        el.style.boxShadow = '0 2px 10px rgba(0,0,0,0.08)';
        el.style.background = type === 'success' ? '#dcfce7' : type === 'error' ? '#fee2e2' : '#e2e8f0';
        box.appendChild(el);
        setTimeout(() => el.remove(), 2200);
    }

    renderPlaceholder(title = 'Module', icon = 'puzzle-piece', path = '/') {
        const container = this.getContentContainer();
        if (!container) return;
        container.innerHTML = `
            <div class="module-header">
                <h2><i class="fas fa-${this.escapeAttr(icon)}"></i> ${this.escapeHtml(title)}</h2>
                <div class="module-actions"><a class="btn" href="${this.escapeAttr(path)}">${this.escapeHtml(path)}</a></div>
            </div>
            <div class="placeholder" style="padding:16px;color:#475569;">Đang phát triển...</div>
        `;
    }

    // ===== Sổ tay công tác (Kế hoạch tuần + Weekly Planner) =====
    loadHandbookModule() {
        const el = this.getContentContainer();
        if (!el) return;
        const user = window.storageManager?.getCurrentUser?.();
        const users = window.storageManager?.getUsers?.() || [];
        const staff = window.storageManager?.getStaff?.() || [];
        const isLeader = (user?.role === 'admin' || user?.role === 'manager' || user?.isLeader);

        const getStore = () => window.storageManager?.getData?.('handbookPlans') || {};
        const setStore = (data) => window.storageManager?.setData?.('handbookPlans', data);
        // Local date helpers to avoid timezone shifts
        const fmtLocalISO = (date) => { const y = date.getFullYear(); const m = String(date.getMonth()+1).padStart(2,'0'); const d = String(date.getDate()).padStart(2,'0'); return `${y}-${m}-${d}`; };
        const parseLocalISO = (val) => {
            if (val instanceof Date) return new Date(val.getFullYear(), val.getMonth(), val.getDate());
            if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val)) { const [y,m,d] = val.split('-').map(Number); return new Date(y, m-1, d); }
            return new Date(val);
        };
        const mondayISO = (d = new Date()) => { const dt = parseLocalISO(d); const day = dt.getDay(); const diff = (day===0?-6:1)-day; dt.setDate(dt.getDate()+diff); dt.setHours(0,0,0,0); return fmtLocalISO(dt); };
        const weekKeyOf = (dateLike) => mondayISO(dateLike || new Date());

        let activeUserId = user?.id || null;
        let activeWeekKey = weekKeyOf();
    const prefsKey = 'handbookViewPrefs';
        const getPrefs = () => {
            try { return JSON.parse(localStorage.getItem(prefsKey)||'{}'); } catch { return {}; }
        };
    const setPrefs = (p) => localStorage.setItem(prefsKey, JSON.stringify({ ...getPrefs(), ...p }));
    const getExtraWeeks = (uid) => (getPrefs().extraWeeksByUser?.[uid]) || [];
    const setExtraWeeks = (uid, list) => setPrefs({ extraWeeksByUser: { ...(getPrefs().extraWeeksByUser||{}), [uid]: list } });
    const getHiddenWeeks = (uid) => (getPrefs().hiddenWeeksByUser?.[uid]) || [];
    const setHiddenWeeks = (uid, list) => setPrefs({ hiddenWeeksByUser: { ...(getPrefs().hiddenWeeksByUser||{}), [uid]: list } });
    // Typing/save badges for review textareas
    const typingTimers = {};
    const setSaveBadge = (badgeId, state) => {
        const b = document.getElementById(badgeId); if (!b) return;
        if (state === 'typing') {
            b.textContent = 'Đang nhập…';
            b.style.background = '#fef3c7'; // amber-100
            b.style.color = '#92400e';
        } else {
            b.textContent = 'Đã lưu';
            b.style.background = '#dcfce7'; // green-100
            b.style.color = '#166534';
        }
    };
    const onTypingBadge = (badgeId, delay=700) => {
        setSaveBadge(badgeId, 'typing');
        clearTimeout(typingTimers[badgeId]);
        typingTimers[badgeId] = setTimeout(() => setSaveBadge(badgeId, 'saved'), delay);
    };
    let viewMode = getPrefs().viewMode || 'plan'; // 'plan' | 'planner' | 'review'

        const personOptions = () => {
            const mapName = (u) => u.fullName || u.name || u.username || u.email || ('User ' + (u.id||''));
            const uniq = new Map();
            users.forEach(u=>uniq.set(u.id||u.username, {id:u.id||u.username,name:mapName(u)}));
            staff.forEach(s=>{ const id=s.id||s.email||s.name; if(!uniq.has(id)) uniq.set(id,{id,name:s.fullName||s.name||s.email}); });
            return Array.from(uniq.values());
        };
        const emptyPlanner = () => ({ days: { Mon: { focus:'', tasks:[], notes:'' }, Tue:{ focus:'', tasks:[], notes:'' }, Wed:{ focus:'', tasks:[], notes:'' }, Thu:{ focus:'', tasks:[], notes:'' }, Fri:{ focus:'', tasks:[], notes:'' }, Sat:{ focus:'', tasks:[], notes:'' }, Sun:{ focus:'', tasks:[], notes:'' } } });
        const getPlan = (uid, wkey) => {
            const all=getStore();
            const def={ entries: [], status: 'draft', submittedAt: null, reviewedAt: null, reviewer: null, comment: '', planner: emptyPlanner() };
            const cur=(all[wkey]?.[uid]);
            const plan = cur ? { ...def, ...cur, planner: cur.planner || emptyPlanner() } : def;
            // Normalize entries to include tasks[]
            plan.entries = Array.isArray(plan.entries) ? plan.entries.map(e=>({
                date: e.date || '',
                place: e.place || '',
                people: e.people || '',
                note: e.note || '',
                // migrate legacy title to a task if tasks missing
                tasks: Array.isArray(e.tasks) ? e.tasks : ((e.title && String(e.title).trim()) ? [{ id: Date.now()+Math.random(), text: String(e.title).trim(), done:false }] : []),
            })) : [];
            return plan;
        };
        const savePlan = (uid, wkey, plan) => { const all=getStore(); all[wkey]=all[wkey]||{}; all[wkey][uid]=plan; setStore(all); };

        const escapeHtml = (s) => String(s||'').replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
        const escapeAttr = escapeHtml;
        const statusChip = (s) => { const map={draft:['#e2e8f0','#334155','Bản nháp'],submitted:['#dbeafe','#1d4ed8','Đã gửi duyệt'],approved:['#dcfce7','#166534','Đã phê duyệt'],returned:['#fee2e2','#991b1b','Trả lại sửa']}; const [bg,fg,txt]=map[s]||map.draft; return `<span style="background:${bg};color:${fg};padding:2px 8px;border-radius:999px;font-weight:600;">${txt}</span>`; };
        const rowHtml = (it, idx, canEdit) => {
            const tasks = Array.isArray(it.tasks) ? it.tasks : [];
            const tasksHtml = tasks.length ? tasks.map((t,i)=>
                `<div class="hb-task" data-task-idx="${i}" style="display:flex;gap:8px;align-items:center;margin:4px 0;">
                    <input type="checkbox" data-task-toggle ${t.done?'checked':''} aria-label="Hoàn thành">
                    ${canEdit?`<input type="text" class="task-text" value="${escapeAttr(t.text||'')}" style="flex:1;border:1px solid #e2e8f0;border-radius:8px;padding:6px 8px;${t.done?'text-decoration:line-through;color:#94a3b8;':''}">`:`<span style="flex:1;${t.done?'text-decoration:line-through;color:#94a3b8;':''}">${escapeHtml(t.text||'')}</span>`}
                    ${canEdit?`<button class="btn btn-sm" data-task-del title="Xóa"><i class="fas fa-trash"></i></button>`:''}
                </div>`
            ).join('') : `<div style="color:#94a3b8;font-style:italic;">Chưa có công việc</div>`;
            const addRow = canEdit ? `
                <div style="display:flex;gap:8px;margin-top:6px;">
                    <input type="text" class="task-new" placeholder="Thêm công việc..." style="flex:1;border:1px dashed #cbd5e1;border-radius:8px;padding:6px 8px;">
                    <button class="btn btn-sm" data-task-add><i class="fas fa-plus"></i> Thêm công việc</button>
                </div>` : '';
            return `
            <tr data-idx="${idx}">
                <td style="border:1px solid #e2e8f0;padding:6px 8px;min-width:120px;">${canEdit?`<input type="date" data-f="date" value="${it.date||''}" />`:`${escapeHtml(it.date||'')}`}</td>
                <td style="border:1px solid #e2e8f0;padding:6px 8px;min-width:260px;">
                    <div class="task-list" data-task-list>
                        ${tasksHtml}
                    </div>
                    ${addRow}
                </td>
                <td style="border:1px solid #e2e8f0;padding:6px 8px;">${canEdit?`<input type="text" data-f="place" value="${escapeAttr(it.place||'')}" placeholder="Địa điểm"/>`:`${escapeHtml(it.place||'')}`}</td>
                <td style="border:1px solid #e2e8f0;padding:6px 8px;">${canEdit?`<input type="text" data-f="people" value="${escapeAttr(it.people||'')}" placeholder="Thành phần"/>`:`${escapeHtml(it.people||'')}`}</td>
                <td style="border:1px solid #e2e8f0;padding:6px 8px;">${canEdit?`<input type="text" data-f="note" value="${escapeAttr(it.note||'')}" placeholder="Ghi chú"/>`:`${escapeHtml(it.note||'')}`}</td>
                ${canEdit?`<td style="border:1px solid #e2e8f0;padding:6px 8px;text-align:center;"><button class="btn btn-sm" data-del title="Xóa dòng"><i class="fas fa-trash"></i></button></td>`:''}
            </tr>`;
        };
        const approvalPanel = (plan) => `
            <div class="info-box" style="margin-top:14px;display:flex;gap:10px;align-items:flex-start;">
                <div style="flex:1;">
                    <label for="hbComment" style="display:block;margin-bottom:6px;font-weight:600;color:#0f172a;">Ý kiến lãnh đạo</label>
                    <textarea id="hbComment" rows="3" style="width:100%;border:1px solid #e2e8f0;border-radius:8px;padding:8px;" placeholder="Nhập nhận xét">${escapeHtml(plan.comment||'')}</textarea>
                </div>
                <div style="display:flex;gap:8px;align-items:flex-end;">
                    <button id="hbReturn" class="btn"><i class="fas fa-rotate-left"></i> Trả lại</button>
                    <button id="hbApprove" class="btn btn-success"><i class="fas fa-check"></i> Phê duyệt</button>
                </div>
            </div>`;
        // Weekly Planner helpers
    const dayKeys = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
        const dayLabels = { Mon:'Thứ 2', Tue:'Thứ 3', Wed:'Thứ 4', Thu:'Thứ 5', Fri:'Thứ 6', Sat:'Thứ 7', Sun:'Chủ nhật' };
    const nextWeekKey = (wkey) => { const d = parseLocalISO(wkey); d.setDate(d.getDate()+7); return mondayISO(d); };
    const prevWeekKey = (wkey) => { const d = parseLocalISO(wkey); d.setDate(d.getDate()-7); return mondayISO(d); };
        const donutSvg = (done, total) => {
            const pct = total>0 ? Math.round((done/total)*100) : 0;
            const r=16, c=2*Math.PI*r, doneLen = (pct/100)*c;
            return `
            <svg width="48" height="48" viewBox="0 0 40 40" aria-label="Progress ${pct}%">
                <circle cx="20" cy="20" r="16" fill="none" stroke="#e2e8f0" stroke-width="6"/>
                <circle cx="20" cy="20" r="16" fill="none" stroke="#22c55e" stroke-width="6" stroke-linecap="round"
                        stroke-dasharray="${doneLen} ${c-doneLen}" transform="rotate(-90 20 20)"/>
                <text x="20" y="22" text-anchor="middle" font-size="10" fill="#0f172a">${pct}%</text>
            </svg>`;
        };
    const toDate = (iso) => parseLocalISO(iso);
        const fmt2 = (n) => String(n).padStart(2,'0');
        const fmtDM = (d) => `${fmt2(d.getDate())}/${fmt2(d.getMonth()+1)}`;
    const weekRangeLabel = (wkIso) => { const d = parseLocalISO(wkIso); d.setHours(0,0,0,0); const start = new Date(d); const end = new Date(d); end.setDate(end.getDate()+6); return `${fmtDM(start)} – ${fmtDM(end)}`; };
        const ensureWeekExists = (uid, wk) => {
            // Add to extras if missing, and ensure an empty plan is saved for visibility
            const extras = getExtraWeeks(uid);
            if (!extras.includes(wk)) {
                const merged = Array.from(new Set([...extras, wk])).sort((a,b)=> toDate(a)-toDate(b));
                setExtraWeeks(uid, merged);
            }
            const plan = getPlan(uid, wk);
            savePlan(uid, wk, plan);
        };
        const allWeeksForUser = (uid) => {
            try { const all = getStore(); return Object.keys(all).filter(k => !!(all?.[k]?.[uid])); } catch { return []; }
        };
        const weekTabsHtml = (uid) => {
            const base = mondayISO();
            const extras = getExtraWeeks(uid);
            const stored = allWeeksForUser(uid);
            const hidden = new Set(getHiddenWeeks(uid));
            const tabs = Array.from(new Set([base, ...extras, ...stored, activeWeekKey]))
                .filter(wk => wk===activeWeekKey || !hidden.has(wk));
            const sorted = tabs.sort((a,b)=> toDate(a)-toDate(b));
            return `
                <div class="tabset" role="tablist" aria-label="Chọn tuần" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
                    <button type="button" class="btn" data-week-prev title="Tuần trước" aria-label="Tuần trước" style="border:none;background:#f1f5f9;padding:8px 10px;border-radius:8px;"><i class="fas fa-chevron-left"></i></button>
                    ${sorted.map((wk, idx)=>`
                        <button class="btn ${wk===activeWeekKey?'btn-primary':''}" data-week="${wk}" role="tab" aria-selected="${wk===activeWeekKey}" style="border:none;background:${wk===activeWeekKey?'#fff':'#f1f5f9'};color:#0f172a;padding:8px 12px;border-radius:8px;font-weight:600;">${weekRangeLabel(wk)}</button>
                    `).join('')}
                    <button id="btnAddWeek" type="button" class="btn" data-add-week="1" title="Thêm tuần"><i class="fas fa-plus"></i> Thêm tuần</button>
                    <button type="button" class="btn" data-manage-weeks title="Quản lý tuần" aria-label="Quản lý tuần" style="border:none;background:#f1f5f9;padding:8px 10px;border-radius:8px;"><i class="fas fa-sliders"></i></button>
                    <button type="button" class="btn" data-week-next title="Tuần sau" aria-label="Tuần sau" style="border:none;background:#f1f5f9;padding:8px 10px;border-radius:8px;"><i class="fas fa-chevron-right"></i></button>
                </div>`;
        };

        const plannerGridHtml = (plan, canEditSelf) => {
            const planner = plan.planner || emptyPlanner();
            return `
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">${weekTabsHtml(activeUserId)}</div>
                <div class="planner-grid" style="display:grid;grid-template-columns:repeat(7,minmax(220px,1fr));gap:12px;align-items:start;">
                    ${dayKeys.map(dk=>{
                        const day = planner.days[dk] || {focus:'',tasks:[],notes:''};
                        const total = day.tasks.length; const done = day.tasks.filter(t=>t.done).length;
                        return `
                        <div class="day-card" data-day="${dk}" style="background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;padding:12px;box-shadow:0 1px 6px rgba(15,23,42,.05);display:flex;flex-direction:column;gap:10px;min-height:320px;">
                            <div style="display:flex;justify-content:space-between;align-items:center;">
                                <div style="font-weight:700;color:#0f172a;">${dayLabels[dk]||dk}</div>
                                <div>${donutSvg(done,total)}</div>
                            </div>
                            <div>
                                <label style="font-size:12px;color:#475569;margin-bottom:4px;display:block;">Main Focus</label>
                                ${canEditSelf?`<input type="text" class="focus-input" value="${escapeAttr(day.focus||'')}" placeholder="Mục tiêu chính" style="width:100%;padding:8px;border:1px solid #e2e8f0;border-radius:8px;"/>`:`<div style="color:#0f172a">${escapeHtml(day.focus||'')}</div>`}
                            </div>
                            <div>
                                <label style="font-size:12px;color:#475569;margin-bottom:6px;display:block;">Công việc</label>
                                <div class="tasks" style="display:flex;flex-direction:column;gap:6px;">
                                    ${day.tasks.map((t,i)=>`
                                        <div class="task-row" data-idx="${i}" style="display:flex;gap:8px;align-items:center;">
                                            <input type="checkbox" ${t.done?'checked':''} aria-label="Đánh dấu hoàn thành"/>
                                            <input type="text" class="task-input" value="${escapeAttr(t.text||'')}" ${canEditSelf?'':'disabled'} style="flex:1;border:1px solid #e2e8f0;border-radius:8px;padding:6px 8px;${t.done?'text-decoration:line-through;color:#94a3b8;':''}"/>
                                            ${canEditSelf?`<button class="btn btn-sm" data-del title="Xóa"><i class="fas fa-trash"></i></button>`:''}
                                        </div>
                                    `).join('')}
                                </div>
                                ${canEditSelf?`<input type="text" class="new-task" placeholder="Thêm công việc và nhấn Enter" style="margin-top:6px;width:100%;padding:8px;border:1px dashed #cbd5e1;border-radius:8px;"/>`:''}
                            </div>
                            <div>
                                <label style="font-size:12px;color:#475569;margin-bottom:4px;display:block;">Notes</label>
                                ${canEditSelf?`<textarea class="notes" rows="3" style="width:100%;border:1px solid #e2e8f0;border-radius:8px;padding:8px;" placeholder="Ghi chú...">${escapeHtml(day.notes||'')}</textarea>`:`<div style="white-space:pre-wrap;color:#334155;">${escapeHtml(day.notes||'')}</div>`}
                            </div>
                        </div>
                        `;}).join('')}
                </div>
            `;
        };

        const render = () => {
            const people = personOptions();
            if (!activeUserId && people[0]) activeUserId = people[0].id;
            const plan = getPlan(activeUserId, activeWeekKey);
            const personName = (people.find(p=>p.id===activeUserId)?.name) || '—';
            const canEditSelf = (!isLeader || user?.id===activeUserId);

            el.innerHTML = `
                <div class="module-header">
                    <h2><i class="fas fa-book-open"></i> Sổ tay công tác</h2>
                    <div class="module-actions" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                        <div class="tabset" role="tablist" aria-label="Chế độ xem" style="display:flex;background:#f1f5f9;border-radius:10px;padding:4px;">
                            <button id="hbTabPlan" class="btn ${viewMode==='plan'?'btn-primary':''}" role="tab" aria-selected="${viewMode==='plan'}" style="border:none;background:${viewMode==='plan'?'#fff':'transparent'};padding:8px 12px;border-radius:8px;font-weight:600;"><i class="fas fa-list"></i> Kế hoạch</button>
                            <button id="hbTabPlanner" class="btn ${viewMode==='planner'?'btn-primary':''}" role="tab" aria-selected="${viewMode==='planner'}" style="border:none;background:${viewMode==='planner'?'#fff':'transparent'};padding:8px 12px;border-radius:8px;font-weight:600;"><i class="fas fa-table-columns"></i> Weekly Planner</button>
                            <button id="hbTabReview" class="btn ${viewMode==='review'?'btn-primary':''}" role="tab" aria-selected="${viewMode==='review'}" style="border:none;background:${viewMode==='review'?'#fff':'transparent'};padding:8px 12px;border-radius:8px;font-weight:600;"><i class="fas fa-comment-dots"></i> Nhận xét kết quả</button>
                        </div>
                        ${isLeader ? `<select id=\"hbPerson\" class=\"btn\" aria-label=\"Chọn cá nhân\">${people.map(p=>`<option value=\"${p.id}\" ${p.id===activeUserId?'selected':''}>${escapeHtml(p.name)}</option>`).join('')}</select>` : `<span style=\"color:#475569\"><i class=\"fas fa-user\"></i> ${escapeHtml(personName)}</span>`}
                        ${viewMode==='plan' ? `
                            <input id="hbWeek" type="date" class="btn" aria-label="Chọn tuần" value="${activeWeekKey}" />
                            <button id="hbPrev" class="btn" title="Tuần trước"><i class="fas fa-chevron-left"></i></button>
                            <button id="hbNext" class="btn" title="Tuần sau"><i class="fas fa-chevron-right"></i></button>
                            ${canEditSelf ? `<button id=\"hbAdd\" class=\"btn btn-success\"><i class=\"fas fa-plus\"></i> Thêm dòng</button>` : ''}
                            ${user?.id===activeUserId ? `<button id=\"hbSubmit\" class=\"btn btn-primary\"><i class=\"fas fa-paper-plane\"></i> Gửi duyệt</button>` : ''}
                        `: ''}
                    </div>
                </div>

                <div class="info-box" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
                    <div><strong>Tuần:</strong> ${activeWeekKey}</div>
                    <div><strong>Cá nhân:</strong> ${escapeHtml(personName)}</div>
                    <div><strong>Trạng thái:</strong> ${statusChip(plan.status)}</div>
                    ${plan.comment ? `<div style=\"color:#334155\"><strong>Nhận xét lãnh đạo:</strong> ${escapeHtml(plan.comment)}</div>`:''}
                </div>

                ${viewMode==='plan' ? `
                    <div class="table-wrap" style="margin-top:12px;overflow:auto;">
                        <table class="table" style="width:100%;min-width:760px;border-collapse:separate;border-spacing:0;">
                            <thead>
                                <tr style="background:#f8fafc;color:#0f172a;text-align:left;">
                                    <th style="padding:10px 12px;border:1px solid #e2e8f0;">Ngày</th>
                                    <th style="padding:10px 12px;border:1px solid #e2e8f0;">Nội dung công việc</th>
                                    <th style="padding:10px 12px;border:1px solid #e2e8f0;">Địa điểm</th>
                                    <th style="padding:10px 12px;border:1px solid #e2e8f0;">Thành phần</th>
                                    <th style="padding:10px 12px;border:1px solid #e2e8f0;">Ghi chú</th>
                                    ${canEditSelf ? `<th style=\"padding:10px 12px;border:1px solid #e2e8f0;width:1%\"></th>`:''}
                                </tr>
                            </thead>
                            <tbody id="hbBody">
                                ${plan.entries.length ? plan.entries.map((it,idx)=>rowHtml(it, idx, canEditSelf)).join('') : `<tr><td colspan=\"6\" style=\"color:#64748b;border:1px solid #e2e8f0;padding:12px;\">Chưa có nội dung. ${canEditSelf?'Nhấn \"Thêm dòng\" để lập kế hoạch.':''}</td></tr>`}
                            </tbody>
                        </table>
                    </div>
                    ${isLeader && user?.id!==activeUserId ? approvalPanel(plan) : ''}
                ` : viewMode==='planner' ? `
                    <div class="planner-toolbar" style="display:flex;gap:8px;align-items:center;justify-content:space-between;margin:8px 0 4px;">
                        <div></div>
                        <div style="display:flex;gap:8px;">
                            ${user?.id===activeUserId ? `<button id=\"hbSubmitPlanner\" class=\"btn btn-primary\"><i class=\"fas fa-paper-plane\"></i> Gửi duyệt</button>` : ''}
                            ${isLeader && user?.id!==activeUserId ? `<button id=\"hbLeaderApprove\" class=\"btn btn-success\"><i class=\"fas fa-check\"></i> Duyệt tuần</button>` : ''}
                        </div>
                    </div>
                    ${plannerGridHtml(plan, canEditSelf)}
                ` : `
                    <div class="review-wrap" style="display:flex;flex-direction:column;gap:12px;margin-top:8px;">
                        <div class="info-box" style="display:flex;gap:12px;color:#475569;flex-wrap:wrap;">
                            <div><strong>Tuần:</strong> ${activeWeekKey}</div>
                            <div><strong>Cá nhân:</strong> ${escapeHtml(personName)}</div>
                            <div><strong>Trạng thái:</strong> ${statusChip(plan.status)}</div>
                        </div>
                        <div>
                            <label style="display:block;font-weight:600;color:#0f172a;margin-bottom:6px;">Báo cáo kết quả tuần</label>
                            ${user?.id===activeUserId ? `
                                <div style=\"position:relative\"> 
                                    <textarea id=\"rvSelf\" rows=\"6\" style=\"width:100%;border:1px solid #e2e8f0;border-radius:10px;padding:10px\" placeholder=\"Tổng hợp kết quả tuần, công việc đã hoàn thành, tồn đọng...\">${escapeHtml((plan.result?.selfReport)||'')}</textarea>
                                    <span id=\"rvSelfBadge\" style=\"position:absolute;top:6px;right:8px;background:#dcfce7;color:#166534;border-radius:999px;padding:2px 8px;font-size:12px;\">Đã lưu</span>
                                </div>
                            ` : `<div style=\"white-space:pre-wrap;border:1px solid #e2e8f0;border-radius:10px;padding:10px;background:#f8fafc;\">${escapeHtml((plan.result?.selfReport)||'—')}</div>`}
                        </div>
                        <div>
                            <label style="display:block;font-weight:600;color:#0f172a;margin-bottom:6px;">Nhận xét lãnh đạo</label>
                            ${isLeader ? `
                                <div style=\"position:relative\">
                                    <textarea id=\"rvLeader\" rows=\"4\" style=\"width:100%;border:1px solid #e2e8f0;border-radius:10px;padding:10px\" placeholder=\"Ý kiến đánh giá...\">${escapeHtml(plan.comment||'')}</textarea>
                                    <span id=\"rvLeaderBadge\" style=\"position:absolute;top:6px;right:8px;background:#dcfce7;color:#166534;border-radius:999px;padding:2px 8px;font-size:12px;\">Đã lưu</span>
                                </div>
                            ` : `<div style=\"white-space:pre-wrap;border:1px solid #e2e8f0;border-radius:10px;padding:10px;background:#f8fafc;\">${escapeHtml(plan.comment||'—')}</div>`}
                        </div>
                        ${isLeader && user?.id!==activeUserId ? `<div style=\"display:flex;gap:8px;justify-content:flex-end;\"><button id=\"rvReturn\" class=\"btn\"><i class=\"fas fa-rotate-left\"></i> Trả lại</button><button id=\"rvApprove\" class=\"btn btn-success\"><i class=\"fas fa-check\"></i> Phê duyệt</button></div>`: ''}
                    </div>
                `}
            `;

            // Tab switching
            document.getElementById('hbTabPlan')?.addEventListener('click', ()=>{ viewMode='plan'; setPrefs({viewMode}); render(); });
            document.getElementById('hbTabPlanner')?.addEventListener('click', ()=>{ viewMode='planner'; setPrefs({viewMode}); render(); });
            document.getElementById('hbTabReview')?.addEventListener('click', ()=>{ viewMode='review'; setPrefs({viewMode}); render(); });

            document.getElementById('hbWeek')?.addEventListener('change', (e)=>{ activeWeekKey = weekKeyOf(e.target.value); render(); });
            document.getElementById('hbPrev')?.addEventListener('click', ()=>{ const d=parseLocalISO(activeWeekKey); d.setDate(d.getDate()-7); activeWeekKey=weekKeyOf(d); render(); });
            document.getElementById('hbNext')?.addEventListener('click', ()=>{ const d=parseLocalISO(activeWeekKey); d.setDate(d.getDate()+7); activeWeekKey=weekKeyOf(d); render(); });
            document.getElementById('hbPerson')?.addEventListener('change', (e)=>{ activeUserId = e.target.value; render(); });
            document.getElementById('hbAdd')?.addEventListener('click', ()=>{ const p=getPlan(activeUserId,activeWeekKey); p.entries.push({ date: activeWeekKey, title:'', place:'', people:'', note:'' }); savePlan(activeUserId,activeWeekKey,p); render(); });
            document.getElementById('hbSubmit')?.addEventListener('click', ()=>{ const p = getPlan(activeUserId, activeWeekKey); p.status = 'submitted'; p.submittedAt = new Date().toISOString(); savePlan(activeUserId, activeWeekKey, p); this.toast('Đã gửi kế hoạch tuần để duyệt'); render(); });

            // Global delegated handlers for week tabs and Add Week (works across re-renders and views)
            if (!el.dataset.weekDelegatesBound) {
                el.addEventListener('click', (e)=>{
                    // Add Week
                    const addBtn = e.target.closest?.('[data-add-week="1"],#btnAddWeek');
                    if (addBtn) {
                        e.preventDefault();
                        const base = mondayISO();
                        const current = Array.from(new Set([base, ...getExtraWeeks(activeUserId), activeWeekKey]))
                            .sort((a,b)=> toDate(a)-toDate(b));
                        const last = current[current.length-1] || base;
                        const next = nextWeekKey(last);
                        const newExtras = Array.from(new Set([ ...getExtraWeeks(activeUserId), next ]))
                            .sort((a,b)=> toDate(a)-toDate(b));
                        setExtraWeeks(activeUserId, newExtras);
                        // Ensure it's visible if previously hidden
                        setHiddenWeeks(activeUserId, getHiddenWeeks(activeUserId).filter(w=>w!==next));
                        // Create empty plan to ensure visibility
                        const np = getPlan(activeUserId, next);
                        savePlan(activeUserId, next, np);
                        activeWeekKey = next;
                        render();
                        return;
                    }
                    // Manage weeks modal
                    if (e.target.closest?.('[data-manage-weeks]')) {
                        e.preventDefault();
                        openManageWeeksModal();
                        return;
                    }
                    // Previous / Next week navigation
                    if (e.target.closest?.('[data-week-prev]')) {
                        activeWeekKey = prevWeekKey(activeWeekKey);
                        ensureWeekExists(activeUserId, activeWeekKey);
                        render();
                        return;
                    }
                    if (e.target.closest?.('[data-week-next]')) {
                        activeWeekKey = nextWeekKey(activeWeekKey);
                        ensureWeekExists(activeUserId, activeWeekKey);
                        render();
                        return;
                    }
                    // Switch week
                    const wkBtn = e.target.closest?.('[data-week]');
                    if (wkBtn) {
                        const wk = wkBtn.getAttribute('data-week');
                        if (wk) { activeWeekKey = wk; render(); }
                    }
                });
                el.dataset.weekDelegatesBound = '1';
            }

            // Manage Weeks Modal implementation
            const openManageWeeksModal = () => {
                const base = mondayISO();
                const extras = getExtraWeeks(activeUserId);
                const stored = allWeeksForUser(activeUserId);
                const known = Array.from(new Set([base, ...extras, ...stored])).sort((a,b)=>toDate(a)-toDate(b));
                const hidden = new Set(getHiddenWeeks(activeUserId));
                const mc = document.getElementById('modalContainer') || document.body;
                const overlay = document.createElement('div');
                overlay.style.position='fixed'; overlay.style.inset='0'; overlay.style.background='rgba(15,23,42,0.35)'; overlay.style.zIndex='9999'; overlay.style.display='flex'; overlay.style.alignItems='center'; overlay.style.justifyContent='center';
                const rows = known.map(wk => {
                    const p = getPlan(activeUserId, wk);
                    const status = p.status || 'draft';
                    const disDel = status==='approved';
                    return `
                        <div class="wk-row" data-wk="${wk}" style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 0;border-bottom:1px solid #e2e8f0;">
                            <div style="display:flex;flex-direction:column;gap:2px;">
                                <div style="font-weight:600;color:#0f172a;">${weekRangeLabel(wk)}</div>
                                <div style="color:#64748b;font-size:12px;">${wk} · Trạng thái: ${statusChip(status)}</div>
                            </div>
                            <div style="display:flex;gap:8px;align-items:center;">
                                <label style="display:flex;align-items:center;gap:6px;color:#334155;font-size:14px;">
                                    <input type="checkbox" data-week-show-toggle ${hidden.has(wk)?'':'checked'} /> Hiển thị
                                </label>
                                <button class="btn btn-sm" data-week-delete ${disDel?'disabled':''} title="Xóa dữ liệu tuần"><i class="fas fa-trash"></i></button>
                            </div>
                        </div>`;
                }).join('');
                overlay.innerHTML = `
                    <div role="dialog" aria-modal="true" style="background:#fff;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,0.18);padding:16px;max-width:680px;width:92vw;">
                        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                            <div style="font-weight:700;color:#0f172a;font-size:18px"><i class="fas fa-sliders"></i> Quản lý tuần hiển thị</div>
                            <button id="wmClose" class="btn" aria-label="Đóng" style="background:transparent;border:none;font-size:18px;color:#64748b">×</button>
                        </div>
                        <div style="max-height:60vh;overflow:auto;padding:4px 2px;">${rows || '<div style="color:#94a3b8;">Chưa có tuần.</div>'}</div>
                        <div style="display:flex;gap:8px;justify-content:space-between;margin-top:10px;">
                            <button id="wmShowAll" class="btn"><i class="fas fa-eye"></i> Hiện tất cả</button>
                            <div style="display:flex;gap:8px;">
                                <button id="wmCloseBtn" class="btn">Đóng</button>
                            </div>
                        </div>
                    </div>`;
                mc.appendChild(overlay);
                const close = ()=> overlay.remove();
                overlay.querySelector('#wmClose')?.addEventListener('click', close);
                overlay.addEventListener('click', (e)=>{ if (e.target===overlay) close(); });
                overlay.querySelector('#wmCloseBtn')?.addEventListener('click', close);
                overlay.querySelector('#wmShowAll')?.addEventListener('click', ()=>{
                    setHiddenWeeks(activeUserId, []); this.toast('Đã hiển thị tất cả tuần'); close(); render();
                });
                // Toggle show/hide
                overlay.querySelectorAll('[data-week-show-toggle]')?.forEach((chk)=>{
                    chk.addEventListener('change', (ev)=>{
                        const row = ev.target.closest('.wk-row'); if (!row) return;
                        const wk = row.getAttribute('data-wk');
                        const cur = new Set(getHiddenWeeks(activeUserId));
                        if (ev.target.checked) cur.delete(wk); else cur.add(wk);
                        setHiddenWeeks(activeUserId, Array.from(cur));
                        // If hiding active week, keep it visible until user switches away (tabs renderer already keeps active visible)
                        render();
                    });
                });
                // Delete data
                overlay.querySelectorAll('[data-week-delete]')?.forEach(btn => btn.addEventListener('click', ()=>{
                    const row = btn.closest('.wk-row'); if (!row) return;
                    const wk = row.getAttribute('data-wk');
                    if (!confirm('Xóa toàn bộ dữ liệu của tuần này? Hành động không thể hoàn tác.')) return;
                    // Remove from store
                    const all = getStore();
                    if (all[wk]) {
                        delete all[wk][activeUserId];
                        if (!Object.keys(all[wk]).length) delete all[wk];
                        setStore(all);
                    }
                    // Also remove from extras and hidden lists
                    setExtraWeeks(activeUserId, getExtraWeeks(activeUserId).filter(x=>x!==wk));
                    setHiddenWeeks(activeUserId, getHiddenWeeks(activeUserId).filter(x=>x!==wk));
                    // If deleting current active week, move focus
                    if (activeWeekKey === wk) {
                        const k = known.filter(x=>x!==wk);
                        const fallback = k[k.length-1] || mondayISO();
                        activeWeekKey = fallback;
                    }
                    this.toast('Đã xóa dữ liệu tuần', 'success');
                    close();
                    render();
                }));
            };

            // Keyboard navigation: ArrowLeft / ArrowRight to switch weeks in Weekly Planner view
            if (!el.dataset.weekKeysBound) {
                const onKey = (e) => {
                    // Only react in Weekly Planner view and when not typing inside inputs
                    if (viewMode !== 'planner') return;
                    const t = e.target;
                    const tag = (t && t.tagName ? t.tagName.toLowerCase() : '');
                    if (t?.isContentEditable || tag === 'input' || tag === 'textarea' || tag === 'select') return;
                    if (e.key === 'ArrowLeft') {
                        e.preventDefault();
                        activeWeekKey = prevWeekKey(activeWeekKey);
                        ensureWeekExists(activeUserId, activeWeekKey);
                        render();
                    } else if (e.key === 'ArrowRight') {
                        e.preventDefault();
                        activeWeekKey = nextWeekKey(activeWeekKey);
                        ensureWeekExists(activeUserId, activeWeekKey);
                        render();
                    }
                };
                document.addEventListener('keydown', onKey);
                el.dataset.weekKeysBound = '1';
            }

            // Delegated edit/delete within tbody (Plan view)
            el.querySelector('#hbBody')?.addEventListener('input', (ev)=>{
                const row = ev.target.closest('tr'); if(!row) return;
                const idx = Number(row.dataset.idx);
                const p = getPlan(activeUserId, activeWeekKey);
                const fields = ['date','place','people','note'];
                fields.forEach(f=>{ const elx = row.querySelector(`[data-f="${f}"]`); if (elx) p.entries[idx][f] = elx.value; });
                // Task text editing
                if (ev.target.classList?.contains('task-text')) {
                    const tRow = ev.target.closest('.hb-task');
                    if (tRow) {
                        const tIdx = Number(tRow.getAttribute('data-task-idx'));
                        p.entries[idx].tasks = p.entries[idx].tasks || [];
                        if (p.entries[idx].tasks[tIdx]) {
                            p.entries[idx].tasks[tIdx].text = ev.target.value;
                        }
                    }
                }
                savePlan(activeUserId, activeWeekKey, p);
            });
            el.querySelector('#hbBody')?.addEventListener('click', (ev)=>{
                const row = ev.target.closest('tr'); if(!row) return;
                const idx = Number(row.dataset.idx);
                const p = getPlan(activeUserId, activeWeekKey);
                // Delete row
                const delRowBtn = ev.target.closest('[data-del]');
                if (delRowBtn) { p.entries.splice(idx,1); savePlan(activeUserId,activeWeekKey,p); render(); return; }
                // Add task
                const addBtn = ev.target.closest('[data-task-add]');
                if (addBtn) {
                    const input = row.querySelector('.task-new');
                    const text = (input?.value||'').trim(); if (!text) return;
                    p.entries[idx].tasks = p.entries[idx].tasks || [];
                    p.entries[idx].tasks.push({ id: Date.now(), text, done:false });
                    savePlan(activeUserId, activeWeekKey, p); render(); return;
                }
                // Delete task
                const delTaskBtn = ev.target.closest('[data-task-del]');
                if (delTaskBtn) {
                    const tRow = ev.target.closest('.hb-task');
                    const tIdx = Number(tRow?.getAttribute('data-task-idx'));
                    if (!isNaN(tIdx)) {
                        p.entries[idx].tasks.splice(tIdx,1);
                        savePlan(activeUserId, activeWeekKey, p); render();
                    }
                    return;
                }
            });
            // Toggle checkbox and Enter to add task
            el.querySelector('#hbBody')?.addEventListener('change', (ev)=>{
                const row = ev.target.closest('tr'); if(!row) return;
                const idx = Number(row.dataset.idx);
                const p = getPlan(activeUserId, activeWeekKey);
                if (ev.target.matches('[data-task-toggle]')) {
                    const tRow = ev.target.closest('.hb-task');
                    const tIdx = Number(tRow?.getAttribute('data-task-idx'));
                    p.entries[idx].tasks = p.entries[idx].tasks || [];
                    if (!isNaN(tIdx) && p.entries[idx].tasks[tIdx]) {
                        p.entries[idx].tasks[tIdx].done = !!ev.target.checked;
                        savePlan(activeUserId, activeWeekKey, p);
                        // Visual refresh for strike-through
                        render();
                    }
                }
            });
            el.querySelector('#hbBody')?.addEventListener('keydown', (ev)=>{
                if (!ev.target.classList?.contains('task-new')) return;
                if (ev.key==='Enter') {
                    ev.preventDefault();
                    const row = ev.target.closest('tr'); if(!row) return;
                    const idx = Number(row.dataset.idx);
                    const p = getPlan(activeUserId, activeWeekKey);
                    const text = ev.target.value.trim(); if (!text) return;
                    p.entries[idx].tasks = p.entries[idx].tasks || [];
                    p.entries[idx].tasks.push({ id: Date.now(), text, done:false });
                    savePlan(activeUserId, activeWeekKey, p); render();
                }
            });

            // Approval actions (leaders viewing others)
            document.getElementById('hbApprove')?.addEventListener('click', ()=>{ const p = getPlan(activeUserId, activeWeekKey); p.status = 'approved'; p.reviewedAt = new Date().toISOString(); p.reviewer = user?.fullName || user?.username || 'Lãnh đạo'; p.comment = document.getElementById('hbComment')?.value || ''; savePlan(activeUserId, activeWeekKey, p); this.toast('Đã phê duyệt kế hoạch'); render(); });
            document.getElementById('hbReturn')?.addEventListener('click', ()=>{ const p = getPlan(activeUserId, activeWeekKey); p.status = 'returned'; p.reviewedAt = new Date().toISOString(); p.reviewer = user?.fullName || user?.username || 'Lãnh đạo'; p.comment = document.getElementById('hbComment')?.value || ''; savePlan(activeUserId, activeWeekKey, p); this.toast('Đã trả lại kế hoạch cần chỉnh sửa'); render(); });

            // Planner events
            if (viewMode==='planner') {
                // Week tabs
                el.querySelectorAll('[data-week]')?.forEach(btn => btn.addEventListener('click', ()=>{ const wk = btn.getAttribute('data-week'); if (wk) { activeWeekKey = wk; render(); } }));
                document.getElementById('btnAddWeek')?.addEventListener('click', ()=>{
                    const base = mondayISO();
                    const current = Array.from(new Set([base, ...getExtraWeeks(activeUserId), activeWeekKey])).sort((a,b)=> toDate(a)-toDate(b));
                    const last = current[current.length-1] || base;
                    const next = nextWeekKey(last);
                    const newExtras = Array.from(new Set([ ...getExtraWeeks(activeUserId), next ])).sort((a,b)=> toDate(a)-toDate(b));
                    setExtraWeeks(activeUserId, newExtras);
                    // Ensure a plan exists so the week shows even if prefs are lost
                    const np = getPlan(activeUserId, next);
                    savePlan(activeUserId, next, np);
                    activeWeekKey = next;
                    render();
                });
                // Fallback delegated handler to be extra-safe across re-renders
                if (!el.dataset.addWeekBound) {
                    el.addEventListener('click', (e)=>{
                        const addBtn = e.target.id === 'btnAddWeek' ? e.target : e.target.closest?.('#btnAddWeek');
                        if (!addBtn) return;
                        const base = mondayISO();
                        const current = Array.from(new Set([base, ...getExtraWeeks(activeUserId), activeWeekKey])).sort((a,b)=> toDate(a)-toDate(b));
                        const last = current[current.length-1] || base;
                        const next = nextWeekKey(last);
                        const newExtras = Array.from(new Set([ ...getExtraWeeks(activeUserId), next ])).sort((a,b)=> toDate(a)-toDate(b));
                        setExtraWeeks(activeUserId, newExtras);
                        const np = getPlan(activeUserId, next);
                        savePlan(activeUserId, next, np);
                        activeWeekKey = next;
                        render();
                    });
                    el.dataset.addWeekBound = '1';
                }
                // Submit for approval in planner
                document.getElementById('hbSubmitPlanner')?.addEventListener('click', ()=>{ const p = getPlan(activeUserId, activeWeekKey); p.status = 'submitted'; p.submittedAt = new Date().toISOString(); savePlan(activeUserId, activeWeekKey, p); this.toast('Đã gửi kế hoạch tuần để duyệt'); render(); });
                // Leader approve modal in planner
                document.getElementById('hbLeaderApprove')?.addEventListener('click', ()=>{
                    const mc = document.getElementById('modalContainer') || document.body;
                    const overlay = document.createElement('div');
                    overlay.style.position='fixed'; overlay.style.inset='0'; overlay.style.background='rgba(15,23,42,0.35)'; overlay.style.zIndex='9999'; overlay.style.display='flex'; overlay.style.alignItems='center'; overlay.style.justifyContent='center';
                    overlay.innerHTML = `
                        <div role="dialog" aria-modal="true" style="background:#fff;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,0.18);padding:16px;max-width:560px;width:92vw;">
                            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
                                <div style="font-weight:700;color:#0f172a;font-size:18px"><i class=\"fas fa-check\"></i> Duyệt tuần</div>
                                <button id="ldrClose" class="btn" aria-label="Đóng" style="background:transparent;border:none;font-size:18px;color:#64748b">×</button>
                            </div>
                            <div style="display:flex;flex-direction:column;gap:8px;">
                                <div class="info-box" style="display:flex;gap:12px;color:#475569;">
                                    <div><strong>Tuần:</strong> ${activeWeekKey}</div>
                                    <div><strong>Cá nhân:</strong> ${escapeHtml(personName)}</div>
                                </div>
                                <label for="ldrComment" style="font-weight:600;color:#0f172a;">Nhận xét của lãnh đạo</label>
                                <textarea id="ldrComment" rows="4" style="width:100%;border:1px solid #e2e8f0;border-radius:10px;padding:10px" placeholder="Nhập ý kiến nhận xét...">${escapeHtml(plan.comment||'')}</textarea>
                            </div>
                            <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;">
                                <button id="ldrReturn" class="btn"><i class="fas fa-rotate-left"></i> Trả lại</button>
                                <button id="ldrApprove" class="btn btn-success"><i class="fas fa-check"></i> Phê duyệt</button>
                            </div>
                        </div>`;
                    mc.appendChild(overlay);
                    const close = ()=> overlay.remove();
                    overlay.querySelector('#ldrClose')?.addEventListener('click', close);
                    overlay.addEventListener('click', (e)=>{ if (e.target===overlay) close(); });
                    overlay.querySelector('#ldrApprove')?.addEventListener('click', ()=>{ const p = getPlan(activeUserId, activeWeekKey); p.status='approved'; p.reviewedAt=new Date().toISOString(); p.reviewer=user?.fullName||user?.username||'Lãnh đạo'; p.comment = overlay.querySelector('#ldrComment')?.value||''; savePlan(activeUserId, activeWeekKey, p); this.toast('Đã phê duyệt tuần', 'success'); close(); render(); });
                    overlay.querySelector('#ldrReturn')?.addEventListener('click', ()=>{ const p = getPlan(activeUserId, activeWeekKey); p.status='returned'; p.reviewedAt=new Date().toISOString(); p.reviewer=user?.fullName||user?.username||'Lãnh đạo'; p.comment = overlay.querySelector('#ldrComment')?.value||''; savePlan(activeUserId, activeWeekKey, p); this.toast('Đã trả lại tuần cần chỉnh sửa'); close(); render(); });
                });
                // Delegate inside grid
                el.querySelectorAll('.day-card').forEach(card => {
                    const day = card.getAttribute('data-day');
                    // Focus input
                    card.querySelector('.focus-input')?.addEventListener('input', (ev)=>{
                        const p = getPlan(activeUserId, activeWeekKey);
                        p.planner.days[day].focus = ev.target.value; savePlan(activeUserId, activeWeekKey, p);
                    });
                    // New task
                    card.querySelector('.new-task')?.addEventListener('keydown', (ev)=>{
                        if (ev.key==='Enter') {
                            ev.preventDefault();
                            const text = ev.target.value.trim(); if (!text) return;
                            const p = getPlan(activeUserId, activeWeekKey);
                            p.planner.days[day].tasks.push({ id: Date.now(), text, done:false });
                            savePlan(activeUserId, activeWeekKey, p);
                            ev.target.value=''; render();
                        }
                    });
                    // Tasks interactions
                    card.querySelectorAll('.task-row').forEach(row => {
                        const idx = Number(row.getAttribute('data-idx'));
                        row.querySelector('input[type="checkbox"]')?.addEventListener('change', (ev)=>{
                            const p = getPlan(activeUserId, activeWeekKey);
                            p.planner.days[day].tasks[idx].done = !!ev.target.checked; savePlan(activeUserId, activeWeekKey, p); render();
                        });
                        row.querySelector('.task-input')?.addEventListener('input', (ev)=>{
                            const p = getPlan(activeUserId, activeWeekKey);
                            p.planner.days[day].tasks[idx].text = ev.target.value; savePlan(activeUserId, activeWeekKey, p);
                        });
                        row.querySelector('[data-del]')?.addEventListener('click', ()=>{
                            const p = getPlan(activeUserId, activeWeekKey);
                            p.planner.days[day].tasks.splice(idx,1); savePlan(activeUserId, activeWeekKey, p); render();
                        });
                    });
                    // Notes
                    card.querySelector('.notes')?.addEventListener('input', (ev)=>{
                        const p = getPlan(activeUserId, activeWeekKey);
                        p.planner.days[day].notes = ev.target.value; savePlan(activeUserId, activeWeekKey, p);
                    });
                });
            }
            // Review tab events
            if (viewMode==='review') {
                const p = getPlan(activeUserId, activeWeekKey);
                const saveAndToast = (msg)=>{ savePlan(activeUserId, activeWeekKey, p); if (msg) this.toast(msg, 'success'); };
                const selfEl = document.getElementById('rvSelf');
                selfEl?.addEventListener('input', (ev)=>{ p.result = p.result || {}; p.result.selfReport = ev.target.value; savePlan(activeUserId, activeWeekKey, p); onTypingBadge('rvSelfBadge'); });
                const leaderEl = document.getElementById('rvLeader');
                leaderEl?.addEventListener('input', (ev)=>{ p.comment = ev.target.value; savePlan(activeUserId, activeWeekKey, p); onTypingBadge('rvLeaderBadge'); });
                document.getElementById('rvApprove')?.addEventListener('click', ()=>{ p.status='approved'; p.reviewedAt=new Date().toISOString(); p.reviewer=user?.fullName||user?.username||'Lãnh đạo'; saveAndToast('Đã phê duyệt tuần'); render(); });
                document.getElementById('rvReturn')?.addEventListener('click', ()=>{ p.status='returned'; p.reviewedAt=new Date().toISOString(); p.reviewer=user?.fullName||user?.username||'Lãnh đạo'; saveAndToast('Đã trả lại tuần cần chỉnh sửa'); render(); });
            }
        };

        render();
    }

    openLegalDocsDialog() {
        // Render inline legal docs view inside content area
        const container = this.getContentContainer();
        if (!container) return;
        // Only mount the React module; header and tabs are handled inside the component
        container.innerHTML = `
            <div id="legal-docs-inline"></div>
        `;
        const mountTarget = document.getElementById('legal-docs-inline');
        try {
            if (window.LegalDocsModule?.renderInto) {
                const res = window.LegalDocsModule.renderInto(mountTarget);
                if (!res) throw new Error('Render trả về null');
            } else {
                throw new Error('LegalDocsModule.renderInto không khả dụng');
            }
        } catch (err) {
            console.error('openLegalDocsDialog error:', err);
            // Fallback to a minimal vanilla view if React is unavailable
            this.renderLegalDocsFallback();
        }
    }

    // =============== Projects (Kanban) Module ===============
    loadProjectsModule() {
        const container = this.getContentContainer();
        if (!container) return;

        // Ensure storage buckets
        const store = window.storageManager || window.storage;
        const state = store?.getData?.('projectsKanban') || {
            columns: [
                { id: 'new', name: 'Mới' },
                { id: 'inprogress', name: 'Đang tiến hành' },
                { id: 'feedback', name: 'Phản hồi' }
            ],
            tasks: [],
            milestones: []
        };

        // Render shell
        container.innerHTML = `
            <div class="module-header">
                <h2><i class="fas fa-diagram-project"></i> Quản lý dự án</h2>
                <div class="module-actions">
                    <div class="search-box" style="max-width:360px;">
                        <input id="kanbanSearch" type="search" placeholder="Tìm công việc..." aria-label="Tìm công việc" />
                        <i class="fas fa-search" aria-hidden="true"></i>
                    </div>
                    <select id="kanbanAssigneeFilter" class="btn" aria-label="Lọc theo người phụ trách" style="margin-left:8px;">
                        <option value="">Tất cả người phụ trách</option>
                    </select>
                    <select id="kanbanPriorityFilter" class="btn" aria-label="Lọc theo mức ưu tiên" style="margin-left:8px;">
                        <option value="">Mọi ưu tiên</option>
                        <option value="high">Cao</option>
                        <option value="medium">Trung bình</option>
                        <option value="low">Thấp</option>
                    </select>
                    <select id="kanbanTagFilter" class="btn" aria-label="Lọc theo nhãn" style="margin-left:8px;">
                        <option value="">Tất cả nhãn</option>
                    </select>
                    <select id="kanbanMilestoneFilter" class="btn" aria-label="Lọc theo mốc" style="margin-left:8px;">
                        <option value="">Tất cả mốc</option>
                    </select>
                    <button id="btnNewTask" class="btn btn-success" style="margin-left:8px;"><i class="fas fa-plus"></i> Tạo công việc</button>
                    <button id="btnSeedKanban" class="btn" style="margin-left:8px;"><i class="fas fa-magic"></i> Dữ liệu mẫu</button>
                    <button id="btnAddMilestone" class="btn" style="margin-left:8px;"><i class="fas fa-flag"></i> Thêm mốc</button>
                </div>
            </div>
            <div id="milestoneBar" style="display:flex;gap:12px;overflow:auto;padding:8px 2px 12px 2px;">
                <!-- Milestone cards injected here -->
            </div>
            <div class="kanban-board" id="kanbanBoard" style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;align-items:start;">
                ${state.columns.map(col => `
                    <div class="kanban-col" data-col="${col.id}" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;min-height:60vh;display:flex;flex-direction:column;">
                        <div class="col-header" style="padding:10px 12px;font-weight:700;color:#0f172a;display:flex;align-items:center;justify-content:space-between;">
                            <span>${col.name}</span>
                            <button class="btn btn-sm" data-add-in="${col.id}"><i class="fas fa-plus"></i></button>
                        </div>
                        <div class="col-body" data-dropzone="${col.id}" style="flex:1;padding:10px;display:flex;flex-direction:column;gap:10px;"></div>
                    </div>
                `).join('')}
            </div>
        `;

        // Populate filters (assignees from staff list)
        const staff = (window.storageManager?.getStaff?.() || []).map(s => s.fullName || s.name).filter(Boolean);
        const assigneeSel = document.getElementById('kanbanAssigneeFilter');
        if (assigneeSel && staff.length) {
            staff.forEach(n => { const opt = document.createElement('option'); opt.value = n; opt.textContent = n; assigneeSel.appendChild(opt); });
        }

        // Helpers for Tags and Checklist
        const getAllTags = () => Array.from(new Set((state.tasks||[]).flatMap(t => (t.tags||[]).map(x => String(x).trim()).filter(Boolean))));
        const getAllMilestones = () => Array.isArray(state.milestones) ? state.milestones : [];
        const updateTagFilterOptions = () => {
            const sel = document.getElementById('kanbanTagFilter');
            if (!sel) return;
            const cur = sel.value;
            const tags = getAllTags();
            sel.innerHTML = '<option value="">Tất cả nhãn</option>' + tags.map(t => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
            // Restore previous selection if still present
            if (cur && tags.includes(cur)) sel.value = cur;
        };
        const updateMilestoneFilterOptions = () => {
            const sel = document.getElementById('kanbanMilestoneFilter');
            if (!sel) return;
            const cur = sel.value;
            const list = getAllMilestones();
            sel.innerHTML = '<option value="">Tất cả mốc</option>' + list.map(m => `<option value="${m.id}">${escapeHtml(m.name)}</option>`).join('');
            if (cur && list.some(m=>m.id===cur)) sel.value = cur;
        };
        const renderMilestoneBar = () => {
            const wrap = document.getElementById('milestoneBar');
            if (!wrap) return;
            const list = getAllMilestones();
            if (!list.length) { wrap.innerHTML = '<div style="color:#94a3b8;">Chưa có mốc. Nhấn "Thêm mốc" để bắt đầu.</div>'; return; }
            const tasksByMs = (msId) => (state.tasks||[]).filter(t => t.milestoneId === msId);
            const doneRatio = (msId) => {
                const ts = tasksByMs(msId);
                if (!ts.length) return 0;
                // Tạm coi "done" nếu checklist 100% hoặc status='feedback'
                const done = ts.filter(t => (Array.isArray(t.checklist) && t.checklist.length && t.checklist.every(i=>i.done)) || t.status==='feedback').length;
                return Math.round(done * 100 / ts.length);
            };
            wrap.innerHTML = list.map(ms => {
                const pct = doneRatio(ms.id);
                const due = ms.dueDate || '';
                const status = (()=>{ if (!due) return ''; const diff = Math.ceil((new Date(due) - new Date())/86400000); return diff<0 ? 'Trễ' : `Còn ${diff} ngày`; })();
                return `<div class="ms-card" data-ms="${ms.id}" style="min-width:220px;background:#ffffff;border:1px solid #e2e8f0;border-radius:10px;padding:10px 12px;box-shadow:0 1px 4px rgba(0,0,0,.04);">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                        <div style="font-weight:700;color:#0f172a;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(ms.name)}</div>
                        <button class="btn btn-sm" data-edit-ms="${ms.id}" title="Sửa mốc"><i class="fas fa-pen"></i></button>
                    </div>
                    <div style="color:#475569;font-size:12px;margin-top:4px;"><i class="fas fa-calendar"></i> ${due || '—'} ${status?`· <span>${status}</span>`:''}</div>
                    <div class="progress" style="height:8px;background:#f1f5f9;border-radius:8px;margin-top:8px;overflow:hidden;"><div style="width:${pct}%;height:100%;background:${pct===100?'#10b981':'#3b82f6'}"></div></div>
                    <div style="color:#475569;font-size:12px;margin-top:6px;">${tasksByMs(ms.id).length} công việc · ${pct}%</div>
                </div>`;
            }).join('');
            // bind edit
            wrap.querySelectorAll('[data-edit-ms]')?.forEach(btn => btn.addEventListener('click', ()=>{
                const id = btn.getAttribute('data-edit-ms');
                const ms = state.milestones.find(x=>x.id===id);
                openMilestoneModal(ms||{});
            }));
        };

        // Render tasks into columns
        const renderTasks = () => {
            const q = document.getElementById('kanbanSearch')?.value.trim().toLowerCase() || '';
            const fAssignee = document.getElementById('kanbanAssigneeFilter')?.value || '';
            const fPriority = document.getElementById('kanbanPriorityFilter')?.value || '';
            const fTag = document.getElementById('kanbanTagFilter')?.value || '';
            const fMs = document.getElementById('kanbanMilestoneFilter')?.value || '';
            const grouped = state.columns.reduce((acc, c) => (acc[c.id] = [], acc), {});
            state.tasks
                .filter(t => (!q || (t.title||'').toLowerCase().includes(q) || (t.description||'').toLowerCase().includes(q)))
                .filter(t => (!fAssignee || t.assignee === fAssignee))
                .filter(t => (!fPriority || t.priority === fPriority))
                .filter(t => (!fTag || (t.tags||[]).includes(fTag)))
                .filter(t => (!fMs || t.milestoneId === fMs))
                .forEach(t => { grouped[t.status || 'new'].push(t); });
            // clear
            document.querySelectorAll('.col-body').forEach(el => el.innerHTML = '');
            // draw
            Object.entries(grouped).forEach(([col, list]) => {
                const zone = document.querySelector(`.col-body[data-dropzone="${col}"]`);
                if (!zone) return;
                if (!list.length) {
                    zone.innerHTML = '<div style="color:#94a3b8;text-align:center;padding:12px;">Chưa có công việc</div>';
                    return;
                }
                list.forEach(task => zone.appendChild(renderCard(task)));
            });
            updateTagFilterOptions();
            updateMilestoneFilterOptions();
            renderMilestoneBar();
        };

        const saveState = () => store?.setData?.('projectsKanban', state);

        const renderCard = (task) => {
            const el = document.createElement('div');
            el.className = 'kanban-card';
            el.draggable = true;
            el.dataset.id = task.id;
            el.style.cssText = 'background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:10px;box-shadow:0 2px 6px rgba(15,23,42,.04);cursor:grab;';
            const clPct = checklistProgress(task.checklist);
            el.innerHTML = `
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <div style="font-weight:700;color:#0f172a;">${escapeHtml(task.title)}</div>
                    <div style="display:flex;gap:6px;">
                        <span class="chip" style="background:${priorityBg(task.priority)};color:${priorityColor(task.priority)};padding:2px 8px;border-radius:999px;font-size:12px;">${priorityLabel(task.priority)}</span>
                        <button class="btn btn-sm" data-edit="${task.id}" title="Chỉnh sửa"><i class="fas fa-pen"></i></button>
                    </div>
                </div>
                <div style="color:#334155;margin-top:6px;font-size:13px;white-space:pre-wrap;word-break:break-word;">${escapeHtml(task.description||'')}</div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;color:#475569;font-size:12px;">
                    <span><i class="fas fa-user"></i> ${escapeHtml(task.assignee||'Chưa phân công')}</span>
                    <span><i class="fas fa-calendar"></i> ${task.dueDate || ''}</span>
                </div>
                ${clPct===null?'' : `<div class="progress" style="height:6px;background:#f1f5f9;border-radius:8px;margin-top:8px;overflow:hidden;"><div style="width:${clPct}%;height:100%;background:${clPct===100?'#10b981':'#3b82f6'}"></div></div>`}
                ${(task.tags&&task.tags.length)?`<div class="tags" style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;">${task.tags.map(t=>`<span class=\"chip\" style=\"background:#eef2ff;color:#3730a3;border-radius:999px;padding:2px 8px;font-size:11px;\">${escapeHtml(t)}</span>`).join('')}</div>`:''}
                `;
            // drag events
            el.addEventListener('dragstart', (e) => { e.dataTransfer.setData('text/plain', task.id); el.style.opacity = '0.6'; });
            el.addEventListener('dragend', () => { el.style.opacity = '1'; });
            // edit
            el.querySelector('[data-edit]')?.addEventListener('click', () => openTaskModal(task));
            return el;
        };

        const escapeHtml = (s) => String(s||'').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c]));
        const priorityLabel = (p) => ({ high:'Cao', medium:'Trung bình', low:'Thấp' }[p] || '—');
        const priorityBg = (p) => ({ high:'#fee2e2', medium:'#fef3c7', low:'#e0f2fe' }[p] || '#e5e7eb');
        const priorityColor = (p) => ({ high:'#b91c1c', medium:'#92400e', low:'#075985' }[p] || '#374151');
        const checklistProgress = (cl) => {
            if (!Array.isArray(cl) || !cl.length) return null;
            const d = cl.filter(i => i && i.done).length;
            return Math.round((d * 100) / cl.length);
        };

        // Drop zones
        document.querySelectorAll('[data-dropzone]').forEach(zone => {
            zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.style.background = '#eef2ff'; });
            zone.addEventListener('dragleave', () => { zone.style.background = ''; });
            zone.addEventListener('drop', (e) => {
                e.preventDefault(); zone.style.background = '';
                const id = e.dataTransfer.getData('text/plain');
                const t = state.tasks.find(x => x.id === id);
                if (!t) return;
                const col = zone.getAttribute('data-dropzone');
                t.status = col; saveState(); renderTasks();
            });
        });

        // Add task buttons per-column
        document.querySelectorAll('[data-add-in]').forEach(btn => btn.addEventListener('click', () => openTaskModal({ status: btn.getAttribute('data-add-in') })));
        document.getElementById('btnNewTask')?.addEventListener('click', () => openTaskModal({ status: 'new' }));
        document.getElementById('kanbanSearch')?.addEventListener('input', renderTasks);
    document.getElementById('kanbanAssigneeFilter')?.addEventListener('change', renderTasks);
    document.getElementById('kanbanPriorityFilter')?.addEventListener('change', renderTasks);
    document.getElementById('kanbanTagFilter')?.addEventListener('change', renderTasks);
    document.getElementById('kanbanMilestoneFilter')?.addEventListener('change', renderTasks);
        document.getElementById('btnAddMilestone')?.addEventListener('click', ()=> openMilestoneModal());

        // Seed sample data for quick feature testing
        document.getElementById('btnSeedKanban')?.addEventListener('click', () => {
            if (!confirm('Tạo dữ liệu mẫu? Nội dung hiện tại của bảng sẽ bị thay thế.')) return;
            const names = staff.length ? staff : ['Nguyễn An', 'Trần Bình', 'Lê Chi'];
            const today = new Date();
            const addDays = (n) => {
                const d = new Date(today);
                d.setDate(d.getDate() + n);
                return d.toISOString().slice(0,10);
            };
            const msA = { id:'ms_'+Date.now().toString(36), name:'Mốc 1: Khởi động', dueDate:addDays(6), description:'Hoàn tất giai đoạn khởi động' };
            const msB = { id:'ms_'+(Date.now()+1).toString(36), name:'Mốc 2: Thiết kế', dueDate:addDays(12), description:'Hoàn tất thiết kế' };
            state.milestones = [msA, msB];
            const samples = [
                { title: 'Thu thập yêu cầu', description: 'Phỏng vấn các bên liên quan và lập tài liệu yêu cầu.', assignee: names[0], priority: 'high', dueDate: addDays(2), status: 'new', tags:['Phân tích','Khởi động'], checklist:[{id:'c1',text:'Lên lịch họp',done:true},{id:'c2',text:'Lập danh sách stakeholder',done:false}] },
                { title: 'Thiết kế giao diện', description: 'Tạo wireframe cho dashboard và kanban.', assignee: names[1], priority: 'medium', dueDate: addDays(5), status: 'inprogress', tags:['UI','Prototype'], checklist:[{id:'c3',text:'Sketch layout',done:true},{id:'c4',text:'Xác định palette',done:false}], milestoneId: msB.id },
                { title: 'Tối ưu hiệu năng', description: 'Kiểm tra và tối ưu vòng đời render.', assignee: names[2] || names[0], priority: 'low', dueDate: addDays(9), status: 'feedback', tags:['Performance'], checklist:[{id:'c5',text:'Đo FPS',done:false}] },
                { title: 'Viết tài liệu hướng dẫn', description: 'README ngắn cho người dùng nội bộ.', assignee: names[0], priority: 'medium', dueDate: addDays(7), status: 'new', tags:['Docs'], checklist:[{id:'c6',text:'Mục lục',done:true},{id:'c7',text:'Ảnh minh họa',done:false}], milestoneId: msA.id },
                { title: 'Kiểm thử kéo-thả', description: 'Đảm bảo kéo thả giữa các cột hoạt động ổn định.', assignee: names[1], priority: 'high', dueDate: addDays(3), status: 'inprogress', tags:['QA','DnD'], checklist:[{id:'c8',text:'Case chuyển cột',done:false}] }
            ];
            state.tasks = samples.map((t, i) => ({ id: 'seed_' + (Date.now()+i), ...t }));
            saveState();
            updateTagFilterOptions();
            updateMilestoneFilterOptions();
            renderMilestoneBar();
            renderTasks();
        });

        // Modal for create/edit
        const openTaskModal = (task = {}) => {
            const id = task.id || ('task_' + Date.now().toString(36));
            // Backdrop wrapper ensures centering by flexbox (already styled in main.css)
            const modal = document.createElement('div');
            modal.className = 'modal show kanban-task-modal';
            modal.id = 'kanbanTaskModal';
            modal.setAttribute('role','dialog');
            modal.setAttribute('aria-modal','true');
            modal.innerHTML = `
                <div class="modal-content large" style="margin:auto;top:auto;left:auto;transform:none;" onclick="event.stopPropagation()">
                    <div class="modal-header">
                        <h3>${task.id ? 'Chỉnh sửa' : 'Tạo'} công việc</h3>
                        <button class="modal-close" aria-label="Đóng">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form id="kanbanTaskForm" autocomplete="off">
                            <div class="form-row">
                                <div class="form-group"><label>Tiêu đề *</label><input type="text" name="title" required value="${escapeHtml(task.title||'')}"></div>
                                <div class="form-group"><label>Người phụ trách</label><input type="text" name="assignee" list="kanbanAssignees" value="${escapeHtml(task.assignee||'')}"></div>
                            </div>
                            <datalist id="kanbanAssignees">${staff.map(n=>`<option value="${escapeHtml(n)}"></option>`).join('')}</datalist>
                             <div class="form-row">
                                <div class="form-group"><label>Ưu tiên</label>
                                    <select name="priority">
                                        <option value="low" ${task.priority==='low'?'selected':''}>Thấp</option>
                                        <option value="medium" ${task.priority==='medium'?'selected':''}>Trung bình</option>
                                        <option value="high" ${task.priority==='high'?'selected':''}>Cao</option>
                                    </select>
                                </div>
                                <div class="form-group"><label>Hạn</label><input type="date" name="dueDate" value="${task.dueDate||''}"></div>
                            </div>
                             <div class="form-row">
                                 <div class="form-group" style="min-width:220px;">
                                     <label>Mốc</label>
                                     <select name="milestoneId" id="taskMilestoneSelect"></select>
                                 </div>
                             </div>
                            <div class="form-group"><label>Nhãn (phân tách bằng dấu phẩy)</label><input type="text" name="tags" placeholder="VD: UI, Tài liệu" value="${escapeHtml((task.tags||[]).join(', '))}"></div>
                            <div class="form-group"><label>Mô tả</label><textarea name="description" rows="4">${escapeHtml(task.description||'')}</textarea></div>
                            <div class="form-group">
                                <label>Checklist</label>
                                <div id="clList" style="display:flex;flex-direction:column;gap:8px;max-height:240px;overflow:auto;border:1px dashed #e2e8f0;border-radius:8px;padding:8px;background:#f8fafc"></div>
                                <div style="display:flex;gap:8px;margin-top:8px;">
                                    <input id="clNewText" type="text" placeholder="Thêm mục công việc..." style="flex:1;">
                                    <button type="button" id="clAdd" class="btn">Thêm</button>
                                </div>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        ${task.id ? '<button class="btn btn-danger" id="btnDeleteTask">Xóa</button>' : ''}
                        <button class="btn btn-secondary" id="btnCancelTask">Hủy</button>
                        <button class="btn btn-primary" id="btnSaveTask">Lưu</button>
                    </div>
                </div>`;
            const close = () => { modal.remove(); document.body.classList.remove('modal-open'); };
            modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
            modal.querySelector('.modal-close').addEventListener('click', close);
            document.body.appendChild(modal); document.body.classList.add('modal-open');
            // Populate milestone select
            const msSel = modal.querySelector('#taskMilestoneSelect');
            const msList = getAllMilestones();
            if (msSel) {
                msSel.innerHTML = '<option value="">— Không gán —</option>' + msList.map(m=>`<option value="${m.id}" ${task.milestoneId===m.id?'selected':''}>${escapeHtml(m.name)}</option>`).join('');
            }
            // Checklist state
            let cl = Array.isArray(task.checklist) ? task.checklist.map(it=>({id:it.id||('cl_'+Math.random().toString(36).slice(2)), text:String(it.text||''), done:!!it.done})) : [];
            const clList = modal.querySelector('#clList');
            const renderCL = () => {
                clList.innerHTML = cl.length ? cl.map(item => `
                    <div data-id="${item.id}" style="display:flex;align-items:center;gap:8px;background:#fff;border:1px solid #e2e8f0;padding:6px 8px;border-radius:8px;">
                        <input type="checkbox" ${item.done?'checked':''} aria-label="Hoàn thành">
                        <input type="text" value="${escapeHtml(item.text)}" style="flex:1;border:none;outline:none;background:transparent;">
                        <button type="button" class="btn btn-sm" data-del>×</button>
                    </div>
                `).join('') : '<div style="color:#94a3b8;text-align:center;">Chưa có mục nào</div>';
                // bind events
                clList.querySelectorAll('[data-id]')?.forEach(row => {
                    const rid = row.getAttribute('data-id');
                    row.querySelector('input[type="checkbox"]').addEventListener('change', (e)=>{
                        const it = cl.find(x=>x.id===rid); if (it) it.done = e.target.checked; });
                    row.querySelector('input[type="text"]').addEventListener('input', (e)=>{
                        const it = cl.find(x=>x.id===rid); if (it) it.text = e.target.value; });
                    row.querySelector('[data-del]').addEventListener('click', ()=>{ cl = cl.filter(x=>x.id!==rid); renderCL(); });
                });
            };
            renderCL();
            modal.querySelector('#clAdd').addEventListener('click', ()=>{
                const inp = modal.querySelector('#clNewText');
                const val = (inp.value||'').trim(); if (!val) return;
                cl.push({ id:'cl_'+Date.now().toString(36)+Math.random().toString(36).slice(2,5), text: val, done:false });
                inp.value=''; renderCL();
            });
            // actions
            modal.querySelector('#btnCancelTask').addEventListener('click', close);
            modal.querySelector('#btnSaveTask').addEventListener('click', () => {
                const fd = new FormData(modal.querySelector('#kanbanTaskForm'));
                const payload = Object.fromEntries(fd.entries());
                payload.id = id;
                payload.status = task.status || 'new';
                payload.tags = String(payload.tags||'').split(',').map(s=>s.trim()).filter(Boolean);
                payload.checklist = cl;
                state.tasks = state.tasks.filter(t => t.id !== id).concat(payload);
                saveState(); updateTagFilterOptions(); updateMilestoneFilterOptions(); renderMilestoneBar(); renderTasks(); close();
            });
            modal.querySelector('#btnDeleteTask')?.addEventListener('click', () => {
                if (confirm('Xóa công việc này?')) {
                    state.tasks = state.tasks.filter(t => t.id !== id);
                    saveState(); updateTagFilterOptions(); updateMilestoneFilterOptions(); renderMilestoneBar(); renderTasks(); close();
                }
            });
        };

        // Milestone modal
        const openMilestoneModal = (ms = {}) => {
            const id = ms.id || ('ms_' + Date.now().toString(36));
            const modal = document.createElement('div');
            modal.className = 'modal show';
            modal.innerHTML = `
                <div class="modal-content" onclick="event.stopPropagation()">
                    <div class="modal-header">
                        <h3>${ms.id ? 'Chỉnh sửa' : 'Thêm'} mốc</h3>
                        <button class="modal-close" aria-label="Đóng">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form id="msForm">
                            <div class="form-row">
                                <div class="form-group"><label>Tên mốc *</label><input name="name" value="${escapeHtml(ms.name||'')}" required/></div>
                                <div class="form-group"><label>Hạn</label><input type="date" name="dueDate" value="${ms.dueDate||''}"/></div>
                            </div>
                            <div class="form-group"><label>Mô tả</label><textarea name="description" rows="3">${escapeHtml(ms.description||'')}</textarea></div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        ${ms.id?'<button class="btn btn-danger" id="delMs">Xóa</button>':''}
                        <button class="btn btn-secondary" id="cancelMs">Hủy</button>
                        <button class="btn btn-primary" id="saveMs">Lưu</button>
                    </div>
                </div>`;
            const close = () => { modal.remove(); document.body.classList.remove('modal-open'); };
            modal.addEventListener('click', (e)=>{ if (e.target===modal) close(); });
            modal.querySelector('.modal-close').addEventListener('click', close);
            document.body.appendChild(modal); document.body.classList.add('modal-open');
            modal.querySelector('#cancelMs').addEventListener('click', close);
            modal.querySelector('#saveMs').addEventListener('click', ()=>{
                const fd = new FormData(modal.querySelector('#msForm'));
                const payload = Object.fromEntries(fd.entries());
                payload.id = id;
                state.milestones = state.milestones.filter(x=>x.id!==id).concat(payload);
                saveState(); updateMilestoneFilterOptions(); renderMilestoneBar(); renderTasks(); close();
            });
            modal.querySelector('#delMs')?.addEventListener('click', ()=>{
                if (!confirm('Xóa mốc và bỏ liên kết công việc?')) return;
                state.milestones = state.milestones.filter(x=>x.id!==id);
                // Unlink tasks
                state.tasks.forEach(t => { if (t.milestoneId===id) delete t.milestoneId; });
                saveState(); updateMilestoneFilterOptions(); renderMilestoneBar(); renderTasks(); close();
            });
        };

    // Initial render
    updateTagFilterOptions();
    updateMilestoneFilterOptions();
    renderMilestoneBar();
    renderTasks();
    }

    openExamsModule() {
        // Guard: only allow if user explicitly clicked after page load
        if (!this._allowExams) {
            console.warn('[Dashboard] Exams module blocked (no explicit user action). Staying on dashboard.');
            // Ensure dashboard content rendered
            if (this.currentModule !== 'dashboard') {
                this.forceLoadDashboard?.();
            }
            return;
        }
        // Render inline exams view inside content area
        const container = this.getContentContainer();
        if (!container) return;
        // Prevent rapid duplicate openings while a mount attempt is in-flight
        if (this._examsMounting) {
            console.warn('[Dashboard] Exams module opening already in progress - skipping duplicate call');
            return;
        }
        this._examsMounting = true;
    // Each fresh attempt should allow fallback again if needed
    this._examsFallbackRenderedOnce = false;
        container.innerHTML = `<div id="exams-inline"></div>`;
        const mountTarget = document.getElementById('exams-inline');
        // Provide immediate visual feedback while loading module
        const loading = document.createElement('div');
        loading.style.cssText='font-size:13px;color:#475569;padding:8px 4px;font-style:italic;';
        loading.textContent='Đang nạp mô-đun Khảo thí...';
        mountTarget.appendChild(loading);
        try{
            console.log('[Dashboard] Opening Exams module. Detected version:', window.ExamsModuleVersion, 'Dashboard core build', (window.__DASHBOARD_BUILD||'unknown'));
            // Show a small version banner for verification while debugging cache issues
            const banner = document.createElement('div');
            banner.style.cssText='font-size:11px;color:#475569;margin:4px 0 8px;';
            banner.textContent = 'ExamsModule version: '+ (window.ExamsModuleVersion||'unknown (old cache?)');
            mountTarget.appendChild(banner);
            let mounted = false;
            // Prefer new vanilla module; if not yet loaded, inject it; fallback to old React-based logic only if explicitly needed
            const tryVanilla = ()=>{
                if(window.ExamsModule && window.ExamsModule.__VANILLA__){
                    try { if(window.ExamsModule.renderInto(mountTarget)){ mounted=true; loading.remove(); return true; } }catch(e){ console.error('[Dashboard] Vanilla exams render error', e); }
                }
                return false;
            };
            if(tryVanilla()){
                console.log('[Dashboard] Vanilla Exams module mounted');
            } else {
                // Dynamic load vanilla script if not present
                if(!window.__EXAMS_VANILLA_LOADING){
                    window.__EXAMS_VANILLA_LOADING = true;
                    const s=document.createElement('script');
                    s.src='../assets/js/exams-basic-module.js?v=20250823-vanilla-'+Date.now();
                    s.onload=()=>{ setTimeout(()=>{ if(tryVanilla()){ console.log('[Dashboard] Vanilla Exams module mounted after dynamic load'); } else { console.warn('[Dashboard] Vanilla module load failed, using basic inline renderer'); this.renderExamsBasic(); } }, 20); };
                    s.onerror=()=>{ console.warn('[Dashboard] Failed loading exams-basic-module.js -> using basic inline renderer'); this.renderExamsBasic(); };
                    document.head.appendChild(s);
                } else {
                    setTimeout(()=>{ if(tryVanilla()){ console.log('[Dashboard] Vanilla Exams module mounted after wait'); } else { console.warn('[Dashboard] Vanilla module still missing -> basic inline renderer'); this.renderExamsBasic(); } }, 200);
                }
            }
            // Safety net: if after 1s still only banner, show fallback
            setTimeout(()=>{
                try {
                    if(!mounted || mountTarget.innerHTML.trim().length<50){ // ensure something visible
                        console.warn('[Dashboard] Exams module empty -> forcing basic inline renderer');
                        this.renderExamsBasic(); mounted=true;
                    }
                    else { console.log('[Dashboard] Exams mount final check: length', mountTarget.innerHTML.length); }
                } catch(e) { console.error('[Dashboard] Timeout fallback error', e); }
                finally { this._examsMounting = false; }
            }, 1000);
        }catch(err){
            console.error('openExamsModule error:', err);
            this.renderExamsFallback();
            this._examsMounting = false;
        }
    }

    renderExamsBasic(){
        const container = this.getContentContainer(); if(!container) return;
        const sample = [
            { id:1, exam:'Thi cuối kỳ HK1 2025-2026', courseCode:'LAW101', courseName:'Pháp luật đại cương', group:'01', students:120, method:'Trắc nghiệm', status:'Chuẩn bị', date:'2025-12-20' },
            { id:2, exam:'Thi giữa kỳ HK1 2025-2026', courseCode:'CRIM201', courseName:'Tội phạm học', group:'02', students:75, method:'Tự luận', status:'Đã xếp phòng', date:'2025-11-15' }
        ];
        container.innerHTML = `
            <div class="module-header"><h2><i class="fas fa-clipboard-check"></i> Công tác khảo thí (Basic)</h2></div>
            <div class="exams-basic-root" style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:12px;">
                <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
                    <input id="exBasicSearch" type="text" placeholder="Tìm kế hoạch..." class="input" style="min-width:240px"/>
                    <button id="exBasicAdd" class="btn btn-primary"><i class="fas fa-plus"></i> Thêm</button>
                </div>
                <div class="table-responsive" style="overflow:auto;max-height:60vh;">
                    <table style="width:100%;border-collapse:collapse;font-size:14px;">
                        <thead><tr style="background:#f1f5f9;text-align:left;">
                            <th style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">Kỳ thi</th>
                            <th style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">Học phần</th>
                            <th style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">Nhóm</th>
                            <th style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">SV</th>
                            <th style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">Hình thức</th>
                            <th style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">Ngày</th>
                            <th style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">Trạng thái</th>
                        </tr></thead>
                        <tbody id="exBasicBody"></tbody>
                    </table>
                </div>
            </div>`;
        const store = window.storageManager;
        const key='examsPlansFallback.v1';
        const getRows=()=> (store?.getData?.(key) || sample);
        const setRows=(rows)=> store?.setData?.(key, rows);
        const bodyEl = container.querySelector('#exBasicBody');
        const searchEl = container.querySelector('#exBasicSearch');
        function render(){
            const term = (searchEl.value||'').trim().toLowerCase();
            const rows = getRows().filter(r=> !term || r.exam.toLowerCase().includes(term) || r.courseCode.toLowerCase().includes(term));
            bodyEl.innerHTML = rows.map(r=>`<tr>
                <td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;">${r.exam}</td>
                <td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;">${r.courseCode} - ${r.courseName||''}</td>
                <td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;">${r.group||''}</td>
                <td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;text-align:right;">${r.students||0}</td>
                <td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;">${r.method||''}</td>
                <td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;">${r.date||''}</td>
                <td style="padding:6px 10px;border-bottom:1px solid #f1f5f9;">${r.status||''}</td>
            </tr>`).join('');
        }
        searchEl.addEventListener('input', render);
        container.querySelector('#exBasicAdd').addEventListener('click',()=>{
            const exam = prompt('Kỳ thi?'); if(!exam) return;
            const courseCode = prompt('Mã học phần?')||'';
            const courseName = prompt('Tên học phần?')||'';
            const group = prompt('Nhóm?')||'';
            const students = parseInt(prompt('Số SV?')||'0',10)||0;
            const method = prompt('Hình thức?')||'';
            const date = prompt('Ngày (YYYY-MM-DD)?')||'';
            const status = prompt('Trạng thái? (prepare/roomed/assigned/tested/graded)','prepare')||'prepare';
            const next=[{id:Date.now(), exam, courseCode, courseName, group, students, method, date, status}, ...getRows()];
            setRows(next); render();
        });
        render();
    }

    // Note: 'Hồ sơ bài' module has been deprecated and removed.

    // Module loaders
    loadDocumentsModule() {
        const container = this.getContentContainer();
        container.innerHTML = `
            <div class="module-header">
                <h2><i class="fas fa-file-text"></i> Quản lý Văn bản</h2>
            </div>
            <div id="documents">
                <div class="documents-dashboard">
                    <!-- Stats Cards -->
                    <div class="stats-grid">
                        <div class="stat-card">
                            <div class="stat-icon">
                                <i class="fas fa-inbox"></i>
                            </div>
                            <div class="stat-content">
                                <h3 id="incoming-count">0</h3>
                                <p>Văn bản đến</p>
                            </div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-icon">
                                <i class="fas fa-paper-plane"></i>
                            </div>
                            <div class="stat-content">
                                <h3 id="outgoing-count">0</h3>
                                <p>Văn bản đi</p>
                            </div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-icon">
                                <i class="fas fa-clock"></i>
                            </div>
                            <div class="stat-content">
                                <h3 id="pending-count">0</h3>
                                <p>Chờ xử lý</p>
                            </div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-icon">
                                <i class="fas fa-check-circle"></i>
                            </div>
                            <div class="stat-content">
                                <h3 id="completed-count">0</h3>
                                <p>Đã hoàn thành</p>
                            </div>
                        </div>
                    </div>

                    <!-- Tab Navigation -->
                    <div class="documents-tabs">
                        <button class="tab-btn active" data-tab="incoming">
                            <i class="fas fa-inbox"></i> Văn bản đến
                        </button>
                        <button class="tab-btn" data-tab="outgoing">
                            <i class="fas fa-paper-plane"></i> Văn bản đi
                        </button>
                    </div>

                    <!-- Controls -->
                    <div class="documents-controls">
                        <div class="search-section">
                            <input type="text" id="documentSearch" placeholder="Tìm kiếm văn bản..." autocomplete="off" aria-label="Tìm kiếm văn bản">
                            <div id="searchSuggestions" class="suggestions"></div>
                            <div id="quickFilterChips" class="quick-filter-chips" aria-label="Bộ lọc nhanh" style="margin-top:8px;display:flex;flex-wrap:wrap;gap:8px"></div>
                        </div>
                        <div class="filter-section" role="group" aria-label="Bộ lọc văn bản">
                            <select id="statusFilter" aria-label="Lọc theo trạng thái">
                                <option value="">Tất cả trạng thái</option>
                                <option value="pending">Chờ xử lý</option>
                                <option value="processing">Đang xử lý</option>
                                <option value="completed">Hoàn thành</option>
                            </select>
                            <select id="organizationFilter" aria-label="Lọc theo cơ quan ban hành">
                                <option value="">Tất cả cơ quan</option>
                            </select>
                            <input type="date" id="fromDateFilter" aria-label="Từ ngày" />
                            <input type="date" id="toDateFilter" aria-label="Đến ngày" />
                            <div class="export-section">
                                <button type="button" class="btn dropdown-toggle" aria-haspopup="true" aria-expanded="false">Xuất</button>
                                <div id="exportDropdown" class="dropdown-menu"></div>
                            </div>
                            <button class="btn btn-success" id="addDocumentBtn" aria-label="Thêm văn bản">
                                <i class="fas fa-plus" aria-hidden="true"></i> Thêm văn bản
                            </button>
                        </div>
                    </div>

                    <!-- Content -->
                    <div class="documents-content">
                        <div id="documents-incoming" class="tab-content active">
                            <div class="documents-table-container">
                                <table class="documents-table modern-table" aria-label="Danh sách văn bản đến">
                                    <thead>
                                        <tr>
                                            <th title="Số đến">Số đến</th>
                                            <th title="Ngày đến">Ngày đến</th>
                                            <th title="Trích yếu nội dung">Trích yếu nội dung</th>
                                            <th title="Cơ quan ban hành">Cơ quan ban hành</th>
                                            <th title="Ý kiến chỉ đạo">Ý kiến chỉ đạo</th>
                                            <th title="Người thực hiện">Người thực hiện</th>
                                            <th title="Hạn xử lý">Hạn xử lý</th>
                                            <th title="Thao tác">Thao tác</th>
                                        </tr>
                                    </thead>
                                    <tbody id="incoming-table-body">
                                        <!-- Dynamic content -->
                                    </tbody>
                                </table>
                            </div>
                            <div id="incoming-mobile-cards" class="mobile-cards">
                                <!-- Mobile responsive cards -->
                            </div>
                        </div>

                        <div id="documents-outgoing" class="tab-content">
                            <div class="documents-table-container">
                                <table class="documents-table modern-table" aria-label="Danh sách văn bản đi">
                                    <thead>
                                        <tr>
                                            <th>Số hiệu</th>
                                            <th title="Tiêu đề">Tiêu đề</th>
                                            <th title="Cơ quan nhận">Cơ quan nhận</th>
                                            <th title="Người ký">Người ký</th>
                                            <th title="Người thực hiện">Người thực hiện</th>
                                            <th>Ngày gửi</th>
                                            <th>Trạng thái</th>
                                            <th>Thao tác</th>
                                        </tr>
                                    </thead>
                                    <tbody id="outgoing-table-body">
                                        <!-- Dynamic content -->
                                    </tbody>
                                </table>
                            </div>
                            <div id="outgoing-mobile-cards" class="mobile-cards">
                                <!-- Mobile responsive cards -->
                            </div>
                        </div>
                    </div>

                    <!-- Pagination -->
                    <div class="pagination-container">
                        <div id="incoming-pagination" class="pagination"></div>
                        <div id="outgoing-pagination" class="pagination" style="display: none;"></div>
                    </div>
                </div>
            </div>
        `;
        
        setTimeout(() => {
            try {
                // Wait for DocumentsManager to be available
                let attempts = 0;
                const tryInit = () => {
                    attempts++;
                    if (typeof DocumentsManager !== 'undefined') {
                        if (window.documentsManager) {
                            window.documentsManager.destroy?.();
                        }
                        window.documentsManager = new DocumentsManager();
                        console.log('DocumentsManager created and initializing...');
                        window.documentsManager.initialize();
                    } else if (attempts < 10) {
                        console.log(`DocumentsManager not ready, retrying... (${attempts}/10)`);
                        setTimeout(tryInit, 200);
                    } else {
                        console.error('DocumentsManager class not found after 10 attempts');
                        // Fallback: try to load documents.js again
                        const script = document.createElement('script');
                        script.src = '../assets/js/documents.js?v=' + Date.now();
                        script.onload = () => {
                            console.log('Documents.js reloaded, trying again...');
                            setTimeout(() => {
                                if (typeof DocumentsManager !== 'undefined') {
                                    window.documentsManager = new DocumentsManager();
                                    window.documentsManager.initialize();
                                }
                            }, 100);
                        };
                        document.head.appendChild(script);
                    }
                };
                tryInit();
            } catch (error) {
                console.error('Error initializing DocumentsManager:', error);
            }
        }, 100);
    }

    loadSchedulesModule() {
        const container = this.getContentContainer();
        container.innerHTML = `
            <div class="module-header">
                <h2><i class="fas fa-calendar"></i> Lịch Công tác khác</h2>
            </div>
            <div id="schedules">Đang tải module lịch công tác...</div>
        `;
        
        setTimeout(() => {
            try {
                if (typeof ScheduleManager !== 'undefined') {
                    if (window.scheduleManager) {
                        window.scheduleManager.destroy?.();
                    }
                    window.scheduleManager = new ScheduleManager();
                    console.log('ScheduleManager created successfully');
                } else {
                    console.warn('ScheduleManager class not found, displaying placeholder');
                }
            } catch (error) {
                console.error('Error initializing ScheduleManager:', error);
            }
        }, 100);
    }

    loadResearchModule() {
        const container = this.getContentContainer();
        container.innerHTML = `
            <div class="module-header">
                <h2><i class="fas fa-microscope"></i> Nghiên cứu Khoa học</h2>
            </div>
            <div id="research">
                <div class="research-dashboard">
                    <!-- Stats Overview -->
                    <div class="stats-grid">
                        <div class="stat-card">
                            <div class="stat-icon">
                                <i class="fas fa-book"></i>
                            </div>
                            <div class="stat-content">
                                <h3 id="documents-count">0</h3>
                                <p>Tài liệu giảng dạy</p>
                            </div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-icon">
                                <i class="fas fa-user-graduate"></i>
                            </div>
                            <div class="stat-content">
                                <h3 id="profiles-count">0</h3>
                                <p>Hồ sơ khoa học</p>
                            </div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-icon">
                                <i class="fas fa-project-diagram"></i>
                            </div>
                            <div class="stat-content">
                                <h3 id="projects-count">0</h3>
                                <p>Đề tài nghiên cứu</p>
                            </div>
                        </div>
                        <div class="stat-card">
                            <div class="stat-icon">
                                <i class="fas fa-newspaper"></i>
                            </div>
                            <div class="stat-content">
                                <h3 id="publications-count">0</h3>
                                <p>Bài báo đăng</p>
                            </div>
                        </div>
                    </div>

                    <!-- Tab Navigation -->
                    <div class="research-tabs">
                        <button class="tab-btn active" data-tab="documents">
                            <i class="fas fa-book"></i> Tài liệu giảng dạy
                        </button>
                        <button class="tab-btn" data-tab="profiles">
                            <i class="fas fa-user-graduate"></i> Hồ sơ khoa học
                        </button>
                        <button class="tab-btn" data-tab="projects">
                            <i class="fas fa-project-diagram"></i> Đề tài nghiên cứu
                        </button>
                        <button class="tab-btn" data-tab="publications">
                            <i class="fas fa-newspaper"></i> Bài báo khoa học
                        </button>
                    </div>

                    <!-- Controls -->
                    <div class="research-controls">
                        <div class="search-section">
                            <input type="text" id="researchSearch" placeholder="Tìm kiếm..." autocomplete="off">
                        </div>
                        <div class="filter-section">
                            <select id="categoryFilter">
                                <option value="">Tất cả danh mục</option>
                            </select>
                            <select id="statusFilter">
                                <option value="">Tất cả trạng thái</option>
                            </select>
                            <button class="btn btn-primary" id="addResearchBtn">
                                <i class="fas fa-plus"></i> Thêm mới
                            </button>
                        </div>
                    </div>

                    <!-- Content -->
                    <div class="research-content">
                        <div id="research-documents" class="tab-content active">
                            <div class="documents-grid">
                                <!-- Teaching documents content -->
                            </div>
                        </div>

                        <div id="research-profiles" class="tab-content">
                            <div class="profiles-grid">
                                <!-- Scientific profiles content -->
                            </div>
                        </div>

                        <div id="research-projects" class="tab-content">
                            <div class="projects-grid">
                                <!-- Research projects content -->
                            </div>
                        </div>

                        <div id="research-publications" class="tab-content">
                            <div class="publications-grid">
                                <!-- Scientific publications content -->
                            </div>
                        </div>
                    </div>

                    <!-- Pagination -->
                    <div class="pagination-container">
                        <div class="pagination">
                            <!-- Dynamic pagination -->
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        setTimeout(() => {
            try {
                if (typeof ResearchManager !== 'undefined') {
                    if (window.researchManager) {
                        window.researchManager.destroy?.();
                    }
                    window.researchManager = new ResearchManager();
                    console.log('ResearchManager created and initializing...');
                    window.researchManager.initialize();
                } else {
                    console.error('ResearchManager class not found');
                }
            } catch (error) {
                console.error('Error initializing ResearchManager:', error);
            }
        }, 100);
    }

    loadAssetsModule() {
        const container = this.getContentContainer();
        container.innerHTML = `
            <div class="module-header">
                <h2><i class="fas fa-laptop"></i> Quản lý Tài sản</h2>
            </div>
            <div id="assets">Đang tải module quản lý tài sản...</div>
        `;
        
        setTimeout(() => {
            try {
                if (typeof AssetManager !== 'undefined') {
                    if (window.assetManager) {
                        window.assetManager.destroy?.();
                    }
                    window.assetManager = new AssetManager();
                    console.log('AssetManager created successfully');
                } else {
                    console.warn('AssetManager class not found, displaying placeholder');
                }
            } catch (error) {
                console.error('Error initializing AssetManager:', error);
            }
        }, 100);
    }

    loadStaffModule() {
        const container = this.getContentContainer();
        container.innerHTML = `
            <div class="module-header">
                <h2><i class="fas fa-users"></i> Quản lý Cán bộ</h2>
            </div>
            <div id="staff">Đang tải module quản lý cán bộ...</div>
        `;
        
        setTimeout(() => {
            try {
                if (typeof StaffManager !== 'undefined') {
                    if (window.staffManager) {
                        window.staffManager.destroy?.();
                    }
                    window.staffManager = new StaffManager();
                    console.log('StaffManager created successfully');
                    // StaffManager tự động khởi tạo trong constructor
                } else {
                    console.error('StaffManager class not found');
                }
            } catch (error) {
                console.error('Error initializing StaffManager:', error);
            }
        }, 100);
    }

    getContentContainer() {
        let container = document.querySelector('#dashboard-overview');
        if (!container) {
            console.warn('dashboard-overview not found, looking for dashboard-content');
            container = document.querySelector('.dashboard-content');
            if (container) {
                container.innerHTML = '<div id="dashboard-overview"></div>';
                container = document.querySelector('#dashboard-overview');
                console.log('Created dashboard-overview in dashboard-content');
            } else {
                console.error('No content container found!');
                return null;
            }
        }
        console.log('Content container found:', container);
        return container;
    }

    // ===== Vanilla fallbacks for modules when React vendors are unavailable =====
    renderLegalDocsFallback() {
        const container = this.getContentContainer();
        if (!container) return;
        // Load data from storage or use a tiny sample
        const store = window.storageManager;
        const key = 'legalDocsFallback.v1';
        const sample = [
            { id: 1, title: 'Nghị định 104/2025/NĐ-CP', number: '104/2025/NĐ-CP', agency: 'Chính phủ', issued: '2025-05-15', status: 'Còn hiệu lực' },
            { id: 2, title: 'Thông tư 32/2025/TT-BTC', number: '32/2025/TT-BTC', agency: 'Bộ Tài chính', issued: '2025-05-31', status: 'Còn hiệu lực' }
        ];
        const getRows = () => (store?.getData?.(key) || sample);
        const setRows = (rows) => store?.setData?.(key, rows);
        const fmt = (d) => { try { return d ? new Date(d).toLocaleDateString('vi-VN') : ''; } catch { return d || ''; } };

        container.innerHTML = `
            <div class="module-header">
                <h2><i class="fas fa-scale-balanced"></i> Văn bản pháp lý</h2>
                <div class="module-actions">
                    <input id="ldSearch" type="text" placeholder="Tìm số hiệu hoặc tiêu đề..." class="input" style="min-width:240px"/>
                    <button id="ldAdd" class="btn btn-primary"><i class="fas fa-plus"></i> Thêm nhanh</button>
                </div>
            </div>
            <div class="card" style="padding:12px">
                <div class="table-responsive">
                    <table class="table">
                        <thead><tr>
                            <th>Tiêu đề</th><th>Số hiệu</th><th>Cơ quan</th><th>Ban hành</th><th>Trạng thái</th>
                        </tr></thead>
                        <tbody id="ldBody"></tbody>
                    </table>
                </div>
            </div>
        `;
        const body = container.querySelector('#ldBody');
        const search = container.querySelector('#ldSearch');
        const render = () => {
            const term = (search.value||'').toLowerCase().trim();
            const rows = getRows().filter(r => !term || (String(r.title).toLowerCase().includes(term) || String(r.number).toLowerCase().includes(term)));
            body.innerHTML = rows.map(r => `
                <tr>
                  <td>${this.escapeHtml(r.title)}</td>
                  <td>${this.escapeHtml(r.number)}</td>
                  <td>${this.escapeHtml(r.agency||'')}</td>
                  <td>${fmt(r.issued)}</td>
                  <td>${this.escapeHtml(r.status||'')}</td>
                </tr>
            `).join('');
        };
        search?.addEventListener('input', render);
        container.querySelector('#ldAdd')?.addEventListener('click', () => {
            const title = prompt('Tiêu đề văn bản?'); if (!title) return;
            const number = prompt('Số hiệu?') || '';
            const agency = prompt('Cơ quan ban hành?') || '';
            const issued = prompt('Ngày ban hành (YYYY-MM-DD)?') || '';
            const next = [{ id: Date.now(), title, number, agency, issued, status: 'Còn hiệu lực' }, ...getRows()];
            setRows(next); render();
        });
        render();
    }

    renderExamsFallback() {
        const container = this.getContentContainer();
        if (!container) return;
        if (this._examsFallbackRenderedOnce) {
            // Avoid spamming console on repeated retries
            return;
        }
        this._examsFallbackRenderedOnce = true;
        console.log('[Dashboard] Rendering Exams Fallback UI (single-shot)');
    if (window.__DASHBOARD_BUILD && window.__DASHBOARD_BUILD !== '20250823-6') {
            console.warn('[Diagnostics] Unexpected dashboard build', window.__DASHBOARD_BUILD, '=> stale cache still active.');
        }
        const store = window.storageManager;
        const key = 'examsPlansFallback.v1';
        const sample = [
            { id:1, exam:'Thi cuối kỳ HK1 2025-2026', courseCode:'LAW101', group:'01', students:120, status:'Chuẩn bị', date:'2025-12-20' },
            { id:2, exam:'Thi giữa kỳ HK1 2025-2026', courseCode:'CRIM201', group:'02', students:75, status:'Đã xếp phòng', date:'2025-11-15' }
        ];
        const getRows = () => (store?.getData?.(key) || sample);
        const setRows = (rows) => store?.setData?.(key, rows);
        const fmt = (d) => { try { return d ? new Date(d).toLocaleDateString('vi-VN') : ''; } catch { return d || ''; } };

        container.innerHTML = `
        <div class="module-header">
                <h2><i class="fas fa-clipboard-check"></i> Công tác khảo thí</h2>
                <div class="module-actions">
                    <input id="exSearch" type="text" placeholder="Tìm kế hoạch thi..." class="input" style="min-width:240px"/>
                    <button id="exAdd" class="btn btn-primary"><i class="fas fa-plus"></i> Thêm kế hoạch</button>
            <button id="exReloadReact" class="btn btn-secondary" title="Thử tải lại giao diện đầy đủ">Tải lại giao diện</button>
                </div>
            </div>
            <div class="card" style="padding:12px">
                <div class="table-responsive">
                    <table class="table">
                        <thead><tr>
                            <th>Kỳ thi</th><th>Mã HP</th><th>Nhóm</th><th>SV</th><th>Ngày</th><th>Trạng thái</th>
                        </tr></thead>
                        <tbody id="exBody"></tbody>
                    </table>
                </div>
            </div>
        `;
        const body = container.querySelector('#exBody');
    const search = container.querySelector('#exSearch');
    const reloadBtn = container.querySelector('#exReloadReact');
        const render = () => {
            const term = (search.value||'').toLowerCase().trim();
            const rows = getRows().filter(r => !term || String(r.exam).toLowerCase().includes(term) || String(r.courseCode).toLowerCase().includes(term));
            body.innerHTML = rows.map(r => `
                <tr>
                  <td>${this.escapeHtml(r.exam)}</td>
                  <td>${this.escapeHtml(r.courseCode)}</td>
                  <td>${this.escapeHtml(r.group||'')}</td>
                  <td>${Number(r.students||0)}</td>
                  <td>${fmt(r.date)}</td>
                  <td>${this.escapeHtml(r.status||'')}</td>
                </tr>
            `).join('');
        };
        search?.addEventListener('input', render);
        container.querySelector('#exAdd')?.addEventListener('click', () => {
            const exam = prompt('Tên kỳ thi?'); if (!exam) return;
            const courseCode = prompt('Mã học phần?') || '';
            const group = prompt('Nhóm?') || '';
            const students = Number(prompt('Số SV?') || 0) || 0;
            const date = prompt('Ngày thi (YYYY-MM-DD)?') || '';
            const status = prompt('Trạng thái? (Chuẩn bị/Đã xếp phòng/Đã phân công/Đã thi/Đã chấm)') || 'Chuẩn bị';
            const next = [{ id: Date.now(), exam, courseCode, group, students, date, status }, ...getRows()];
            setRows(next); render();
        });
        render();
        reloadBtn?.addEventListener('click', () => {
            try {
                // Allow multiple attempts; clear guard then invoke openExamsModule again after ensuring exams script present
                this._examsFallbackRenderedOnce = false;
                if(!window.ExamsModule?.renderInto){
                    var s=document.createElement('script');
                    s.src='../assets/js/exams-react.js?v=20250823-1&manual=' + Date.now();
                    s.onload=()=> setTimeout(()=> this.openExamsModule(), 50);
                    document.body.appendChild(s);
                } else {
                    this.openExamsModule();
                }
            } catch(e){ console.warn('Exams reload failed', e); }
        });
    }

    renderDashboard() {
        const stats = this.getDashboardStats();
    const reminders = this.getReminders();
        const recentActivities = this.getRecentActivities();

        const container = this.getContentContainer();
        if (!container) return;

        container.innerHTML = `
            <div class="dashboard-overview">
                <!-- Welcome Section -->
                <div class="welcome-section">
                    <h2>Chào mừng đến với hệ thống quản lý công việc</h2>
                    <p>Khoa An ninh điều tra - Trường Đại học An ninh nhân dân</p>
                </div>

                <div class="dashboard-grid-12">
                  <!-- Main content (8 cols) -->
                  <div class="col-span-8">
                    <!-- Statistics Grid -->
                    <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-content">
                            <div class="stat-icon primary">
                                <i class="fas fa-file-text"></i>
                            </div>
                            <div class="stat-details">
                                <h3>${stats.totalDocuments}</h3>
                                <p>Văn bản</p>
                            </div>
                        </div>
                    </div>

                    <div class="stat-card">
                        <div class="stat-content">
                            <div class="stat-icon warning">
                                <i class="fas fa-exclamation-triangle"></i>
                            </div>
                            <div class="stat-details">
                                <h3>${stats.pendingTasks}</h3>
                                <p>Việc cần xử lý</p>
                            </div>
                        </div>
                    </div>

                    <div class="stat-card">
                        <div class="stat-content">
                            <div class="stat-icon success">
                                <i class="fas fa-laptop"></i>
                            </div>
                            <div class="stat-details">
                                <h3>${stats.totalAssets}</h3>
                                <p>Tài sản</p>
                            </div>
                        </div>
                    </div>

                    <div class="stat-card">
                        <div class="stat-content">
                            <div class="stat-icon primary">
                                <i class="fas fa-users"></i>
                            </div>
                            <div class="stat-details">
                                <h3>${stats.totalStaff}</h3>
                                <p>Cán bộ</p>
                            </div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-content">
                            <div class="stat-icon total">
                                <i class="fas fa-sun"></i>
                            </div>
                            <div class="stat-details">
                                <h3>${stats.docsToday}</h3>
                                <p>VB mới hôm nay</p>
                            </div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-content">
                            <div class="stat-icon warning">
                                <i class="fas fa-hourglass-half"></i>
                            </div>
                            <div class="stat-details">
                                <h3>${stats.tasksSoon}</h3>
                                <p>Sắp hết hạn</p>
                            </div>
                        </div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-content">
                            <div class="stat-icon total">
                                <i class="fas fa-calendar-week"></i>
                            </div>
                            <div class="stat-details">
                                <h3>${stats.eventsThisWeek}</h3>
                                <p>Sự kiện tuần</p>
                            </div>
                        </div>
                    </div>
                    </div>

                    <!-- Widgets: Progress + Quick actions -->
                    <div class="widgets-grid">
                        <!-- Progress/Status Chart -->
                        <div class="widget-card">
                            <div class="widget-header"><i class="fas fa-chart-pie"></i> Tiến độ xử lý</div>
                            <div class="widget-body">
                                <canvas id="progressChart" height="120"></canvas>
                                <div id="overviewBars" style="margin-top:12px">
                                    <div style="font-size:12px;color:#475569;margin-bottom:6px">Tổng quan</div>
                                    <div style="display:flex;align-items:center;gap:8px;margin:6px 0;">
                                        <span style="flex:0 0 180px;font-size:12px;color:#334155;">Văn bản hoàn thành</span>
                                        <div style="flex:1;height:8px;background:#e2e8f0;border-radius:9999px;overflow:hidden;">
                                            <div id="barDocs" style="height:100%;width:0;background:#10b981;"></div>
                                        </div>
                                        <span id="barDocsPct" style="width:40px;text-align:right;font-size:12px;color:#334155;">0%</span>
                                    </div>
                                    <div style="display:flex;align-items:center;gap:8px;margin:6px 0;">
                                        <span style="flex:0 0 180px;font-size:12px;color:#334155;">Dự án đang triển khai</span>
                                        <div style="flex:1;height:8px;background:#e2e8f0;border-radius:9999px;overflow:hidden;">
                                            <div id="barProjects" style="height:100%;width:0;background:#3b82f6;"></div>
                                        </div>
                                        <span id="barProjectsPct" style="width:40px;text-align:right;font-size:12px;color:#334155;">0%</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Quick mini actions -->
                        <div class="widget-card">
                            <div class="widget-header"><i class="fas fa-bolt"></i> Thao tác nhanh</div>
                            <div class="widget-body">
                                <div class="mini-actions">
                                    <button class="btn btn-primary" onclick="dashboardManager.loadModule('documents')"><i class="fas fa-file-circle-plus"></i> Văn bản</button>
                                    <button class="btn btn-success" onclick="dashboardManager.loadModule('schedules')"><i class="fas fa-calendar-plus"></i> Lịch</button>
                                    <button class="btn btn-warning" onclick="dashboardManager.loadModule('assets')"><i class="fas fa-box"></i> Tài sản</button>
                                    <button class="btn btn-danger" onclick="dashboardManager.loadModule('staff')"><i class="fas fa-user-plus"></i> Cán bộ</button>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Section Grid -->
                    <div class="section-grid">
                    <!-- Recent Activities -->
                    <div class="section-card">
                        <div class="section-header">
                            <h3><i class="fas fa-clock"></i> Hoạt động gần đây</h3>
                        </div>
                        <div class="section-content">
                            ${recentActivities.map(activity => `
                                <div class="activity-item">
                                    <div class="activity-icon ${activity.type}">
                                        <i class="fas fa-${activity.icon}"></i>
                                    </div>
                                    <div class="activity-content">
                                        <h4>${activity.title}</h4>
                                        <p>${activity.description}</p>
                                        <span class="activity-time">${activity.time}</span>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                    </div>
                  </div>

                  <!-- Right panel (4 cols) -->
                  <aside class="col-span-4 right-panel">
                    <div class="widget-card">
                        <div class="widget-header"><i class="fas fa-bell"></i> Thông báo nội bộ</div>
                        <div class="widget-body">
                            <ul id="notifPanelList" class="notif-list"></ul>
                        </div>
                    </div>

                    <div class="widget-card">
                        <div class="widget-header"><i class="fas fa-calendar-week"></i> Lịch tuần (cá nhân)</div>
                        <div class="widget-body">
                            <ul class="mini-schedule" id="miniSchedule"><!-- populated --></ul>
                        </div>
                    </div>

                    <div class="section-card" id="reminders-section">
                        <div class="section-header">
                            <h3><i class="fas fa-bell"></i> Nhắc việc</h3>
                            <div class="section-actions">
                                <div class="reminder-counters">
                                    <span class="badge badge-danger" id="overdueCount">0</span>
                                    <span class="badge badge-warning" id="upcomingCount">0</span>
                                    <span class="badge badge-success" id="doneCount">0</span>
                                </div>
                                <button class="btn btn-sm btn-outline" id="toggleReminderList" aria-expanded="true">
                                    <i class="fas fa-chevron-up"></i>
                                </button>
                                <button class="btn btn-sm btn-primary" id="quickAddReminder">
                                    <i class="fas fa-plus"></i> Thêm
                                </button>
                            </div>
                        </div>
                        <div class="section-toolbar">
                            <div class="toolbar-left">
                                <input id="reminderSearch" type="text" placeholder="Tìm nhắc việc..." autocomplete="off"/>
                                <select id="reminderStatusFilter">
                                    <option value="">Tất cả trạng thái</option>
                                    <option value="overdue">Quá hạn</option>
                                    <option value="upcoming">Sắp đến hạn</option>
                                    <option value="done">Hoàn thành</option>
                                </select>
                                <select id="reminderPriorityFilter">
                                    <option value="">Mức ưu tiên</option>
                                    <option value="high">Cao</option>
                                    <option value="medium">Trung bình</option>
                                    <option value="low">Thấp</option>
                                </select>
                                <select id="reminderAssigneeFilter">
                                    <option value="">Người thực hiện</option>
                                </select>
                            </div>
                            <div class="toolbar-right">
                                <button class="btn btn-sm" id="toggleReminderLayout" title="Đổi hiển thị danh sách/lưới"><i class="fas fa-th-large"></i></button>
                                <button class="btn btn-sm" id="toggleReminderBoard" title="Bảng Kanban"><i class="fas fa-table-columns"></i></button>
                            </div>
                        </div>
                        <div class="section-content">
                            <div id="remindersList" class="reminders-grid" aria-live="polite"></div>
                            <div id="reminders-react-slot" style="margin-top:8px"></div>
                        </div>
                    </div>
                  </aside>
                </div>
            </div>
        `;
    // After render: init small widgets and reminders UI
    this.initProgressChart(stats);
    this.initOverviewBars(stats);
    this.renderMiniSchedule();
    this.initRemindersUI();
    this.renderNotificationsPanel && this.renderNotificationsPanel();
    try { if (window.__mountRemindersReact) { const slot = document.getElementById('reminders-react-slot'); if (slot) { const root = document.getElementById('reminders-root'); if (root) { slot.appendChild(root); } window.__mountRemindersReact(); } } } catch(e){ console.warn('Mount React reminders failed', e); }
    }

    getDashboardStats() {
        // Lấy dữ liệu thống kê từ storage
        const docsObj = window.storageManager?.getDocuments?.() || { incoming: [], outgoing: [] };
        const incomingDocs = Array.isArray(docsObj.incoming) ? docsObj.incoming : [];
        const outgoingDocs = Array.isArray(docsObj.outgoing) ? docsObj.outgoing : [];
        const assets = window.storageManager?.getAssets() || [];
        const staff = window.storageManager?.getStaff() || [];
        const schedules = window.storageManager?.getSchedules?.() || [];
        const allDocs = incomingDocs.concat(outgoingDocs);
        const todayStr = new Date().toISOString().slice(0,10);
        const docsToday = allDocs.filter(d => (d.date && String(d.date).startsWith(todayStr)) || (d.issueDate && String(d.issueDate).startsWith(todayStr)) || (d.receivedDate && String(d.receivedDate).startsWith(todayStr))).length;
        const reminders = this.getReminders();
        const now = Date.now();
        const soon3d = 3*24*60*60*1000;
        const tasksSoon = reminders.filter(r => r.status !== 'done' && r.deadline && (new Date(r.deadline).getTime() - now) <= soon3d && (new Date(r.deadline).getTime() - now) > 0).length;
        // Events this week: count items within +/- 7 days
        const eventsThisWeek = (() => {
            try {
                const arr = Array.isArray(schedules) ? schedules : [];
                const weekMs = 7*24*60*60*1000; const ref = Date.now();
                let cnt = 0;
                arr.forEach(s => {
                    const t = new Date(s.date || s.deadline || s.time || s.startDate || s.endDate || Date.now()).getTime();
                    if (!isNaN(t) && Math.abs(t - ref) <= weekMs) cnt++;
                });
                if (cnt) return cnt;
                const ws = JSON.parse(localStorage.getItem('workSchedules') || '[]');
                return Array.isArray(ws) ? ws.length : 0;
            } catch { return 0; }
        })();

        return {
            totalDocuments: incomingDocs.length + outgoingDocs.length,
            pendingTasks: schedules.filter(s => s.status === 'pending').length,
            totalAssets: assets.length,
            totalStaff: staff.length,
            docsToday,
            tasksSoon,
            eventsThisWeek
        };
    }

    initProgressChart(stats) {
        try {
            const el = document.getElementById('progressChart');
            if (!el) return;
            if (!window.Chart) {
                // Fallback: simple CSS progress when Chart.js is unavailable
                const docsObj = window.storageManager?.getDocuments?.() || { incoming: [], outgoing: [] };
                const incoming = Array.isArray(docsObj.incoming) ? docsObj.incoming : [];
                const outgoing = Array.isArray(docsObj.outgoing) ? docsObj.outgoing : [];
                const total = Math.max(incoming.length + outgoing.length, 1);
                const pending = Math.max(stats.pendingTasks || 0, 0);
                const completed = Math.max(total - pending, 0);
                const pct = Math.round((completed / total) * 100);
                el.style.display = 'none';
                const host = el.parentElement || el.parentNode;
                if (host && !host.querySelector('.chart-fallback')) {
                    const wrap = document.createElement('div');
                    wrap.className = 'chart-fallback';
                    wrap.style.padding = '6px 4px 10px';
                    wrap.innerHTML = `
                        <div style="font-size:12px;color:#475569;margin-bottom:6px">Hoàn thành: ${pct}% (${completed}/${total})</div>
                        <div style="height:10px;background:#e2e8f0;border-radius:9999px;overflow:hidden">
                            <div style="width:${pct}%;height:100%;background:#10b981"></div>
                        </div>
                    `;
                    host.appendChild(wrap);
                } else if (host) {
                    const bar = host.querySelector('.chart-fallback div div');
                    if (bar) bar.style.width = pct + '%';
                }
                return;
            }
            const docsObj = window.storageManager?.getDocuments?.() || { incoming: [], outgoing: [] };
            const incoming = Array.isArray(docsObj.incoming) ? docsObj.incoming : [];
            const outgoing = Array.isArray(docsObj.outgoing) ? docsObj.outgoing : [];
            const total = incoming.length + outgoing.length;
            const pending = stats.pendingTasks || 0;
            const completed = Math.max(total - pending, 0);

            // Destroy existing instance if any
            if (this._progressChart) {
                this._progressChart.destroy();
            }
            this._progressChart = new Chart(el.getContext('2d'), {
                type: 'doughnut',
                data: {
                    labels: ['Hoàn thành', 'Chờ xử lý'],
                    datasets: [{
                        data: [completed, pending],
                        backgroundColor: ['#10b981', '#f59e0b'],
                        borderWidth: 0
                    }]
                },
                options: {
                    plugins: { legend: { position: 'bottom' } },
                    responsive: true,
                    maintainAspectRatio: false
                }
            });
        } catch (e) {
            console.warn('Chart init failed', e);
        }
    }

    initOverviewBars(stats) {
        try {
            const docsObj = window.storageManager?.getDocuments?.() || { incoming: [], outgoing: [] };
            const incoming = Array.isArray(docsObj.incoming) ? docsObj.incoming : [];
            const outgoing = Array.isArray(docsObj.outgoing) ? docsObj.outgoing : [];
            const totalDocs = incoming.length + outgoing.length;
            const pending = stats.pendingTasks || 0;
            const completed = Math.max(totalDocs - pending, 0);
            const docsPct = totalDocs ? Math.round((completed/totalDocs)*100) : 0;
            const barDocs = document.getElementById('barDocs'); const barDocsPct = document.getElementById('barDocsPct');
            if (barDocs) barDocs.style.width = docsPct + '%'; if (barDocsPct) barDocsPct.textContent = docsPct + '%';
            const kanban = (window.storageManager?.getData?.('projectsKanban')) || {};
            const tasks = Array.isArray(kanban.tasks) ? kanban.tasks : [];
            const totalTasks = tasks.length;
            const inprog = tasks.filter(t => (t.status||'') === 'inprogress' || (t.status||'') === 'in_progress').length;
            const projPct = totalTasks ? Math.round((inprog/totalTasks)*100) : 0;
            const barProj = document.getElementById('barProjects'); const barProjPct = document.getElementById('barProjectsPct');
            if (barProj) barProj.style.width = projPct + '%'; if (barProjPct) barProjPct.textContent = projPct + '%';
        } catch (e) { console.warn('initOverviewBars failed', e); }
    }

    renderMiniSchedule() {
        const el = document.getElementById('miniSchedule');
        if (!el) return;
        const schedules = window.storageManager?.getSchedules?.() || [];
        const nextFive = schedules
            .slice(0, 5)
            .map(s => {
                const date = s.date || s.time || '';
                const title = s.title || s.name || 'Sự kiện';
                return `<li><span class="date"><i class="fas fa-clock"></i> ${date}</span><span class="title">${title}</span></li>`;
            })
            .join('');
        el.innerHTML = nextFive || '<li>Chưa có lịch</li>';
    }

    // Standalone Reminders view (under Công cụ hỗ trợ)
    renderRemindersStandalone() {
        const container = this.getContentContainer(); if (!container) return;
        container.innerHTML = `
            <div class="module-header"><h2><i class="fas fa-bell"></i> Nhắc việc</h2></div>
            <div class="section-card" id="reminders-section">
                <div class="section-header">
                    <h3>Danh sách nhắc việc</h3>
                    <div class="section-actions">
                        <div class="reminder-counters">
                            <span class="badge badge-danger" id="overdueCount">0</span>
                            <span class="badge badge-warning" id="upcomingCount">0</span>
                            <span class="badge badge-success" id="doneCount">0</span>
                        </div>
                        <button class="btn btn-sm btn-primary" id="quickAddReminder"><i class="fas fa-plus"></i> Thêm</button>
                    </div>
                </div>
                <div class="section-toolbar">
                    <div class="toolbar-left">
                        <input id="reminderSearch" type="text" placeholder="Tìm nhắc việc..." autocomplete="off"/>
                        <select id="reminderStatusFilter"><option value="">Tất cả trạng thái</option><option value="overdue">Quá hạn</option><option value="upcoming">Sắp đến hạn</option><option value="done">Hoàn thành</option></select>
                        <select id="reminderPriorityFilter"><option value="">Mức ưu tiên</option><option value="high">Cao</option><option value="medium">Trung bình</option><option value="low">Thấp</option></select>
                        <select id="reminderAssigneeFilter"><option value="">Người thực hiện</option></select>
                    </div>
                    <div class="toolbar-right">
                        <button class="btn btn-sm" id="toggleReminderLayout" title="Đổi hiển thị danh sách/lưới"><i class="fas fa-th-large"></i></button>
                        <button class="btn btn-sm" id="toggleReminderBoard" title="Bảng Kanban"><i class="fas fa-table-columns"></i></button>
                    </div>
                </div>
                <div class="section-content"><div id="remindersList" class="reminders-grid" aria-live="polite"></div></div>
            </div>`;
        this.initRemindersUI();
    }

    // Reports placeholder
    renderReportsPlaceholder() {
        this.renderPlaceholder('Báo cáo tổng hợp', 'chart-line', '/bao-cao');
    }

    // Smart sidebar suggestions for quick search
    initSmartSidebarSearch() {
        const input = document.getElementById('sidebarSearch');
        const suggest = document.getElementById('sidebarSearchSuggest');
        if (!input || !suggest) return;
        let t;
        const renderSuggest = (q) => {
            const QQ = (q||'').trim().toLowerCase();
            if (!QQ) { suggest.style.display='none'; suggest.innerHTML=''; return; }
            const docs = (window.storageManager?.getDocuments?.()||{});
            const incoming = Array.isArray(docs.incoming)?docs.incoming:[];
            const outgoing = Array.isArray(docs.outgoing)?docs.outgoing:[];
            const allDocs = incoming.concat(outgoing).map(d=>({
                type:'doc', id:d.id||d.number||d.title, title:d.title||d.subject||d.number||'Văn bản', note:d.type||'', tab: incoming.includes(d)?'incoming':'outgoing'
            }));
            const staff = (window.storageManager?.getStaff?.()||[]).map(s=>({type:'staff', id:s.id||s.email, title:s.fullName||s.name||s.email||'Cán bộ', note:s.department||''}));
            const assets = (window.storageManager?.getAssets?.()||[]).map(a=>({type:'asset', id:a.id||a.code, title:a.name||a.code||'Tài sản', note:a.category||a.status||''}));
            const projects = ((window.storageManager?.getData?.('projects'))||[]).map(p=>({type:'project', id:p.id||p.code, title:p.name||p.title||'Dự án', note:p.status||''}));
            const all = allDocs.concat(staff, assets, projects);
            const hits = all.filter(x => (x.title||'').toLowerCase().includes(QQ) || (x.note||'').toLowerCase().includes(QQ)).slice(0,6);
            if (!hits.length) { suggest.style.display='none'; suggest.innerHTML=''; return; }
            suggest.innerHTML = `<div class="suggest-group">${hits.map(h=>
                `<div class="suggest-item" data-type="${h.type}" data-id="${this.escapeAttr(h.id)}" data-tab="${h.tab||''}">
                    <i class="fas ${h.type==='doc'?'fa-file':h.type==='staff'?'fa-user':h.type==='asset'?'fa-box':'fa-diagram-project'}"></i>
                    <div class="s-text"><div class="s-title">${this.escapeHtml(h.title)}</div><div class="s-note">${this.escapeHtml(h.note||'')}</div></div>
                </div>`).join('')}</div>`;
            suggest.style.display = 'block';
        };
        input.addEventListener('input', (e)=>{ clearTimeout(t); t=setTimeout(()=>renderSuggest(e.target.value), 180); });
        document.addEventListener('click', (e)=>{
            if (!suggest.contains(e.target) && e.target!==input) { suggest.style.display='none'; }
        });
        suggest.addEventListener('click', (e)=>{
            const item = e.target.closest('.suggest-item'); if (!item) return;
            const type = item.getAttribute('data-type');
            const id = item.getAttribute('data-id');
            const tab = item.getAttribute('data-tab');
            suggest.style.display='none';
            if (type==='doc') {
                this.loadModule('documents');
                setTimeout(()=>{
                    try { window.documentsManager?.switchTab?.(tab==='incoming'?'incoming':'outgoing'); } catch{}
                    setTimeout(()=>{
                        const tableId = tab==='incoming'?'incoming-table-body':'outgoing-table-body';
                        const row = document.querySelector(`#${tableId} tr[data-id="${CSS.escape(id)}"]`);
                        if (row) { row.scrollIntoView({behavior:'smooth',block:'center'}); row.style.background='#fff7ed'; setTimeout(()=>row.style.background='', 1600); }
                    }, 250);
                }, 300);
            } else if (type==='staff') {
                this.loadModule('staff');
                setTimeout(()=>{
                    try { const inp = document.getElementById('staff-search'); if (inp) { inp.value = id; inp.dispatchEvent(new Event('input')); } } catch{}
                }, 300);
            } else if (type==='asset') {
                this.loadModule('assets');
                setTimeout(()=>{
                    try { const inp = document.getElementById('assetSearch'); if (inp) { inp.value = id; window.assetManager?.handleSearch?.({ target: { value: id } }); } } catch{}
                }, 300);
            } else if (type==='project') {
                this.loadModule('projects');
            }
        });
    }

    renderNotificationsPanel() {
        const el = document.getElementById('notifPanelList');
        if (!el) return;
        try {
            const key = 'notifications.v1';
            const items = JSON.parse(localStorage.getItem(key) || '[]')
                .sort((a,b)=> (b.createdAt||'').localeCompare(a.createdAt||''))
                .slice(0, 8);
            el.innerHTML = items.map(x => `
                <li class="${x.read?'':'unread'}">
                    <div style="font-weight:600;color:#0f172a">${this.escapeHtml(x.title||'Thông báo')}</div>
                    <div style="font-size:12px;color:#475569">${this.escapeHtml(x.body||'')}</div>
                    <div style="font-size:11px;color:#64748b;margin-top:4px">${new Date(x.createdAt||Date.now()).toLocaleString('vi-VN')}</div>
                </li>
            `).join('') || '<li>Chưa có thông báo</li>';
        } catch (e) {
            el.innerHTML = '<li>Không thể tải thông báo</li>';
        }
    }

    getReminders() {
        // Lấy từ StorageManager thay vì dữ liệu tĩnh
        return window.storageManager?.getReminders?.() || [];
    }

    // ===== Reminders UI logic =====
    initRemindersUI() {
        // Layout mode: list (default) or grid
        this._reminderLayout = this._reminderLayout || (window.innerWidth >= 900 ? 'grid' : 'list');
        const listEl = document.getElementById('remindersList');
        if (!listEl) return;
        if (this._reminderLayout === 'board') this.renderRemindersBoard(); else this.renderReminders();

        // Populate assignee filter from staff list
        const staff = window.storageManager?.getStaff?.() || [];
        const assigneeSel = document.getElementById('reminderAssigneeFilter');
        if (assigneeSel) {
            const options = [''].concat(staff.map(s => s.fullName || s.name || s.email || ''))
                .filter(Boolean);
            assigneeSel.innerHTML = `<option value="">Người thực hiện</option>` +
                options.slice(1).map(v => `<option value="${this.escapeHtml(v)}">${this.escapeHtml(v)}</option>`).join('');
        }

        // Bind toolbar events
        const search = document.getElementById('reminderSearch');
        const statusSel = document.getElementById('reminderStatusFilter');
        const prioritySel = document.getElementById('reminderPriorityFilter');
        [search, statusSel, prioritySel, assigneeSel].forEach(el => el && el.addEventListener('input', () => this.renderReminders()));

        // Toggle layout
        const toggleLayoutBtn = document.getElementById('toggleReminderLayout');
        toggleLayoutBtn?.addEventListener('click', () => {
            if (this._reminderLayout === 'board') this._reminderLayout = 'list'; else this._reminderLayout = this._reminderLayout === 'grid' ? 'list' : 'grid';
            this.renderReminders();
        });
        const toggleBoardBtn = document.getElementById('toggleReminderBoard');
        toggleBoardBtn?.addEventListener('click', () => {
            this._reminderLayout = this._reminderLayout === 'board' ? (window.innerWidth>=900?'grid':'list') : 'board';
            if (this._reminderLayout === 'board') this.renderRemindersBoard(); else this.renderReminders();
        });

        // Accordion toggle
        const section = document.getElementById('reminders-section');
        const toggleBtn = document.getElementById('toggleReminderList');
        if (toggleBtn && section) {
            toggleBtn.addEventListener('click', () => {
                const collapsed = section.getAttribute('aria-collapsed') === 'true' ? false : true;
                section.setAttribute('aria-collapsed', String(collapsed));
                toggleBtn.innerHTML = collapsed ? '<i class="fas fa-chevron-down"></i>' : '<i class="fas fa-chevron-up"></i>';
            });
        }

        // Quick add
        const quickAddBtn = document.getElementById('quickAddReminder');
        quickAddBtn?.addEventListener('click', () => this.openQuickAddReminder());
    }

    computeReminderStatus(reminder) {
        if (reminder.status === 'done') return 'done';
        const deadline = reminder.deadline ? new Date(reminder.deadline) : null;
        if (!deadline) return 'upcoming';
        const now = new Date();
        if (deadline < now && reminder.progress < 100) return 'overdue';
        const diff = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24));
        return diff <= 3 ? 'upcoming' : 'upcoming';
    }

    daysLeftText(reminder) {
        const deadline = reminder.deadline ? new Date(reminder.deadline) : null;
        if (!deadline) return '';
        const now = new Date();
        const diffDays = Math.ceil((deadline - now) / (1000 * 60 * 60 * 24));
        if (diffDays < 0) return `Trễ ${Math.abs(diffDays)} ngày`;
        if (diffDays === 0) return 'Hôm nay';
        return `Còn ${diffDays} ngày`;
    }

    renderReminders() {
        const listEl = document.getElementById('remindersList');
        if (!listEl) return;
    if (this._reminderLayout === 'board') { this.renderRemindersBoard(); return; }
        const search = document.getElementById('reminderSearch')?.value || '';
        const status = document.getElementById('reminderStatusFilter')?.value || '';
        const priority = document.getElementById('reminderPriorityFilter')?.value || '';
        const assignee = document.getElementById('reminderAssigneeFilter')?.value || '';
        const all = this.getReminders();
        // List to show
        let filtered = window.storageManager?.searchReminders?.(search, { status, priority, assignee }) || all;
        // By default (no explicit status filter), hide completed items from the visible list
        if (!status) {
            filtered = filtered.filter(r => r.status !== 'done');
        }

        // counters from all reminders (not filtered) so green counter still reflects totals
        const counts = { overdue: 0, upcoming: 0, done: 0 };
        all.forEach(r => counts[this.computeReminderStatus(r)]++);
        const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = String(val); };
        setText('overdueCount', counts.overdue);
        setText('upcomingCount', counts.upcoming);
        setText('doneCount', counts.done);

        listEl.classList.toggle('grid', this._reminderLayout === 'grid');
        listEl.innerHTML = filtered.map(r => this.renderReminderCard(r)).join('') || '<div>Chưa có nhắc việc</div>';

        // Bind item events
        filtered.forEach(r => {
            const card = document.querySelector(`[data-reminder-id="${r.id}"]`);
            card?.addEventListener('click', (e) => {
                // Avoid triggering on action buttons
                if (e.target.closest('.reminder-actions')) return;
                this.openReminderDetail(r.id);
            });
            // Drag & drop
            this.attachDragHandlers(card);
        });
    }

    // Kanban board for reminders
    renderRemindersBoard() {
        const host = document.getElementById('remindersList');
        if (!host) return;
        const data = this.getReminders();
        // Chuẩn hóa màu theo yêu cầu: Chưa xử lý = đỏ, Đang xử lý = cam, Hoàn thành = xanh
        const cols = [
            { id: 'upcoming', name: 'Chưa xử lý', color: '#ef4444' },
            { id: 'in_progress', name: 'Đang xử lý', color: '#f59e0b' },
            { id: 'done', name: 'Hoàn thành', color: '#10b981' }
        ];
        host.classList.remove('grid');
        host.innerHTML = `
            <div class="reminders-legend" style="display:flex;gap:12px;margin:6px 0 10px 0;color:#475569;font-size:12px;align-items:center;">
                <span><span class="dot" style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#ef4444;margin-right:6px;"></span>Chưa xử lý</span>
                <span><span class="dot" style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#f59e0b;margin-right:6px;"></span>Đang xử lý</span>
                <span><span class="dot" style="display:inline-block;width:10px;height:10px;border-radius:50%;background:#10b981;margin-right:6px;"></span>Hoàn thành</span>
            </div>
            <div class="reminders-board" style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;align-items:start;">
                ${cols.map(c => `
                    <div class="board-col" data-col="${c.id}" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;min-height:60vh;display:flex;flex-direction:column;">
                        <div class="col-header" style="padding:10px 12px;font-weight:700;color:#0f172a;display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #e2e8f0;">
                            <span><span class="dot" style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${c.color};margin-right:8px;"></span>${c.name}</span>
                            <span class="count" id="cnt_${c.id}"></span>
                        </div>
                        <div class="col-body" data-dropzone="${c.id}" style="flex:1;padding:10px;display:flex;flex-direction:column;gap:10px;"></div>
                    </div>
                `).join('')}
            </div>`;
        cols.forEach(c => {
            const list = data.filter(r => (r.status||'upcoming') === (c.id==='in_progress'?'in_progress':c.id));
            const body = host.querySelector(`.col-body[data-dropzone="${c.id}"]`);
            const cnt = host.querySelector(`#cnt_${c.id}`);
            if (cnt) cnt.textContent = String(list.length);
            if (body) body.innerHTML = list.map(r => this.renderReminderCard(r)).join('');
        });
        // Enable cross-column DnD
        const zones = host.querySelectorAll('.col-body');
        zones.forEach(z => {
            z.addEventListener('dragover', (e) => { e.preventDefault(); z.style.background = '#eef2ff'; });
            z.addEventListener('dragleave', () => { z.style.background = ''; });
            z.addEventListener('drop', (e) => {
                e.preventDefault(); z.style.background = '';
                const dragging = host.querySelector('.reminder-card.dragging');
                if (!dragging) return;
                const id = dragging.getAttribute('data-reminder-id');
                const newCol = z.getAttribute('data-dropzone');
                if (id && newCol) {
                    const statusMap = { upcoming: 'upcoming', in_progress: 'in_progress', done: 'done' };
                    window.storageManager?.updateReminder?.(id, { status: statusMap[newCol] || 'upcoming', progress: newCol==='done'?100:undefined });
                    this.renderRemindersBoard();
                }
            });
        });
        // Card drag class hooks
        host.querySelectorAll('.reminder-card').forEach(card => {
            card.addEventListener('dragstart', () => card.classList.add('dragging'));
            card.addEventListener('dragend', () => card.classList.remove('dragging'));
        });
    }

    renderReminderCard(r) {
        const status = this.computeReminderStatus(r);
        const daysLeft = this.daysLeftText(r);
        const daysClass = daysLeft.startsWith('Trễ') ? 'urgent' : (daysLeft.includes('Còn') && parseInt(daysLeft.replace(/\D/g,'')) <= 3 ? 'soon' : 'ok');
        const percent = Math.max(0, Math.min(100, Number(r.progress || 0)));
    const statusClass = `status-${(r.status||'upcoming')}`;
    return `
    <div class="reminder-card ${statusClass}" data-reminder-id="${r.id}" draggable="true">
            <div class="r-card-header">
                <div class="r-header-left">
                    <div class="reminder-status ${status}">
                        <i class="fas ${status==='done' ? 'fa-check' : status==='overdue' ? 'fa-exclamation' : 'fa-clock'}"></i>
                    </div>
                    <div class="r-headings">
                        <div class="reminder-title">${this.escapeHtml(r.title || 'Nhắc việc')} <span class="priority-tag ${r.priority || 'medium'}">${(r.priority||'medium').toUpperCase()}</span>${r.documentId ? ` <span class=\"doc-badge\" title=\"Liên kết văn bản\"><i class=\"fas fa-file\"></i> Liên kết văn bản</span>` : ''}</div>
                        <div class="reminder-deadline-line"><i class="fas fa-calendar"></i> <b>${this.escapeDate(r.deadline)}</b> · <span class="days-left ${daysClass}">${daysLeft}</span></div>
                    </div>
                </div>
            </div>
            <div class="r-card-body">
                <div class="reminder-meta">
                    ${Array.isArray(r.assignees) && r.assignees.length ? `<span><i class=\"fas fa-user\"></i> ${this.escapeHtml(r.assignees.join(', '))}</span>` : '<span class="muted">—</span>'}
                </div>
                <div class="reminder-progress"><div class="bar" style="width:${percent}%"></div></div>
            </div>
            <div class="r-card-footer">
                <div class="reminder-actions">
                    ${r.documentId ? `<button class="btn btn-icon" title="Mở văn bản gốc" onclick="event.stopPropagation(); dashboardManager.openLinkedDocument('${r.documentId}', '${r.documentType||''}')"><i class=\"fas fa-file\"></i></button>` : ''}
                    <button class="btn btn-success btn-icon" title="Đánh dấu hoàn thành" onclick="event.stopPropagation(); dashboardManager.markReminderDone('${r.id}')"><i class="fas fa-check"></i></button>
                    <button class="btn btn-warning btn-icon" title="Sửa" onclick="event.stopPropagation(); dashboardManager.openQuickAddReminder('${r.id}')"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-danger btn-icon" title="Xóa" onclick="event.stopPropagation(); dashboardManager.deleteReminder('${r.id}')"><i class="fas fa-trash"></i></button>
                </div>
            </div>
        </div>`;
    }

    attachDragHandlers(card) {
        if (!card) return;
        const listEl = document.getElementById('remindersList');
        card.addEventListener('dragstart', () => { card.classList.add('dragging'); });
        card.addEventListener('dragend', () => {
            card.classList.remove('dragging');
            // Save new order
            const ids = Array.from(listEl.querySelectorAll('.reminder-card')).map(el => el.getAttribute('data-reminder-id'));
            window.storageManager?.reorderReminders?.(ids);
        });
        listEl.addEventListener('dragover', (e) => {
            e.preventDefault();
            const dragging = listEl.querySelector('.dragging');
            const siblings = Array.from(listEl.querySelectorAll('.reminder-card:not(.dragging)'));
            const next = siblings.find(sib => e.clientY <= sib.getBoundingClientRect().top + sib.clientHeight/2);
            listEl.insertBefore(dragging, next || null);
        });
    }

    async markReminderDone(id) {
        const card = document.querySelector(`[data-reminder-id="${id}"]`);
        if (card) card.style.pointerEvents = 'none';
        try {
            const res = await this.apiCompleteTask(id);
            if (res && res.status === 200) {
                // Update storage first
                window.storageManager?.updateReminder?.(id, { status: 'done', progress: 100 });
                // Play fade-out animation then refresh list
                if (card) {
                    card.classList.add('completing');
                    setTimeout(() => { this.renderReminders(); }, 260);
                } else {
                    this.renderReminders();
                }
            } else {
                (window.showNotification||function(m){alert(m);})("Không thể cập nhật trạng thái nhắc việc", 'error');
                if (card) card.style.pointerEvents = '';
            }
        } catch (e) {
            console.error(e);
            (window.showNotification||function(m){alert(m);})("Có lỗi khi gọi API", 'error');
            if (card) card.style.pointerEvents = '';
        }
    }

    // Mock API to simulate PUT /tasks/{id}/complete
    apiCompleteTask(id) {
        return new Promise((resolve) => {
            setTimeout(() => resolve({ status: 200, id }), 220); // simulate latency
        });
    }

    deleteReminder(id) {
        if (!confirm('Xóa nhắc việc này?')) return;
        window.storageManager?.deleteReminder?.(id);
        this.renderReminders();
    }

    openReminderDetail(id) {
        const r = (this.getReminders() || []).find(x => x.id === id);
        if (!r) return;
        const modal = this.ensureModal('reminderDetailModal');
        modal.querySelector('.modal-header h3').innerHTML = `<i class="fas fa-bell"></i> ${this.escapeHtml(r.title || 'Chi tiết nhắc việc')}`;
        modal.querySelector('.modal-body').innerHTML = `
            <div class="form-grid">
                <div>
                    <label>Tiêu đề</label>
                    <input value="${this.escapeAttr(r.title || '')}" disabled />
                </div>
                <div>
                    <label>Mức ưu tiên</label>
                    <input value="${this.escapeAttr((r.priority||'medium').toUpperCase())}" disabled />
                </div>
                <div>
                    <label>Hạn</label>
                    <input value="${this.escapeAttr(this.formatDateTimeLocal(r.deadline))}" disabled />
                </div>
                <div>
                    <label>Tiến độ</label>
                    <input value="${this.escapeAttr((r.progress||0) + '%')}" disabled />
                </div>
                <div class="full">
                    <label>Mô tả</label>
                    <textarea rows="4" disabled>${this.escapeHtml(r.description || '')}</textarea>
                </div>
                <div class="full">
                    <label>Người liên quan</label>
                    <div class="chips">${(r.assignees||[]).map(a => `<span class=\"chip\">${this.escapeHtml(a)}</span>`).join('') || '—'}</div>
                </div>
                <div class="full">
                    <label>File đính kèm</label>
                    <div>${(r.attachments||[]).map((f,i)=>`<a href="${f.url||'#'}" target="_blank">${this.escapeHtml(f.name||('Tập tin '+(i+1)))}</a>`).join('<br/>') || '—'}</div>
                </div>
                ${r.documentId ? `<div class="full"><label>Liên kết văn bản</label><div><button class=\"btn btn-outline\" onclick=\"dashboardManager.openLinkedDocument('${r.documentId}','${r.documentType||''}')\"><i class=\"fas fa-file\"></i> Mở văn bản gốc</button></div></div>` : ''}
                <div class="full">
                    <label>Bình luận</label>
                    <div>${(r.comments||[]).map(c=>`<div><strong>${this.escapeHtml(c.author||'Người dùng')}:</strong> ${this.escapeHtml(c.text||'')}</div>`).join('') || '—'}</div>
                </div>
            </div>
        `;
        modal.querySelector('.modal-footer').innerHTML = `
            <button class="btn" onclick="dashboardManager.closeModal('reminderDetailModal')">Đóng</button>
        `;
        this.showModal(modal);
    }

    openLinkedDocument(docId, docType='') {
        // Navigate to documents module and highlight the target row
        this.loadModule('documents');
        const tab = docType === 'outgoing' ? 'outgoing' : 'incoming';
        const tryFocus = () => {
            if (!window.documentsManager) { setTimeout(tryFocus, 150); return; }
            try {
                window.documentsManager.switchTab(tab);
            } catch {}
            setTimeout(() => {
                const tableId = tab === 'incoming' ? 'incoming-table-body' : 'outgoing-table-body';
                const row = document.querySelector(`#${tableId} tr[data-id="${docId}"]`);
                if (row) {
                    row.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    const orig = row.style.backgroundColor;
                    row.style.transition = 'background-color 0.6s';
                    row.style.backgroundColor = '#fff3cd'; // light highlight
                    setTimeout(() => { row.style.backgroundColor = orig || ''; }, 1600);
                }
            }, 250);
        };
        setTimeout(tryFocus, 300);
    }

    openQuickAddReminder(editId = null) {
        const r = editId ? (this.getReminders()||[]).find(x=>x.id===editId) : null;
        const modal = this.ensureModal('quickAddReminderModal');
        modal.querySelector('.modal-header h3').innerHTML = `<i class="fas ${r?'fa-edit':'fa-plus'}"></i> ${r?'Cập nhật':'Thêm'} nhắc việc`;
        modal.querySelector('.modal-body').innerHTML = `
            <div class="form-grid">
                <div class="full"><label>Tiêu đề</label><input id="qa_title" value="${this.escapeAttr(r?.title||'')}" /></div>
                <div><label>Ưu tiên</label>
                    <select id="qa_priority">
                        <option value="high" ${r?.priority==='high'?'selected':''}>Cao</option>
                        <option value="medium" ${!r || r?.priority==='medium'?'selected':''}>Trung bình</option>
                        <option value="low" ${r?.priority==='low'?'selected':''}>Thấp</option>
                    </select>
                </div>
                <div><label>Tiến độ (%)</label><input type="number" id="qa_progress" min="0" max="100" value="${this.escapeAttr(r?.progress ?? 0)}" /></div>
                <div><label>Hạn</label><input type="datetime-local" id="qa_deadline" value="${this.escapeAttr(this.toLocalInputValue(r?.deadline))}" /></div>
                <div><label>Lặp lại</label>
                    <select id="qa_repeat">
                        <option value="none" ${!r || r?.repeat==='none'?'selected':''}>Không</option>
                        <option value="daily" ${r?.repeat==='daily'?'selected':''}>Hằng ngày</option>
                        <option value="weekly" ${r?.repeat==='weekly'?'selected':''}>Hằng tuần</option>
                        <option value="monthly" ${r?.repeat==='monthly'?'selected':''}>Hằng tháng</option>
                    </select>
                </div>
                <div class="full"><label>Mô tả</label><textarea id="qa_desc" rows="3">${this.escapeHtml(r?.description||'')}</textarea></div>
                <div class="full"><label>Người thực hiện (phân tách dấu phẩy)</label><input id="qa_assignees" value="${this.escapeAttr((r?.assignees||[]).join(', '))}" /></div>
            </div>
        `;
        modal.querySelector('.modal-footer').innerHTML = `
            <button class="btn" onclick="dashboardManager.closeModal('quickAddReminderModal')">Hủy</button>
            <button class="btn btn-primary" id="qa_save">${r?'Cập nhật':'Lưu'}</button>
        `;
        this.showModal(modal);
        modal.querySelector('#qa_save').addEventListener('click', () => {
            const payload = {
                title: document.getElementById('qa_title').value.trim(),
                description: document.getElementById('qa_desc').value.trim(),
                priority: document.getElementById('qa_priority').value,
                progress: Number(document.getElementById('qa_progress').value || 0),
                deadline: this.fromLocalInputValue(document.getElementById('qa_deadline').value),
                repeat: document.getElementById('qa_repeat').value,
                assignees: document.getElementById('qa_assignees').value.split(',').map(s=>s.trim()).filter(Boolean)
            };
            if (!payload.title) { alert('Vui lòng nhập tiêu đề'); return; }
            if (editId) window.storageManager?.updateReminder?.(editId, payload);
            else window.storageManager?.addReminder?.(payload);
            this.closeModal('quickAddReminderModal');
            this.renderReminders();
            this.maybeScheduleNotification(payload);
        });
    }

    // Notifications placeholder (email/push integration hooks)
    maybeScheduleNotification(reminder) {
        // Hook for future: integrate with EmailJS/Push API. For now, console log.
        console.log('Reminder saved. Integrate notifications here:', reminder);
    }

    // Modal helpers
    ensureModal(id) {
        let wrap = document.getElementById(id);
        if (wrap) return wrap;
        const backdrop = document.createElement('div');
        backdrop.id = id;
        backdrop.className = 'modal-backdrop';
        backdrop.innerHTML = `
            <div class="modal" role="dialog" aria-modal="true">
                <div class="modal-header"><h3>Modal</h3><button class="btn" onclick="dashboardManager.closeModal('${id}')"><i class="fas fa-times"></i></button></div>
                <div class="modal-body"></div>
                <div class="modal-footer"></div>
            </div>
        `;
        document.body.appendChild(backdrop);
        return backdrop;
    }

    showModal(el) { el.classList.add('show'); }
    closeModal(id) { document.getElementById(id)?.classList.remove('show'); }

    // Utils
    escapeHtml(s='') { return String(s).replace(/[&<>"']/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[m])); }
    escapeAttr(s='') { return this.escapeHtml(s); }
    escapeDate(iso) { try { if (!iso) return '—'; const d = new Date(iso); if (isNaN(d)) return '—'; return d.toLocaleDateString('vi-VN'); } catch { return '—'; } }
    formatDateShort(iso) { if (!iso) return '—'; const d = new Date(iso); return d.toLocaleDateString('vi-VN'); }
    formatDateTimeLocal(iso) { if (!iso) return ''; const d = new Date(iso); return d.toLocaleString('vi-VN'); }
    toLocalInputValue(iso) { if (!iso) return ''; const d = new Date(iso); const pad=n=>String(n).padStart(2,'0'); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; }
    fromLocalInputValue(val) { if (!val) return null; try { return new Date(val).toISOString(); } catch { return null; } }

    getRecentActivities() {
        return [
            {
                id: 1,
                title: 'Văn bản mới',
                description: 'Thêm văn bản "Thông báo học phí" vào hệ thống',
                time: '2 giờ trước',
                type: 'primary',
                icon: 'file-plus'
            },
            {
                id: 2,
                title: 'Cập nhật lịch',
                description: 'Cập nhật lịch giảng dạy tuần 2 tháng 8',
                time: '4 giờ trước',
                type: 'success',
                icon: 'calendar-check'
            },
            {
                id: 3,
                title: 'Thêm tài sản',
                description: 'Thêm máy tính Dell OptiPlex vào danh sách',
                time: '1 ngày trước',
                type: 'warning',
                icon: 'laptop'
            }
        ];
    }

    startAutoRefresh() {
        // Tự động refresh dữ liệu mỗi 5 phút
        setInterval(() => {
            if (this.currentModule === 'dashboard') {
                this.renderDashboard();
            }
        }, 300000); // 5 minutes
    }

    showError(message) {
        const container = this.getContentContainer();
        if (container) {
            container.innerHTML = `
                <div class="error-container">
                    <div class="error-icon">
                        <i class="fas fa-exclamation-triangle"></i>
                    </div>
                    <h3>Có lỗi xảy ra</h3>
                    <p>${message}</p>
                    <button class="btn btn-primary" onclick="location.reload()">
                        Tải lại trang
                    </button>
                </div>
            `;
        }
    }

    destroy() {
        // Cleanup when navigating away
        if (this.refreshInterval) {
            clearInterval(this.refreshInterval);
        }
    }
        };
        global.DashboardManager = DashboardManager;
    }

    // Global helper retained for compatibility
    global.addReminder = function(){
        if(global.dashboardManager) global.dashboardManager.openQuickAddReminder();
    };

    // Singleton instantiate (idempotent)
    function ensureInstance(){
        if(!global.dashboardManager){
            try {
                global.dashboardManager = new global.DashboardManager();
            } catch(e){
                console.error('[DashboardCore] Failed to init DashboardManager', e);
            }
        }
        return global.dashboardManager;
    }
    if(document.readyState === 'loading'){
        document.addEventListener('DOMContentLoaded', function(){
            if (document.querySelector('.dashboard-container')) ensureInstance();
            global.__DASHBOARD_READY = true;
        });
    } else {
        if (document.querySelector('.dashboard-container')) ensureInstance();
        global.__DASHBOARD_READY = true;
    }
})(window);
