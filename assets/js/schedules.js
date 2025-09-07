/**
 * Schedule Management Module - Database API Version
 * Khoa An ninh điều tra - Quản lý công việc
 */

if (typeof ScheduleManager === 'undefined') {
class ScheduleManager {
    constructor() {
        this.schedules = [];
        this.currentDate = new Date();
    // Load persisted current week date if available
    const savedDate = (()=>{ try { return localStorage.getItem('schedulesCurrentDate'); } catch { return null; } })();
    this.currentDate = savedDate ? new Date(savedDate) : new Date();
        this.currentTab = 'work';
    // Version (sync with app-version.json). Used for cache-busting deterministic query param.
    this.APP_VERSION = '2025-08-24.1';
    // Guards to prevent duplicate React app mounting
    this._combinedMountInProgress = false;
    this._combinedMounted = false;
        this.apiBase = '/project/modules/schedule';
        this.isLoading = false;
        window._scheduleManager = this;
        this.loadSchedulesFromAPI();
        this.setupEventListeners?.();
        this.wireImportPreviewModal?.();
    }

    async loadSchedulesFromAPI() {
        if (this.isLoading) return;

        this.isLoading = true;
        try {
            const startDate = new Date(this.currentDate);
            startDate.setDate(startDate.getDate() - startDate.getDay()); // Start of week
            const endDate = new Date(startDate);
            endDate.setDate(endDate.getDate() + 6); // End of week

            const response = await fetch(`${this.apiBase}/get.php?start=${startDate.toISOString().split('T')[0]}&end=${endDate.toISOString().split('T')[0]}`);
            const result = await response.json();

            if (result.success) {
                this.schedules = result.data;
                console.log('[Schedules] Loaded schedules from database:', this.schedules.length, 'records');
                this.render();
            } else {
                throw new Error(result.error || 'Failed to load schedules');
            }
        } catch (error) {
            console.error('[Schedules] Error loading schedules:', error);
            // Fallback to local data if API fails
            Promise.resolve(this.hydrateFromIndexedDB?.()).finally(() => this.render());
        } finally {
            this.isLoading = false;
        }
    }

    render() {
        const container = document.getElementById('schedules');
        if (!container) return;
        container.innerHTML = `
    <div class="schedule-tabs">
            <button class="tab-btn${this.currentTab === 'teaching' ? ' active' : ''}" id="tab-teaching"><span>📚</span> Lịch giảng</button>
            <button class="tab-btn${this.currentTab === 'work' ? ' active' : ''}" id="tab-work"><span>🗓️</span> Lịch công tác khác</button>
            <button class="tab-btn${this.currentTab === 'combined' ? ' active' : ''}" id="tab-combined"><span>📅</span> Lịch tổng</button>
        </div>
        <div id="tab-content">
            ${this.currentTab === 'teaching' ? this.renderTeachingSchedule() : this.currentTab === 'work' ? this.renderWorkSchedule() : this.renderCombinedSchedule()}
        </div>`;
        document.getElementById('tab-teaching')?.addEventListener('click', () => { this.currentTab='teaching'; this.render(); });
        document.getElementById('tab-work')?.addEventListener('click', () => { this.currentTab='work'; this.render(); });
        document.getElementById('tab-combined')?.addEventListener('click', () => { 
            this.currentTab='combined'; 
            this.render(); 
            // Mount the new React-based combined schedule
            this._mountCombinedScheduleApp();
        });
        document.getElementById('manualadd-teaching-btn')?.addEventListener('click', showTeachingManualAddModal);
        document.getElementById('quickadd-teaching-btn')?.addEventListener('click', showTeachingQuickAddModal);
        this._bindWorkToolbar();
        // Auto-mount combined schedule if on combined tab
    if(this.currentTab==='combined') this._mountCombinedScheduleApp();
    }

    // Compute current week label like “Tuần 34 • 18–24/08/2025”
    getWeekInfo() {
        const d = new Date(this.currentDate);
        const day = d.getDay();
        const diffToMon = (day === 0 ? -6 : 1 - day);
        const monday = new Date(d); monday.setDate(d.getDate() + diffToMon);
        const sunday = new Date(monday); sunday.setDate(monday.getDate() + 6);
        const weekNumber = this._calcISOWeek(d);
        const fmt = (dt) => dt.toLocaleDateString('vi-VN', { day:'2-digit', month:'2-digit' });
        const label = `Tuần ${weekNumber} • ${fmt(monday)}–${fmt(sunday)}/${sunday.getFullYear()}`;
        return { weekNumber, label, monday, sunday };
    }

    _calcISOWeek(date) {
        const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
        const dayNum = tmp.getUTCDay() || 7; tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
        const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(),0,1));
        return Math.ceil((((tmp - yearStart) / 86400000) + 1)/7);
    }

    _bindWorkToolbar() {
        // Week navigation
        document.getElementById('wkPrev')?.addEventListener('click', () => { this.currentDate = new Date(this.currentDate.getTime() - 7*86400000); this._saveWeekDate(); this.render(); });
        document.getElementById('wkNext')?.addEventListener('click', () => { this.currentDate = new Date(this.currentDate.getTime() + 7*86400000); this._saveWeekDate(); this.render(); });
        document.getElementById('wkToday')?.addEventListener('click', () => { this.currentDate = new Date(); this._saveWeekDate(); this.render(); });
        // IO dropdown
        // Import/Export functionality
        document.getElementById('sched-io-toggle')?.addEventListener('click', () => { document.getElementById('sched-io-menu')?.classList.toggle('open'); });
        document.getElementById('ioImport')?.addEventListener('click', () => document.getElementById('schedule-upload')?.click());
        document.getElementById('ioExcel')?.addEventListener('click', () => this.exportToExcel());
        document.getElementById('ioPdf')?.addEventListener('click', () => this.exportToPdf());
        document.getElementById('schedule-upload')?.addEventListener('change', (e) => this.handleFileImport(e));
        document.getElementById('ioImport')?.addEventListener('click', () => { document.getElementById('schedule-upload')?.click(); });
        // Quick search
        document.getElementById('workQuickSearch')?.addEventListener('input', (e) => { this._workQuery = e.target.value || ''; this.render(); });
        // View toggle buttons
        document.getElementById('workListBtn')?.addEventListener('click', ()=>{ this._workView='list'; this._saveWorkPrefs(); this.render();});
        document.getElementById('workCalBtn')?.addEventListener('click', ()=>{ this._workView='calendar'; this._saveWorkPrefs(); this.render();});
        // Legacy filters (if still present somewhere)
        document.getElementById('workOnlyMine')?.addEventListener('change', (e)=>{ this._workOnlyMine = !!e.target.checked; this._saveWorkPrefs(); this.render();});
        document.getElementById('workTypeFilter')?.addEventListener('change', (e)=>{ this._workType = String(e.target.value||'all'); this._saveWorkPrefs(); this.render();});
        // Chip filters
        document.querySelectorAll('.chip-filter[data-type]')?.forEach(btn => { btn.addEventListener('click', () => { this._workType = btn.getAttribute('data-type') || 'all'; this._saveWorkPrefs(); this.render(); }); });
        const mineChip = document.getElementById('chipMine');
        mineChip?.addEventListener('click', () => { this._workOnlyMine = !this._workOnlyMine; this._saveWorkPrefs(); this.render(); });
        // Quick add and regular add buttons
        document.getElementById('btnQuickAddWork')?.addEventListener('click', () => this.openQuickAddWorkModal());
        document.getElementById('btnAddWork')?.addEventListener('click', () => this.openAddWorkModal());
        document.getElementById('btnAddWorkEmpty')?.addEventListener('click', () => this.openAddWorkModal());
    }

    // Final modern implementation of work schedule renderer
    renderWorkSchedule() {
        this._ensureWorkPrefs?.();
        const allRows = JSON.parse(localStorage.getItem('workSchedules') || '[]').map((r,i)=>({ ...r, _idx:i }));
        const me = (getCurrentUser && getCurrentUser()) || {};
        const onlyMine = this._workOnlyMine && me?.username;
        const q = (this._workQuery||'').toLowerCase();
        const filtered = allRows.filter(r=>{ if(!q) return true; return [r.ngayThu,r.noiDung,r.thoiGian||r.time,r.diaDiem||r.diadiem||r.location,r.nguoiThucHien||r.participants,r.chuTri||r.chiDao].join(' ').toLowerCase().includes(q); })
            .filter(r => !onlyMine || String(r.nguoiThucHien||'').toLowerCase().includes(String(me.username||'').toLowerCase()));
        const typed = filtered.filter(r=> (this._workType==='all') || ((r.loai && ['hop','congtac','khac'].includes(r.loai))? r.loai : this._inferWorkCategory(r))===this._workType);
        const esc = (s='')=>String(s).replace(/</g,'&lt;').replace(/>/g,'&gt;');
        const conflictSet = this._findWorkConflicts?.(typed) || new Set();
        const week = this.getWeekInfo();
        const tbody = typed.length ? typed.map((r,idx)=>{
            const tg=r.thoiGian||r.time||''; const dd=r.diaDiem||r.diadiem||r.location||''; const tp=r.thanhPhan||r.participants||r.nguoiThucHien||''; const ct=r.chuTri||r.chiDao||'';
            const cat=(r.loai && ['hop','congtac','khac'].includes(r.loai))?r.loai:this._inferWorkCategory(r); const warn=conflictSet.has(r._idx); const catLabel=cat==='hop'?'Họp':cat==='congtac'?'Công tác':'Khác';
            return `<tr class="wk-row ${idx%2?'alt':''}" title="${warn?'Khả năng trùng lịch (thời gian/địa điểm hoặc chủ trì)':''}">`+
                `<td class="c-center"><span class="day-badge" title="${esc(r.ngayThu||'')}">${esc(r.ngayThu||'')}</span></td>`+
                `<td class="c-left" title="${esc(r.noiDung||'')}"><span class="cat-badge cat-${cat}" title="${catLabel}">${catLabel}</span> <span class="work-title-text">${esc(r.noiDung||'')}</span>${warn?'<span class=\"warn\" style=\"color:#b91c1c;margin-left:6px\" title=\"Xung đột\">⚠</span>':''}</td>`+
                `<td class="c-center" title="${esc(tg)}">${esc(tg)}</td>`+
                `<td class="c-center" title="${esc(dd)}">${dd?`<span class=\"loc-text\">${esc(dd)}</span>`:''}</td>`+
                `<td class="c-center" title="${esc(ct)}">${esc(ct)}</td>`+
                `<td class="c-left" title="${esc(tp)}">${esc(tp)}</td>`+
                `<td class="c-center"><button class="more-btn" aria-label="Thêm thư mời hoặc phân việc">⋮</button></td>`+
                `</tr>`; }).join('') : `<tr><td colspan="7" class="empty-cell">
                    <div class="empty-state-container" aria-live="polite" aria-label="Trạng thái trống lịch công tác" ondragover="event.preventDefault();this.classList.add('drag');" ondragleave="this.classList.remove('drag');" ondrop="event.preventDefault();this.classList.remove('drag');document.getElementById('schedule-upload')?.click();">
                        <div class="empty-illustration">
                            <svg width="84" height="84" viewBox="0 0 84 84" fill="none" role="img" aria-hidden="true">
                                <rect x="8" y="14" width="68" height="60" rx="14" fill="url(#gradCard)" stroke="#e2e8f0" stroke-width="2" />
                                <path d="M26 6v16M58 6v16" stroke="#2563eb" stroke-width="4" stroke-linecap="round"/>
                                <rect x="22" y="34" width="10" height="10" rx="3" fill="#2563eb" opacity=".15"/>
                                <rect x="38" y="34" width="10" height="10" rx="3" fill="#2563eb" opacity=".15"/>
                                <rect x="54" y="34" width="10" height="10" rx="3" fill="#2563eb" opacity=".15"/>
                                <rect x="22" y="50" width="10" height="10" rx="3" fill="#2563eb" opacity=".15"/>
                                <rect x="38" y="50" width="10" height="10" rx="3" fill="#2563eb" opacity=".25"/>
                                <rect x="54" y="50" width="10" height="10" rx="3" fill="#2563eb" opacity=".15"/>
                                <defs>
                                    <linearGradient id="gradCard" x1="8" y1="14" x2="76" y2="74" gradientUnits="userSpaceOnUse">
                                        <stop stop-color="#ffffff"/>
                                        <stop offset="1" stop-color="#f1f5f9"/>
                                    </linearGradient>
                                </defs>
                            </svg>
                            <div class="plus-floating" aria-hidden="true">+</div>
                        </div>
                        <h3 class="empty-state-title">Chưa có lịch công tác nào</h3>
                        <p class="empty-state-subtitle">Kéo thả file Excel/CSV vào đây hoặc sử dụng các nút bên dưới để bắt đầu xây dựng lịch làm việc.</p>
                        <div class="empty-state-actions">
                            <label for="schedule-upload" class="btn-import" tabindex="0">
                                <span class="btn-icon"><i class="fas fa-file-import"></i></span>
                                <span>Nhập Excel/CSV</span>
                            </label>
                            <button type="button" class="btn-secondary" id="btnAddWorkEmpty">
                                <span class="btn-icon"><i class="fas fa-plus"></i></span>
                                <span>Thêm lịch thủ công</span>
                            </button>
                        </div>
                        <div class="empty-hint">Hỗ trợ định dạng: .csv, .xlsx. Dữ liệu được lưu cục bộ (Local Storage).</div>
                    </div>
                </td></tr>`;
        const viewToggle = `<div class=\"segmented view-toggle\"><button id=\"workListBtn\" class=\"seg-btn${(this._workView||'list')==='list'?' active':''}\" title=\"Danh sách\"><i class=\"fas fa-list\"></i></button><button id=\"workCalBtn\" class=\"seg-btn${(this._workView||'list')==='calendar'?' active':''}\" title=\"Lịch tuần\"><i class=\"fas fa-calendar-week\"></i></button></div>`;
        const chip = (type,label)=>`<button class=\"chip chip-filter${this._workType===type?' active':''}\" data-type=\"${type}\" aria-pressed=\"${this._workType===type}\" title=\"${label}\">${label}</button>`;
        const chipsHtml = `${chip('all','Tất cả')}${chip('hop','Họp')}${chip('congtac','Công tác')}${chip('khac','Khác')}<button id=\"chipMine\" class=\"chip chip-mine${onlyMine?' active':''}\" aria-pressed=\"${onlyMine?'true':'false'}\" title=\"Chỉ mục của tôi\">👤 Của tôi</button>`;
        const legend = `<div class=\"legend-inline\"><span><span class=\"legend-sq cat-hop\"></span> Họp</span><span><span class=\"legend-sq cat-congtac\"></span> Công tác</span><span><span class=\"legend-sq cat-khac\"></span> Khác</span></div>`;
        const ioDropdown = `<div class=\"dropdown\" id=\"sched-io\"><button class=\"btn small\" id=\"sched-io-toggle\">Nhập/Xuất ▾</button><div class=\"menu\" id=\"sched-io-menu\"><button class=\"menu-item\" id=\"ioImport\">📥 Nhập Excel/CSV</button><button class=\"menu-item\" id=\"ioExcel\">📊 Xuất Excel</button><button class=\"menu-item\" id=\"ioPdf\">📑 Xuất PDF</button></div></div>`;
        const actions = `<div class=\"sub-actions\">${viewToggle}${ioDropdown}<input type=\"file\" id=\"schedule-upload\" accept=\".csv,.xlsx,.xls\" style=\"display:none;\"><button class=\"btn small\" id=\"btnQuickAddWork\" title=\"Nhập nhanh\">⚡</button><button class=\"btn primary small\" id=\"btnAddWork\" title=\"Thêm lịch\">+ Thêm</button></div>`;
        const subHeader = `<div class=\"work-subheader\"><div class=\"sub-row top\"><div class=\"week-nav\" role=\"group\" aria-label=\"Điều hướng tuần\"><button class=\"btn light small\" id=\"wkPrev\" aria-label=\"Tuần trước\">‹</button><div class=\"week-label\">${week.label}</div><button class=\"btn light small\" id=\"wkNext\" aria-label=\"Tuần sau\">›</button><button class=\"btn light small\" id=\"wkToday\" aria-label=\"Hôm nay\">Hôm nay</button></div><div class=\"filter-chips\" role=\"toolbar\" aria-label=\"Bộ lọc loại & thuộc tính\">${chipsHtml}</div>${actions}</div><div class=\"sub-row bottom\"><div class=\"search-wrap\"><input type=\"search\" placeholder=\"Tìm nhanh nội dung, địa điểm, người...\" id=\"workQuickSearch\" value=\"${esc(this._workQuery||'')}\" aria-label=\"Tìm kiếm nhanh lịch công tác\" /></div>${legend}</div></div>`;
        if ((this._workView||'list')==='calendar') {
            return `<div class=\"work-schedule-section\" style=\"margin-top:30px;\">${subHeader}<div class=\"calendar-wrap\">${this._renderWorkCalendar?.(typed)||''}</div>${this._renderWorkAnalytics?.(typed)||''}</div>`;
        }
    // Table view with injected container for dynamic row action menu
    setTimeout(()=>this._wireRowActionMenus?.(),0);
    return `<div class=\"work-schedule-section\" style=\"margin-top:30px;\">${subHeader}<div class=\"table-wrapper\"><table class=\"work-schedule-table modern-schedule\"><thead><tr><th style=\"width:110px;\">Thứ, ngày</th><th>Nội dung</th><th style=\"width:110px;\">Thời gian</th><th style=\"width:160px;\">Địa điểm</th><th style=\"width:150px;\">Chủ trì/Chỉ đạo</th><th style=\"width:220px;\">Thành phần</th><th style=\"width:80px;\">Thư mời</th></tr></thead><tbody>${tbody}</tbody></table></div></div>`;
    }

    openQuickAddWorkModal() {
        let modal = document.getElementById('quickadd-work-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'quickadd-work-modal';
            modal.className = 'modal';
            modal.innerHTML = `
                <div class="modal-content modern-modal" style="max-width:420px;">
                    <span class="close" id="close-quickadd-work">&times;</span>
                    <h2 style="margin-bottom:12px;">Nhập nhanh lịch công tác</h2>
                    <form id="quickadd-work-form" style="display:flex;flex-direction:column;gap:10px;">
                        <input name="ngayThu" placeholder="Thứ, ngày" required style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;" />
                        <input name="noiDung" placeholder="Nội dung công việc" required style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;" />
                        <div style="display:flex;gap:8px;">
                            <input name="timeStart" type="time" placeholder="Bắt đầu" style="flex:1;padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;">
                            <input name="timeEnd" type="time" placeholder="Kết thúc" style="flex:1;padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;">
                        </div>
                        <input name="location" placeholder="Địa điểm" style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;" />
                        <select name="loai" style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;">
                            <option value="hop">Họp</option>
                            <option value="congtac">Công tác</option>
                            <option value="khac">Khác</option>
                        </select>
                        <input name="chuTri" placeholder="Chủ trì/Chỉ đạo" style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;" />
                        <input name="nguoiThucHien" placeholder="Thành phần tham dự/Người thực hiện" style="padding:8px 12px;border:1px solid #cbd5e1;border-radius:8px;" />
                        <div style="display:flex;gap:8px;margin-top:6px;">
                            <button type="submit" class="btn primary" style="flex:1;">Lưu</button>
                            <button type="button" class="btn" id="quickadd-work-cancel" style="flex:1;">Hủy</button>
                        </div>
                    </form>
                </div>`;
            document.body.appendChild(modal);
        }
        modal.style.display = 'flex';
        modal.style.alignItems = 'center';
        modal.style.justifyContent = 'center';
        modal.style.position = 'fixed';
        modal.style.top = '0';
        modal.style.left = '0';
        modal.style.width = '100%';
        modal.style.height = '100%';
        modal.style.zIndex = '9999';
        modal.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
        document.body.style.overflow = 'hidden'; // Prevent background scroll
        document.getElementById('close-quickadd-work').onclick = () => { 
            modal.style.display = 'none'; 
            document.body.style.overflow = '';
        };
        document.getElementById('quickadd-work-cancel').onclick = () => { 
            modal.style.display = 'none'; 
            document.body.style.overflow = '';
        };
        modal.onclick = (e) => { 
            if (e.target === modal) {
                modal.style.display = 'none'; 
                document.body.style.overflow = '';
            }
        };
        const form = document.getElementById('quickadd-work-form');
        form.onsubmit = (e) => {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(form));
            if (!data.ngayThu || !data.noiDung) { alert('Vui lòng nhập đầy đủ Thứ/ngày và Nội dung.'); return; }
            const arr = JSON.parse(localStorage.getItem('workSchedules') || '[]');
            const thoiGian = data.timeStart && data.timeEnd ? `${data.timeStart}–${data.timeEnd}` : (data.time||'');
            const item = { ...data, thoiGian, diaDiem: data.location, chuTri: data.chuTri };
            arr.push(item);
            localStorage.setItem('workSchedules', JSON.stringify(arr));
            // Create a reminder and schedule a local notification
            this._createReminderForWork(item);
            modal.style.display = 'none';
            this.render();
        };
    }

    /**
     * Wire the contextual popup menu for each work schedule row (Thư mời / actions)
     * Ensures menu appears above the table (uses high z-index & row-relative positioning)
     */
    _wireRowActionMenus(){
    if(this._rowMenuWired) return; // prevent duplicate bindings after re-renders
    const table = document.querySelector('.work-schedule-table');
        if(!table) return;
        // Reuse single floating menu element appended to body for isolation from overflow
        let menu = document.getElementById('work-row-action-menu');
        if(!menu){
            menu = document.createElement('div');
            menu.id = 'work-row-action-menu';
            menu.className = 'row-action-menu';
            menu.setAttribute('role','menu');
            menu.style.cssText = 'position: fixed !important; z-index: 2147483647 !important; pointer-events: auto !important;';
            menu.innerHTML = `
                <button type="button" data-act="invite" role="menuitem"><i class="fas fa-envelope"></i> Tạo thư mời</button>
                <button type="button" data-act="assign" role="menuitem"><i class="fas fa-user-plus"></i> Phân việc</button>
                <button type="button" data-act="edit" role="menuitem"><i class="fas fa-edit"></i> Sửa</button>
                <button type="button" data-act="delete" class="danger" role="menuitem"><i class="fas fa-trash"></i> Xóa</button>
            `;
            document.body.appendChild(menu);
            // Debug: ensure it's at the very end of body
            console.log('Menu z-index:', getComputedStyle(menu).zIndex);
            console.log('Menu position:', getComputedStyle(menu).position);
        }
        const closeMenu = ()=>{ menu.classList.remove('open'); menu.style.display='none'; currentBtn?.setAttribute('aria-expanded','false'); currentBtn=null; };
        let currentBtn = null;
        // Close on outside click / escape
    document.addEventListener('click', (e)=>{ if(menu.classList.contains('open')){ if(!menu.contains(e.target) && !currentBtn?.contains(e.target)){ closeMenu(); } } });
        document.addEventListener('keydown', (e)=>{ if(e.key==='Escape' && menu.classList.contains('open')) closeMenu(); });
        // Delegate button clicks
        const positionMenuForBtn = (btn)=>{
            const rect = btn.getBoundingClientRect();
            const menuRect = menu.getBoundingClientRect();
            let top = window.scrollY + rect.bottom + 4;
            let left = window.scrollX + rect.right - menuRect.width;
            // Clamp within viewport with small margin
            const margin = 8;
            const vw = window.scrollX + document.documentElement.clientWidth;
            const vh = window.scrollY + document.documentElement.clientHeight;
            if(left < window.scrollX + margin) left = window.scrollX + margin;
            if(top + menuRect.height + margin > vh) { // flip upward if not enough space
                top = window.scrollY + rect.top - menuRect.height - 6;
            }
            if(top < window.scrollY + margin) top = window.scrollY + margin;
            menu.style.top = top + 'px';
            menu.style.left = left + 'px';
        };
        table.querySelectorAll('button.more-btn').forEach(btn=>{
            btn.setAttribute('aria-haspopup','true');
            btn.setAttribute('aria-expanded','false');
            btn.addEventListener('click',(e)=>{
                e.stopPropagation();
                if(currentBtn===btn && menu.classList.contains('open')){ closeMenu(); return; }
                currentBtn = btn;
                // Show then measure for accurate positioning
                menu.style.display='block';
                menu.style.opacity='0';
                menu.style.zIndex = '2147483647'; // force highest z-index
                menu.style.position = 'fixed'; // force fixed positioning
                positionMenuForBtn(btn);
                // force reflow before adding open for animation
                void menu.offsetHeight;
                menu.classList.add('open');
                menu.style.opacity='1';
                btn.setAttribute('aria-expanded','true');
                
                // Debug visibility
                console.log('Menu visible:', menu.offsetHeight > 0, menu.offsetWidth > 0);
                console.log('Menu computed style:', {
                    display: getComputedStyle(menu).display,
                    zIndex: getComputedStyle(menu).zIndex,
                    position: getComputedStyle(menu).position,
                    opacity: getComputedStyle(menu).opacity
                });
            });
        });
        // Reposition on scroll/resize if still open
        const reposition = ()=>{ if(menu.classList.contains('open') && currentBtn){ positionMenuForBtn(currentBtn); } };
        window.addEventListener('scroll', reposition, true);
        window.addEventListener('resize', reposition);
        // Handle menu actions (basic stubs – extend later)
        menu.addEventListener('click',(e)=>{
            const actBtn = e.target.closest('button[data-act]');
            if(!actBtn) return;
            const action = actBtn.getAttribute('data-act');
            closeMenu();
            if(action==='delete'){
                // Could implement row-specific deletion; for now show placeholder
                this.showNotification?.('Tính năng xóa sẽ được bổ sung','info');
            } else if(action==='edit') {
                this.showNotification?.('Tính năng sửa sẽ được bổ sung','info');
            } else if(action==='invite') {
                this.showNotification?.('Tính năng tạo thư mời sẽ được bổ sung','info');
            } else if(action==='assign') {
                this.showNotification?.('Tính năng phân việc sẽ được bổ sung','info');
            }
        });
    this._rowMenuWired = true;
    }

    openAddWorkModal() {
        let modal = document.getElementById('add-work-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'add-work-modal';
            modal.className = 'modal';
            modal.innerHTML = `
                <div class="modal-content modern-modal" style="max-width:600px;">
                    <div class="modal-header">
                        <h3 style="margin:0;color:#1e293b;display:flex;align-items:center;gap:8px;">
                            <i class="fas fa-calendar-plus" style="color:#2563eb;"></i>
                            Thêm lịch công tác mới
                        </h3>
                        <button type="button" id="close-add-work" class="close-btn" aria-label="Đóng">&times;</button>
                    </div>
                    <div class="modal-body" style="max-height:500px;overflow-y:auto;">
                        <form id="add-work-form" style="display:grid;gap:16px;">
                            <div class="form-group">
                                <label for="work-date">Thứ, ngày <span style="color:#dc2626;">*</span></label>
                                <input type="text" id="work-date" required placeholder="VD: Thứ 2, 26/08/2024" style="width:100%;padding:10px;border:1px solid #d1d5db;border-radius:8px;">
                            </div>
                            <div class="form-group">
                                <label for="work-content">Nội dung <span style="color:#dc2626;">*</span></label>
                                <textarea id="work-content" required placeholder="Mô tả chi tiết nội dung công tác..." rows="3" style="width:100%;padding:10px;border:1px solid #d1d5db;border-radius:8px;resize:vertical;"></textarea>
                            </div>
                            <div class="form-group">
                                <label for="work-time">Thời gian</label>
                                <input type="text" id="work-time" placeholder="VD: 8:00-10:00, Cả ngày" style="width:100%;padding:10px;border:1px solid #d1d5db;border-radius:8px;">
                            </div>
                            <div class="form-group">
                                <label for="work-location">Địa điểm</label>
                                <input type="text" id="work-location" placeholder="VD: Phòng họp A, Hội trường..." style="width:100%;padding:10px;border:1px solid #d1d5db;border-radius:8px;">
                            </div>
                            <div class="form-group">
                                <label for="work-host">Chủ trì/Chỉ đạo</label>
                                <input type="text" id="work-host" placeholder="VD: Ban giám hiệu, Phòng đào tạo..." style="width:100%;padding:10px;border:1px solid #d1d5db;border-radius:8px;">
                            </div>
                            <div class="form-group">
                                <label for="work-participants">Thành phần</label>
                                <textarea id="work-participants" placeholder="Danh sách người tham gia..." rows="2" style="width:100%;padding:10px;border:1px solid #d1d5db;border-radius:8px;resize:vertical;"></textarea>
                            </div>
                            <div class="form-group">
                                <label for="work-category">Loại công tác</label>
                                <select id="work-category" style="width:100%;padding:10px;border:1px solid #d1d5db;border-radius:8px;">
                                    <option value="hop">Họp</option>
                                    <option value="congtac">Công tác</option>
                                    <option value="khac">Khác</option>
                                </select>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" id="add-work-cancel" class="btn secondary">Hủy</button>
                        <button type="button" id="add-work-save" class="btn primary">
                            <i class="fas fa-save"></i> Lưu lịch
                        </button>
                    </div>
                </div>
            `;
            document.body.appendChild(modal);
        }
        modal.style.display = 'flex';
        modal.style.alignItems = 'center';
        modal.style.justifyContent = 'center';
        modal.style.position = 'fixed';
        modal.style.top = '0';
        modal.style.left = '0';
        modal.style.width = '100%';
        modal.style.height = '100%';
        modal.style.zIndex = '9999';
        modal.style.backgroundColor = 'rgba(0, 0, 0, 0.5)';
        document.body.style.overflow = 'hidden'; // Prevent background scroll
        document.getElementById('close-add-work').onclick = () => { 
            modal.style.display = 'none'; 
            document.body.style.overflow = '';
            this.clearAddWorkForm(); 
        };
        document.getElementById('add-work-cancel').onclick = () => { 
            modal.style.display = 'none'; 
            document.body.style.overflow = '';
            this.clearAddWorkForm(); 
        };
        document.getElementById('add-work-save').onclick = () => this.saveNewWorkSchedule();
        modal.onclick = (e) => { 
            if (e.target === modal) { 
                modal.style.display = 'none'; 
                document.body.style.overflow = '';
                this.clearAddWorkForm(); 
            } 
        };
        // Focus on first input
        setTimeout(() => document.getElementById('work-date')?.focus(), 100);
    }

    clearAddWorkForm() {
        document.getElementById('add-work-form')?.reset();
    }

    saveNewWorkSchedule() {
        const workData = {
            id: 'work_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
            ngayThu: document.getElementById('work-date').value.trim(),
            noiDung: document.getElementById('work-content').value.trim(),
            thoiGian: document.getElementById('work-time').value.trim(),
            diaDiem: document.getElementById('work-location').value.trim(),
            chuTri: document.getElementById('work-host').value.trim(),
            thanhPhan: document.getElementById('work-participants').value.trim(),
            loai: document.getElementById('work-category').value || 'hop',
            createdAt: new Date().toISOString(),
            createdBy: (getCurrentUser && getCurrentUser()?.username) || 'user'
        };

        // Validate required fields
        if (!workData.ngayThu || !workData.noiDung) {
            alert('Vui lòng điền đầy đủ thông tin bắt buộc (Thứ ngày và Nội dung)');
            return;
        }

        // Save to localStorage
        const existingSchedules = JSON.parse(localStorage.getItem('workSchedules') || '[]');
        existingSchedules.push(workData);
        localStorage.setItem('workSchedules', JSON.stringify(existingSchedules));

        // Close modal and refresh
        const modal = document.getElementById('add-work-modal');
        modal.style.display = 'none';
        document.body.style.overflow = '';
        this.clearAddWorkForm();
        this.render();
        
        // Show success message
        this.showSuccessMessage?.('Đã thêm lịch công tác thành công!') || alert('Đã thêm lịch công tác thành công!');
    }

    handleFileImport(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                if (file.name.endsWith('.csv')) {
                    this.importFromCSV(e.target.result);
                } else if (file.name.endsWith('.xlsx') || file.name.endsWith('.xls')) {
                    this.importFromExcel(e.target.result);
                }
            } catch (error) {
                alert('Lỗi khi đọc file: ' + error.message);
            }
        };
        
        if (file.name.endsWith('.csv')) {
            reader.readAsText(file);
        } else {
            reader.readAsArrayBuffer(file);
        }
    }

    importFromCSV(csvText) {
        const lines = csvText.split('\n').filter(line => line.trim());
        const headers = lines[0].split(',').map(h => h.trim());
        const data = [];

        for (let i = 1; i < lines.length; i++) {
            const values = lines[i].split(',').map(v => v.trim());
            if (values.length >= 2) {
                const item = {
                    id: 'import_' + Date.now() + '_' + i,
                    ngayThu: values[0] || '',
                    noiDung: values[1] || '',
                    thoiGian: values[2] || '',
                    diaDiem: values[3] || '',
                    chuTri: values[4] || '',
                    thanhPhan: values[5] || '',
                    loai: values[6] || 'hop',
                    createdAt: new Date().toISOString(),
                    createdBy: 'import'
                };
                data.push(item);
            }
        }

        this.saveImportedData(data);
    }

    importFromExcel(arrayBuffer) {
        // Placeholder for Excel import - requires xlsx library
        alert('Tính năng nhập Excel đang được phát triển. Vui lòng sử dụng file CSV.');
    }

    saveImportedData(data) {
        const existingSchedules = JSON.parse(localStorage.getItem('workSchedules') || '[]');
        const newSchedules = [...existingSchedules, ...data];
        localStorage.setItem('workSchedules', JSON.stringify(newSchedules));
        this.render();
        alert(`Đã nhập thành công ${data.length} lịch công tác!`);
    }

    exportToExcel() {
        const data = JSON.parse(localStorage.getItem('workSchedules') || '[]');
        if (data.length === 0) {
            alert('Không có dữ liệu để xuất!');
            return;
        }

        // Create CSV format for Excel compatibility
        const headers = ['Thứ/Ngày', 'Nội dung', 'Thời gian', 'Địa điểm', 'Chủ trì/Chỉ đạo', 'Thành phần', 'Loại'];
        const csvContent = [
            headers.join(','),
            ...data.map(item => [
                item.ngayThu || '',
                `"${(item.noiDung || '').replace(/"/g, '""')}"`,
                item.thoiGian || '',
                item.diaDiem || '',
                item.chuTri || '',
                `"${(item.thanhPhan || '').replace(/"/g, '""')}"`,
                item.loai || 'hop'
            ].join(','))
        ].join('\n');

        this.downloadFile(csvContent, 'lich-cong-tac.csv', 'text/csv;charset=utf-8;');
    }

    exportToPdf() {
        alert('Tính năng xuất PDF đang được phát triển.');
    }

    downloadFile(content, filename, contentType) {
        const blob = new Blob(['\ufeff' + content], { type: contentType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
    }
    
    // --- Combined (Teaching + Work) React FullCalendar integration ---
    // Collect events, ensure bundle script loaded, then mount (script tags in innerHTML won't execute reliably)
    _collectCombinedEvents(){
        const teachingRaw = JSON.parse(localStorage.getItem('teachingSchedules')||'[]');
        const workRaw = JSON.parse(localStorage.getItem('workSchedules')||'[]');
        const toISO = (dateStr, timeStr) => {
            if(!dateStr) return null;
            const cleaned = String(dateStr).replace(/Th(ứ|u)\s*\d?/i,'').trim();
            const parts = cleaned.match(/(\d{1,2})[\/-](\d{1,2})[\/-]?(\d{2,4})?/);
            if(!parts) return null; 
            const d=parts[1].padStart(2,'0');
            const m=parts[2].padStart(2,'0');
            const y=parts[3]? (parts[3].length===2?('20'+parts[3]):parts[3]) : new Date().getFullYear();
            const base = `${y}-${m}-${d}`;
            if(!timeStr) return base;
            const tFirst = String(timeStr).split(/[–-]/)[0].trim();
            if(/^\d{1,2}:\d{2}$/.test(tFirst)) return base+'T'+tFirst+':00';
            return base;
        };
        const calcEnd = (startTime, timeStr, periods) => {
            if (!startTime || !timeStr) return null;
            const timeRange = String(timeStr).match(/(\d{1,2}:\d{2})[–-](\d{1,2}:\d{2})/);
            if (timeRange) {
                const [,, endTime] = timeRange;
                return startTime.replace(/T\d{2}:\d{2}/, `T${endTime}`);
            }
            if (periods && typeof periods === 'number') {
                const start = new Date(startTime);
                start.setMinutes(start.getMinutes() + (periods * 45));
                return start.toISOString().slice(0, 19);
            }
            const start = new Date(startTime);
            start.setHours(start.getHours() + 2);
            return start.toISOString().slice(0, 19);
        };
        const teaching = teachingRaw.map(t=>{
            const startTime = toISO(t.ngay||t.date, t.gio||t.timeStart||t.thoiGian||t.time);
            return {
                id: t.id || 'teach_'+Math.random().toString(36).slice(2),
                type:'teaching',
                title: `${t.monHoc||t.subject||t.title||'Bài giảng'}${t.lop? ' - '+t.lop: ''}`,
                start: startTime,
                end: calcEnd(startTime, t.gio||t.timeStart||t.thoiGian||t.time, t.soTiet||t.periods),
                extendedProps:{
                    subject:t.monHoc||t.subject,
                    class:t.lop||t.class,
                    lecturer:t.giangVien||t.lecturer,
                    location:t.phong||t.location,
                    periods:t.soTiet||t.periods,
                    lesson:t.baiHoc||t.lesson
                }
            };
        }).filter(e=>e.start);
        const work = workRaw.map(w=>{
            const startTime = toISO(w.ngayThu||w.date||w.ngay, w.thoiGian||w.time);
            return {
                id: w.id || 'work_'+Math.random().toString(36).slice(2),
                type:'work',
                title: w.noiDung || w.title || 'Công tác',
                start: startTime,
                end: calcEnd(startTime, w.thoiGian||w.time, null),
                extendedProps:{
                    workType:w.loai||w.workType||'Họp',
                    location:w.diaDiem||w.location,
                    chair:w.chuTri||w.chair,
                    participants:w.thanhPhan||w.participants
                }
            };
        }).filter(e=>e.start);
        return [...teaching, ...work];
    }

    // Mount the new React-based Combined Schedule App
    _mountCombinedScheduleApp() {
        const el = document.getElementById('combinedScheduleRoot');
        if (!el) {
            console.warn('[CombinedSchedule] Element combinedScheduleRoot not found');
            return;
        }

        if (this._combinedMounted) {
            // Already mounted – ensure container still holds content
            return;
        }
        if (this._combinedMountInProgress) {
            return; // Avoid race
        }
        this._combinedMountInProgress = true;

        console.log('[CombinedSchedule] Mounting React app...');
        
        // Ensure React and ReactDOM are available
        if (!window.React || !window.ReactDOM) {
            el.innerHTML = `
                <div style="text-align: center; padding: 40px; color: #dc2626;">
                    <div style="font-size: 18px; margin-bottom: 8px;">⚠ Thiếu thư viện React</div>
                    <div style="font-size: 14px;">Vui lòng kiểm tra cấu hình hệ thống</div>
                </div>`;
            return;
        }

        try {
            this._ensureCombinedScheduleBundle(() => {
                if (window.CombinedScheduleApp && window.mountCombinedScheduleApp) {
                    window.mountCombinedScheduleApp(el);
                    this._combinedMounted = true;
                    console.log('[CombinedSchedule] React app mounted successfully');
                } else {
                    console.error('[CombinedSchedule] CombinedScheduleApp component not found');
                    el.innerHTML = `
                        <div style="text-align: center; padding: 40px; color: #dc2626;">
                            <div style="font-size: 18px; margin-bottom: 8px;">Lỗi tải component</div>
                            <div style="font-size: 14px;">Không thể tải giao diện lịch tổng</div>
                        </div>`;
                }
                this._combinedMountInProgress = false;
            });
        } catch (error) {
            console.error('[CombinedSchedule] Mount error:', error);
            el.innerHTML = `
                <div style="text-align: center; padding: 40px; color: #dc2626;">
                    <div style="font-size: 18px; margin-bottom: 8px;">Lỗi khởi tạo</div>
                    <div style="font-size: 14px;">${error.message || 'Lỗi không xác định'}</div>
                </div>`;
            this._combinedMountInProgress = false;
        }
    }

    _ensureCombinedScheduleBundle(callback) {
        const scriptId = 'combinedScheduleBundleScript';
        
        if (window.CombinedScheduleApp) {
            callback();
            return;
        }
        this._loadScheduleBundle(scriptId, callback);
    }

    _loadScheduleBundle(scriptId, callback) {
        if (!document.getElementById(scriptId)) {
            const script = document.createElement('script');
            script.id = scriptId;
            // Embedded bundle (includes React) with deterministic version param for cache control
            const v = this.APP_VERSION || 'dev';
            script.src = `/assets/js/combined-schedule-embedded.js?v=${encodeURIComponent(v)}`;
            script.defer = true;
            script.onload = () => {
                console.log('[CombinedSchedule] Embedded bundle loaded', script.src);
                callback();
            };
            script.onerror = () => {
                console.error('[CombinedSchedule] Failed to load embedded bundle:', script.src);
                this._combinedMountInProgress = false;
                callback();
            };
            document.head.appendChild(script);
        } else {
            // Poll for component availability
            const poll = () => {
                if (window.CombinedScheduleApp) {
                    callback();
                } else {
                    setTimeout(poll, 100);
                }
            };
            poll();
        }
    }

    _waitForReact(callback) {
        let attempts = 0;
        const maxAttempts = 50; // 5 seconds max
        
        const checkReact = () => {
            attempts++;
            if (window.React && window.ReactDOM && window.React.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED) {
                console.log('[CombinedSchedule] React is ready');
                callback();
            } else if (attempts < maxAttempts) {
                setTimeout(checkReact, 100);
            } else {
                console.error('[CombinedSchedule] React not ready after', maxAttempts * 100, 'ms');
                callback();
            }
        };
        
        checkReact();
    }

    // Legacy combined calendar methods (kept for compatibility)
    _ensureCombinedBundle(cb){
        const scriptId='combinedCalendarBundleScript';
        if(window.mountCombinedCalendar){ cb(); return; }
        // Provide jsxRuntime shim if externalized module not loaded
        if(!window.jsxRuntime && window.React){
            window.jsxRuntime = {
                Fragment: window.React.Fragment,
                jsx: function(type, props){ return window.React.createElement(type, props, props && props.children); },
                jsxs: function(type, props){ return window.React.createElement(type, props, props && props.children); }
            };
        }
        if(!document.getElementById(scriptId)){
            const s=document.createElement('script');
            s.id=scriptId; s.src='../dist/combined-calendar.js'; s.defer=true;
            s.onload=()=>{ setTimeout(cb,0); };
            document.head.appendChild(s);
        } else {
            // Poll until mount function available
            const poll=()=>{ if(window.mountCombinedCalendar){ cb(); } else { setTimeout(poll,80); } };
            poll();
        }
    }

    _mountCombinedReactCalendar(){
        const el=document.getElementById('combinedCalendarRoot');
        if(!el) return; // not visible
        const events=this._collectCombinedEvents();
        el.setAttribute('data-loaded','1');
        this._ensureCombinedBundle(()=>{
            if(window.mountCombinedCalendar){
                window.mountCombinedCalendar(el, events);
            } else {
                el.innerHTML='<div style="padding:24px;text-align:center;color:#dc2626">Không tải được lịch (thiếu bundle)</div>';
            }
        });
    }

    renderCombinedSchedule(){
        // Return the new React-based combined schedule interface
        return `
        <div id="combined-schedule-container" style="padding: 20px;">
            <div id="combinedScheduleRoot" style="min-height: 600px;">
                <div style="display: flex; justify-content: center; align-items: center; height: 400px; color: #64748b;">
                    <div style="text-align: center;">
                        <div style="font-size: 18px; margin-bottom: 8px;">Đang tải giao diện lịch tổng...</div>
                        <div style="font-size: 14px; color: #94a3b8;">Vui lòng đợi trong giây lát</div>
                    </div>
                </div>
            </div>
        </div>`;
    }

    _renderCombinedCalendar(items){
        const week = this.getWeekInfo();
        const days = Array.from({length:7}).map((_,i)=>{
            const d = new Date(week.monday); d.setDate(week.monday.getDate()+i);
            return d;
        });
        // Bucketize items into 7 days
        const buckets = Array.from({length:7}).map(()=>[]);
        items.forEach(it=>{
            const explicit = this._parseDateFromLabel(it.dateLabel);
            let dayIdx = -1;
            if (explicit) {
                // if within current week
                const start = new Date(week.monday); start.setHours(0,0,0,0);
                const end = new Date(week.sunday); end.setHours(23,59,59,999);
                if (explicit >= start && explicit <= end) {
                    dayIdx = (explicit.getDay()+6)%7; // Monday=0
                }
            }
            if (dayIdx === -1) {
                const dow = this._dowFromLabel(it.dateLabel); // 0..6 Monday=0
                if (dow !== -1) dayIdx = dow;
            }
            if (dayIdx === -1) return; // skip if cannot place
            buckets[dayIdx].push(it);
        });
        // order within day by time
        const timeWeight = (t='')=>{
            const s = String(t).toLowerCase();
            if (/sáng|morning|am/.test(s)) return 9;
            if (/chiều|afternoon|pm/.test(s)) return 15;
            const m = s.match(/(\d{1,2}):(\d{2})/);
            if (m) return Number(m[1]);
            return 12;
        };
        buckets.forEach(list=>list.sort((a,b)=> timeWeight(a.time)-timeWeight(b.time)));

        const header = `
            <div style="display:flex;align-items:center;gap:8px;margin:8px 0 12px;">
                <div class="week-nav" role="group" aria-label="Điều hướng tuần">
                    <button class="btn light" id="cmbPrev">‹</button>
                    <div class="week-label">${week.label}</div>
                    <button class="btn light" id="cmbNext">›</button>
                    <button class="btn light" id="cmbToday">Hôm nay</button>
                </div>
            </div>`;

        const esc = (s='') => String(s).replace(/</g,'&lt;').replace(/>/g,'&gt;');
        const dayCol = (d,i)=>{
            const isToday = this._isSameDay(d, new Date());
            const label = `${['T2','T3','T4','T5','T6','T7','CN'][i]} ${('0'+d.getDate()).slice(-2)}/${('0'+(d.getMonth()+1)).slice(-2)}`;
            const cards = buckets[i].map(it=>`
                <div class="cb-card" data-open="${it.type}:${it.id}" style="background:#fff;border:1px solid #e2e8f0;border-radius:10px;padding:8px 10px;margin:6px 0;box-shadow:0 1px 4px rgba(2,6,23,.06);cursor:pointer;">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                        <span class="chip ${it.type==='teaching'?'chip--teaching':'chip--work'}" style="font-size:12px;">${it.type==='teaching'?'Giảng':'Công tác'}</span>
                        <span style="color:#475569;font-size:12px;">${esc(it.time||'')}</span>
                    </div>
                    <div style="font-weight:700;color:#0f172a;margin-top:4px;">${esc(it.title)}</div>
                    <div style="color:#475569;font-size:12px;margin-top:2px;">${esc(it.location||'')}${it.person?` · ${esc(it.person)}`:''}</div>
                </div>
            `).join('') || '<div style="color:#94a3b8;text-align:center;margin:8px 0;">—</div>';
            return `<div class="cb-day" style="background:${isToday?'#f0f9ff':'#f8fafc'};border:1px solid #e2e8f0;border-radius:12px;padding:8px;min-height:140px;">
                <div style="font-weight:700;color:#1e293b;margin-bottom:6px;display:flex;justify-content:space-between;">
                    <span>${label}</span>
                </div>
                <div>${cards}</div>
            </div>`;
        };

        const grid = `<div class="cb-grid" style="display:grid;grid-template-columns:repeat(7,1fr);gap:10px;">${days.map(dayCol).join('')}</div>`;
        // Attach nav events after render
        setTimeout(()=>{
            document.getElementById('cmbPrev')?.addEventListener('click', ()=>{ this.currentDate = new Date(this.currentDate.getTime()-7*86400000); this._saveWeekDate(); this.render(); });
            document.getElementById('cmbNext')?.addEventListener('click', ()=>{ this.currentDate = new Date(this.currentDate.getTime()+7*86400000); this._saveWeekDate(); this.render(); });
            document.getElementById('cmbToday')?.addEventListener('click', ()=>{ this.currentDate = new Date(); this._saveWeekDate(); this.render(); });
            document.querySelectorAll('.cb-card[data-open]')?.forEach(card=> card.addEventListener('click', ()=>{
                const [type,id] = (card.getAttribute('data-open')||'').split(':'); this.openCombinedItem(type,id);
            }));
        },0);
        return header + grid;
    }

    _renderWorkCalendar(items){
        const week = this.getWeekInfo();
        const days = Array.from({length:7}).map((_,i)=>{ const d = new Date(week.monday); d.setDate(week.monday.getDate()+i); return d; });
        // Bucketize
        const buckets = Array.from({length:7}).map(()=>[]);
        items.forEach(it=>{
            const dow = this._dowFromLabel(it.ngayThu || it.ngay || '');
            if (dow>=0) buckets[dow].push(it);
        });
        const esc = (s='')=> String(s).replace(/</g,'&lt;').replace(/>/g,'&gt;');
        const card = (it)=>{
            const cat = (it.loai && ['hop','congtac','khac'].includes(it.loai)) ? it.loai : this._inferWorkCategory(it);
            const color = cat==='hop'?'#2563eb':cat==='congtac'?'#10b981':'#f59e0b';
            return `<div class="cb-card work" draggable="true" data-widx="${it._idx}" style="background:#fff;border:1px solid #e2e8f0;border-left:4px solid ${color};border-radius:10px;padding:8px 10px;margin:6px 0;box-shadow:0 1px 4px rgba(2,6,23,.06);">
                <div style="display:flex;justify-content:space-between;gap:6px;color:#475569;font-size:12px;">
                    <span>${esc(it.thoiGian||it.time||'')}</span>
                    <span>${esc(it.diaDiem||it.diadiem||it.location||'')}</span>
                </div>
                <div style="font-weight:700;color:#0f172a;margin-top:4px;">${esc(it.noiDung||'')}</div>
                <div style="color:#475569;font-size:12px;margin-top:2px;">${esc(it.chuTri||it.chiDao||'')}${(it.nguoiThucHien||it.participants)?` · ${esc(it.nguoiThucHien||it.participants)}`:''}</div>
            </div>`;
        };
        const dayCol = (d,i)=>{
            const isToday = this._isSameDay(d, new Date());
            const label = `${['T2','T3','T4','T5','T6','T7','CN'][i]} ${('0'+d.getDate()).slice(-2)}/${('0'+(d.getMonth()+1)).slice(-2)}`;
            const list = buckets[i].map(card).join('') || '<div style="color:#94a3b8;text-align:center;margin:8px 0;">—</div>';
            return `<div class="cb-day work-drop" data-day="${i}" style="background:${isToday?'#f0f9ff':'#f8fafc'};border:1px solid #e2e8f0;border-radius:12px;padding:8px;min-height:140px;">
                <div style="font-weight:700;color:#1e293b;margin-bottom:6px;display:flex;justify-content:space-between;">
                    <span>${label}</span>
                </div>
                <div class="work-col">${list}</div>
            </div>`;
        };
        const grid = `<div class="cb-grid" style="display:grid;grid-template-columns:repeat(7,1fr);gap:10px;">${days.map(dayCol).join('')}</div>`;
        setTimeout(()=>{
            // Drag & drop handlers
            let draggingIdx = null;
            document.querySelectorAll('.cb-card.work').forEach(el=>{
                el.addEventListener('dragstart', (e)=>{ draggingIdx = Number(el.getAttribute('data-widx')); e.dataTransfer.effectAllowed='move'; });
            });
            document.querySelectorAll('.work-drop').forEach(col=>{
                col.addEventListener('dragover', (e)=>{ e.preventDefault(); col.style.outline='2px dashed #60a5fa'; });
                col.addEventListener('dragleave', ()=>{ col.style.outline=''; });
                col.addEventListener('drop', ()=>{
                    col.style.outline='';
                    if (draggingIdx===null) return;
                    const day = Number(col.getAttribute('data-day'));
                    const arr = JSON.parse(localStorage.getItem('workSchedules')||'[]');
                    const item = arr[draggingIdx];
                    if (item){
                        item.ngayThu = ['Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7','CN'][day];
                        localStorage.setItem('workSchedules', JSON.stringify(arr));
                        this.render();
                    }
                    draggingIdx=null;
                });
            });
        },0);
        return grid;
    }

    _inferWorkCategory(r){
        const s = String(r.noiDung||'').toLowerCase();
        if (/họp|hop|hội nghị|hoi nghi/.test(s)) return 'hop';
        if (/công tác|cong tac|đi công tác|di cong tac/.test(s)) return 'congtac';
        return 'khac';
    }

    _renderWorkTitle(text, cat){
        const color = cat==='hop'?'#2563eb':cat==='congtac'?'#10b981':'#f59e0b';
        const label = cat==='hop'?'Họp':cat==='congtac'?'Công tác':'Khác';
        return `<span class="chip" style="background:${color};color:#fff;border-radius:10px;padding:2px 8px;font-size:12px;margin-right:6px;">${label}</span>${text}`;
    }

    _findWorkConflicts(rows){
        const parseRange = (s='')=>{
            const m = String(s).match(/(\d{1,2}):(\d{2})\s?[–-]\s?(\d{1,2}):(\d{2})/);
            if (!m) return null;
            const a = Number(m[1])*60 + Number(m[2]);
            const b = Number(m[3])*60 + Number(m[4]);
            return [Math.min(a,b), Math.max(a,b)];
        };
        const overlaps = (r1,r2)=>{
            if ((r1.ngayThu||'') !== (r2.ngayThu||'')) return false;
            const range1 = parseRange(r1.thoiGian||r1.time||'');
            const range2 = parseRange(r2.thoiGian||r2.time||'');
            if (!range1 || !range2) return false;
            const [s1,e1] = range1, [s2,e2] = range2;
            const timeOverlap = Math.max(s1,s2) < Math.min(e1,e2);
            if (!timeOverlap) return false;
            const samePlace = (String(r1.diaDiem||r1.diadiem||r1.location||'').trim().toLowerCase() === String(r2.diaDiem||r2.diadiem||r2.location||'').trim().toLowerCase());
            const sameHost = (String(r1.chuTri||r1.chiDao||'').trim().toLowerCase() === String(r2.chuTri||r2.chiDao||'').trim().toLowerCase());
            return (samePlace && !!(r1.diaDiem||r1.diadiem||r1.location) && !!(r2.diaDiem||r2.diadiem||r2.location)) || (sameHost && !!(r1.chuTri||r1.chiDao) && !!(r2.chuTri||r2.chiDao));
        };
        const res = new Set();
        for (let i=0;i<rows.length;i++){
            for (let j=i+1;j<rows.length;j++){
                if (overlaps(rows[i], rows[j])){
                    if (typeof rows[i]._idx==='number') res.add(rows[i]._idx);
                    if (typeof rows[j]._idx==='number') res.add(rows[j]._idx);
                }
            }
        }
        return res;
    }

    _ensureWorkPrefs(){
        try{
            const raw = localStorage.getItem('workPrefs');
            if (raw && !this._workPrefsLoaded){
                const s = JSON.parse(raw);
                if (s){
                    this._workView = s.view || 'list';
                    this._workOnlyMine = !!s.onlyMine;
                    this._workType = s.type || 'all';
                }
                this._workPrefsLoaded = true;
            }
        }catch{}
        if (!this._workView) this._workView = 'list';
        if (!this._workType) this._workType = 'all';
    }

    _saveWorkPrefs(){
        const s = { view: this._workView||'list', onlyMine: !!this._workOnlyMine, type: this._workType||'all' };
        try{ localStorage.setItem('workPrefs', JSON.stringify(s)); }catch{}
    }

    exportWorkToExcel(){
        const rows = JSON.parse(localStorage.getItem('workSchedules')||'[]');
        const aoa = [['Ngày/Thứ','Nội dung công việc','Thời gian','Địa điểm','Chủ trì/Chỉ đạo','Thành phần tham dự']].concat(
            rows.map(r=>[r.ngayThu||'', r.noiDung||'', r.thoiGian||r.time||'', r.diaDiem||r.diadiem||r.location||'', r.chuTri||r.chiDao||'', r.nguoiThucHien||r.participants||''])
        );
        if (window.XLSX){
            const ws = XLSX.utils.aoa_to_sheet(aoa);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, 'LichCongTac');
            XLSX.writeFile(wb, 'lich_cong_tac.xlsx');
        } else {
            const csv = aoa.map(row => row.map(v => '"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\n');
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'lich_cong_tac.csv'; a.click();
        }
    }

    exportWorkToPdf(){
        const rows = JSON.parse(localStorage.getItem('workSchedules')||'[]');
        const esc = (s='')=> String(s).replace(/</g,'&lt;').replace(/>/g,'&gt;');
        const html = `<!doctype html><html><head><meta charset="utf-8"><title>Lịch công tác khác</title>
            <style>body{font-family:Arial,Helvetica,sans-serif;padding:24px;} table{width:100%;border-collapse:collapse;} th,td{border:1px solid #e5e7eb;padding:6px;font-size:12px;} th{background:#f3f4f6;text-align:left;} h1{font-size:18px;margin:0 0 12px;}</style>
        </head><body><h1>Lịch công tác khác - ${this.getWeekInfo().label}</h1><table><thead><tr><th>Ngày/Thứ</th><th>Nội dung</th><th>Thời gian</th><th>Địa điểm</th><th>Chủ trì</th><th>Thành phần</th></tr></thead><tbody>
        ${rows.map(r=>`<tr><td>${esc(r.ngayThu||'')}</td><td>${esc(r.noiDung||'')}</td><td>${esc(r.thoiGian||r.time||'')}</td><td>${esc(r.diaDiem||r.diadiem||r.location||'')}</td><td>${esc(r.chuTri||r.chiDao||'')}</td><td>${esc(r.nguoiThucHien||r.participants||'')}</td></tr>`).join('')}
        </tbody></table><script>window.print()</script></body></html>`;
        const w = window.open('about:blank','_blank'); if (w){ w.document.write(html); w.document.close(); }
    }

    _renderWorkAnalytics(items){
        const counts = items.reduce((m, it)=>{ const cat = (it.loai && ['hop','congtac','khac'].includes(it.loai)) ? it.loai : this._inferWorkCategory(it); m[cat]=(m[cat]||0)+1; return m; }, {});
        const total = (counts.hop||0)+(counts.congtac||0)+(counts.khac||0);
        const canvasId = 'work-analytics-' + Math.random().toString(36).slice(2,8);
        const panel = `<div class="work-analytics" style="margin-top:14px;display:flex;gap:14px;align-items:center;">
            <div style="min-width:200px;max-width:260px"><canvas id="${canvasId}" height="120"></canvas></div>
            <div style="color:#334155;">
                <div style="font-weight:700;margin-bottom:6px;">Thống kê tuần này (${total} mục)</div>
                <div>Họp: <b>${counts.hop||0}</b></div>
                <div>Công tác: <b>${counts.congtac||0}</b></div>
                <div>Khác: <b>${counts.khac||0}</b></div>
            </div>
        </div>`;
        setTimeout(()=>{
            if (window.Chart && document.getElementById(canvasId)){
                try{
                    const ctx = document.getElementById(canvasId).getContext('2d');
                    new Chart(ctx, { type:'doughnut', data:{
                        labels:['Họp','Công tác','Khác'],
                        datasets:[{ data:[counts.hop||0, counts.congtac||0, counts.khac||0], backgroundColor:['#2563eb','#10b981','#f59e0b'] }]
                    }, options:{ plugins:{ legend:{ position:'bottom' } } } });
                }catch(e){ console.warn('Chart render failed', e); }
            }
        },0);
        return panel;
    }

    _createReminderForWork(item){
        try{
            const title = `[Lịch] ${item.noiDung||'Công tác'}`;
            const deadline = this._inferDeadlineFromDayAndTime(item.ngayThu, item.thoiGian);
            const assignees = (item.nguoiThucHien||'').split(',').map(s=>s.trim()).filter(Boolean);
            const payload = { title, status:'not_started', priority:'medium', progress:0, assignees, deadline };
            if (window.storageManager?.addReminder){ window.storageManager.addReminder(payload); }
            this._scheduleLocalNotification(title, deadline);
        }catch(e){ console.warn('create reminder failed', e); }
    }

    _inferDeadlineFromDayAndTime(ngayThu, thoiGian){
        const { monday } = this.getWeekInfo();
        const map = { 'thứ2':0,'thứ 2':0,'t2':0,'thứ3':1,'thứ 3':1,'t3':1,'thứ4':2,'thứ 4':2,'t4':2,'thứ5':3,'thứ 5':3,'t5':3,'thứ6':4,'thứ 6':4,'t6':4,'thứ7':5,'thứ 7':5,'t7':5,'cn':6,'chủ nhật':6 };
        const key = String(ngayThu||'').toLowerCase().replace(/\s+/g,'');
        const idx = map[key];
        const d = new Date(monday);
        if (typeof idx==='number'){ d.setDate(monday.getDate()+idx); }
        const m = String(thoiGian||'').match(/(\d{1,2}):(\d{2})/);
        if (m){ d.setHours(Number(m[1]), Number(m[2]), 0, 0); }
        return d.toISOString();
    }

    _scheduleLocalNotification(title, iso){
        try{
            if (!('Notification' in window)) return;
            const fire = ()=> new Notification(title, { body:'Sắp đến lịch công tác', silent:false });
            const ms = new Date(iso).getTime() - Date.now() - 10*60*1000;
            if (Notification.permission === 'granted'){
                if (ms>0) setTimeout(fire, Math.min(ms, 2147483647));
            } else if (Notification.permission !== 'denied'){
                Notification.requestPermission().then(p=>{ if (p==='granted' && ms>0) setTimeout(fire, Math.min(ms, 2147483647)); });
            }
        }catch(e){ /* ignore */ }
    }

    _parseDateFromLabel(str=''){
        // Accept dd/mm(/yyyy) or dd-mm(-yyyy)
        const m = String(str).match(/(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?/);
        if (!m) return null;
        const d = Number(m[1]);
        const mo = Number(m[2]);
        const y = m[3] ? Number(m[3].length===2 ? ('20'+m[3]) : m[3]) : new Date().getFullYear();
        const dt = new Date(y, mo-1, d);
        return isNaN(dt.getTime()) ? null : dt;
    }

    _dowFromLabel(str=''){
        const s = String(str).toLowerCase();
        if (/thứ\s*2|t2|monday/.test(s)) return 0;
        if (/thứ\s*3|t3|tuesday/.test(s)) return 1;
        if (/thứ\s*4|t4|wednesday/.test(s)) return 2;
        if (/thứ\s*5|t5|thursday/.test(s)) return 3;
        if (/thứ\s*6|t6|friday/.test(s)) return 4;
        if (/thứ\s*7|t7|saturday/.test(s)) return 5;
        if (/cn|chủ nhật|chu nhat|sunday/.test(s)) return 6;
        return -1;
    }

    _isSameDay(a,b){
        return a.getFullYear()===b.getFullYear() && a.getMonth()===b.getMonth() && a.getDate()===b.getDate();
    }

    _saveWeekDate(){
        try { localStorage.setItem('schedulesCurrentDate', this.currentDate.toISOString()); } catch {}
    }

    _ensureCombinedPrefs(){
        try {
            const raw = localStorage.getItem('schedulesCombinedPrefs');
            if (raw && !this._combinedPrefsLoaded) {
                const s = JSON.parse(raw);
                if (s) {
                    if (typeof s.view === 'string') this._combinedView = s.view;
                    if (typeof s.query === 'string') this._combinedQuery = s.query;
                    if (typeof s.showTeach === 'boolean') this._combinedShowTeach = s.showTeach;
                    if (typeof s.showWork === 'boolean') this._combinedShowWork = s.showWork;
                    if (typeof s.density === 'string') this._combinedDensity = s.density;
                }
                this._combinedPrefsLoaded = true;
            }
        } catch {}
        if (!this._combinedView) this._combinedView = 'list';
        if (typeof this._combinedShowTeach === 'undefined') this._combinedShowTeach = true;
        if (typeof this._combinedShowWork === 'undefined') this._combinedShowWork = true;
        if (!this._combinedDensity) this._combinedDensity = 'comfortable';
    }

    _saveCombinedPrefs(){
        const data = {
            view: this._combinedView || 'list',
            showTeach: this._combinedShowTeach !== false,
            showWork: this._combinedShowWork !== false,
            query: this._combinedQuery || '',
            density: this._combinedDensity || 'comfortable'
        };
        try { localStorage.setItem('schedulesCombinedPrefs', JSON.stringify(data)); } catch {}
    }

    _dayWeight(label='') {
        const l = String(label).toLowerCase();
        if (/cn|chủ nhật|chu nhat/.test(l)) return 7;
        const m = l.match(/thứ\s*(\d)/);
        if (m) return Number(m[1]) - 1; // 0..6
        return 8;
    }

    openCombinedItem(type, id) {
        if (type === 'teaching') {
            this.currentTab = 'teaching';
            this.render();
            setTimeout(()=>{
                const row = document.getElementById(`teach-row-${id}`);
                if (row) { row.scrollIntoView({behavior:'smooth',block:'center'}); row.style.outline='2px solid #60a5fa'; setTimeout(()=> row.style.outline='', 1500); }
            }, 200);
        } else {
            // Work: just switch for now
            this.currentTab = 'work';
            this.render();
        }
    }

    // Mặc định tab đầu tiên là lịch công tác
    currentTab = 'work';

    renderTeachingSchedule() {
        // Ensure every teaching row has a stable ID before rendering
        this.ensureTeachingIds();
        return `
        <div class="teaching-schedule-section" style="margin-top:30px;">
            <div class="teaching-title" style="display:flex;align-items:center;margin-bottom:24px;">
                <span style="font-size:28px;font-weight:700;font-family:system-ui,sans-serif;color:#1e293b;margin-right:12px;">
                    <i class="fas fa-graduation-cap" style="color:#3b82f6;margin-right:10px;font-size:26px;"></i> 
                    Lịch giảng
                </span>
            </div>
            
            <!-- Modern Toolbar Design -->
            <div class="modern-toolbar" style="
                background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
                border: 1px solid #e2e8f0;
                border-radius: 20px;
                padding: 24px 28px;
                margin-bottom: 24px;
                box-shadow: 0 4px 16px rgba(0,0,0,0.06);
                position: relative;
                overflow: hidden;
            ">
                <!-- Gradient accent line -->
                <div style="
                    position: absolute;
                    top: 0;
                    left: 0;
                    right: 0;
                    height: 4px;
                    background: linear-gradient(90deg, #3b82f6, #1e40af, #7c3aed);
                    border-radius: 20px 20px 0 0;
                "></div>
                
                <!-- Row: Search + Actions -->
                <div class="toolbar-row" style="display:flex;align-items:center;justify-content:space-between;gap:20px;margin-bottom:20px;flex-wrap:wrap;">
                    <div class="search-section" style="flex:1;min-width:260px;max-width:640px;">
                        <div class="search-box" style="position:relative;width:100%;">
                            <div style="position:absolute;left:18px;top:50%;transform:translateY(-50%);color:#64748b;font-size:16px;">
                                <i class="fas fa-search"></i>
                            </div>
                            <input type="text" class="schedule-search" placeholder="Tìm kiếm học phần, giảng viên, lớp..." style="border-radius:16px;padding:12px 18px 12px 48px;border:2px solid #e2e8f0;background:#fff;font-size:15px;width:100%;font-family:system-ui,sans-serif;font-weight:400;transition:all 0.3s ease;box-shadow:0 2px 8px rgba(0,0,0,0.04);" onfocus="this.style.borderColor='#3b82f6'; this.style.boxShadow='0 0 0 3px rgba(59,130,246,0.06), 0 6px 18px rgba(59,130,246,0.08)';" onblur="this.style.borderColor='#e2e8f0'; this.style.boxShadow='0 2px 8px rgba(0,0,0,0.04)';">
                        </div>
                    </div>

                    <div style="flex:0 0 auto;">
                        <div class="action-buttons" style="display:flex;align-items:center;gap:12px;justify-content:flex-end;white-space:nowrap;flex-wrap:nowrap;">
                            <label class="modern-btn import-btn" style="min-width:120px;max-width:180px;cursor:pointer;">
                                <i class="fas fa-file-upload" style="font-size: 14px;"></i>
                                Nhập từ Excel/CSV
                                <input type="file" id="teaching-upload" accept=".csv,.xlsx,.xls" style="display:none;">
                            </label>
                            <button id="manualadd-teaching-btn" class="modern-btn" style="min-width:120px;max-width:180px;cursor:pointer;"><i class="fas fa-edit" style="font-size: 14px;"></i> Nhập thủ công</button>
                            <button id="quickadd-teaching-btn" class="modern-btn" style="min-width:120px;max-width:180px;cursor:pointer;"><i class="fas fa-bolt" style="font-size: 14px;"></i> Nhập nhanh</button>
                            <button class="modern-btn btn-export excel" style="min-width:120px;max-width:180px;cursor:pointer;"><i class="fas fa-file-excel" style="font-size: 14px;"></i> Xuất Excel</button>
                            <button class="modern-btn btn-export pdf" style="min-width:120px;max-width:180px;cursor:pointer;"><i class="fas fa-file-pdf" style="font-size: 14px;"></i> Xuất PDF</button>
                        </div>
                    </div>
                </div>
                
                <!-- Single action button row (duplicate removed) -->
            </div>
            
            <style>
                /* Modern Toolbar Responsive */
                @media (max-width: 1200px) {
                    .action-buttons {
                        gap: 8px !important;
                    }
                    
                    .modern-btn {
                        min-width: 120px !important;
                        padding: 12px 16px !important;
                        font-size: 13px !important;
                    }
                }
                
                @media (max-width: 768px) {
                    .modern-toolbar {
                        padding: 20px 16px !important;
                        border-radius: 16px !important;
                    }
                    
                    .search-section {
                        margin-bottom: 16px !important;
                    }
                    
                    .search-box {
                        max-width: 100% !important;
                    }
                    
                    .search-box input {
                        font-size: 16px !important;
                        padding: 14px 18px 14px 46px !important;
                    }
                    
                    .action-buttons {
                        gap: 8px !important;
                        justify-content: center !important;
                    }
                    
                    .modern-btn {
                        min-width: 110px !important;
                        padding: 12px 14px !important;
                        font-size: 12px !important;
                    }
                    
                    .teaching-title span {
                        font-size: 24px !important;
                    }
                }
                
                @media (max-width: 640px) {
                    .action-buttons {
                        display: grid !important;
                        grid-template-columns: 1fr 1fr !important;
                        gap: 12px !important;
                        width: 100% !important;
                    }
                    
                    .modern-btn {
                        width: 100% !important;
                        min-width: auto !important;
                        justify-content: center !important;
                        padding: 14px 16px !important;
                        font-size: 13px !important;
                    }
                }
                
                @media (max-width: 480px) {
                    .modern-toolbar {
                        padding: 16px 12px !important;
                        margin-bottom: 16px !important;
                    }
                    
                    .search-box input {
                        font-size: 16px !important;
                        padding: 12px 16px 12px 44px !important;
                    }
                    
                    .action-buttons {
                        grid-template-columns: 1fr !important;
                        gap: 10px !important;
                    }
                    
                    .modern-btn {
                        padding: 12px 16px !important;
                        font-size: 14px !important;
                        width: 100% !important;
                    }
                    
                    .teaching-title {
                        margin-bottom: 16px !important;
                    }
                    
                    .teaching-title span {
                        font-size: 20px !important;
                    }
                }

                /* Force horizontal toolbar row on desktop */
                .toolbar-row { width:100%; }
                .search-section { display:flex; align-items:center; }
                .search-section .search-box { width:100%; }
                .search-section .schedule-search { width:100%; }
                @media (min-width: 641px) {
                    .toolbar-row { flex-wrap:nowrap !important; }
                    .action-buttons { flex-wrap:nowrap !important; }
                }
                /* Override global .action-buttons rules when inside modern toolbar */
                .modern-toolbar .action-buttons { flex-wrap: nowrap !important; align-items:center !important; }

                /* Modern pill buttons */
                .modern-btn {
                    display:inline-flex;
                    align-items:center;
                    gap:8px;
                    border-radius:999px;
                    padding:10px 14px;
                    background: linear-gradient(180deg, #ffffff, #f8fafc);
                    border: 1px solid rgba(15,23,42,0.06);
                    color: #0f172a;
                    font-weight:600;
                    box-shadow: 0 2px 6px rgba(2,6,23,0.06);
                    transition: transform .12s ease, box-shadow .12s ease, background .12s ease;
                    cursor:pointer;
                }

                .modern-btn i { color: #065f46; font-size:14px; }

                .modern-btn:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 6px 18px rgba(2,6,23,0.08);
                }

                .modern-btn.import-btn { background: linear-gradient(90deg,#ecfeff,#f0f9ff); border-color: rgba(14,165,233,0.12); }
                .modern-btn.btn-export.excel { background: linear-gradient(90deg,#ecfdf5,#f0fdf4); border-color: rgba(16,185,129,0.08); }
                .modern-btn.btn-export.pdf { background: linear-gradient(90deg,#fff1f2,#fff7f7); border-color: rgba(239,68,68,0.08); }

                /* Subtle shimmer animation */
                .modern-btn::after { content:''; position:absolute; inset:0; border-radius:999px; pointer-events:none; }

                /* Focus styles for accessibility */
                .modern-btn:focus { outline: 3px solid rgba(59,130,246,0.14); outline-offset: 2px; }
                .schedule-search:focus { outline: none; }
                
                /* Table responsive */
                @media (max-width: 768px) {
                    .teaching-schedule-table {
                        font-size: 13px !important;
                    }
                    
                    .teaching-schedule-table th,
                    .teaching-schedule-table td {
                        padding: 8px 4px !important;
                    }
                }
            </style>

            <table class="teaching-schedule-table" style="width:100%;border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,0.04);overflow:hidden;background:#fff;">
                <thead style="background:#f1f5f9;">
                    <tr style="font-weight:700;font-size:15px;color:#1e293b;">
                        <th style="padding:12px 0;text-align:center;width:12%;">Thứ</th>
                        <th style="padding:12px 0;text-align:center;width:12%;">Lớp</th>
                        <th style="padding:12px 0;text-align:left;">Học phần</th>
                        <th style="padding:12px 0;text-align:center;width:12%;">Bài</th>
                        <th style="padding:12px 0;text-align:center;width:10%;">Số tiết</th>
                        <th style="padding:12px 0;text-align:center;width:14%;">Phòng học (HT)</th>
                        <th style="padding:12px 0;text-align:left;width:20%;">Giảng viên (GV)</th>
                        <th style="padding:12px 0;text-align:center;width:10%;">Thao tác</th>
                    </tr>
                </thead>
                <tbody>
                    ${this.getTeachingScheduleRows()}
                </tbody>
            </table>
        </div>
        `;
    }

    getTeachingScheduleRows() {
        const rows = JSON.parse(localStorage.getItem('teachingSchedules') || '[]');
        if (!rows || rows.length === 0) {
            return `
                <tr style="background:#fff;">
                    <td colspan="8" class="empty-cell">
                        <div class="empty-state-container" aria-label="Trạng thái trống lịch giảng dạy" ondragover="event.preventDefault();this.classList.add('drag');" ondragleave="this.classList.remove('drag');" ondrop="event.preventDefault();this.classList.remove('drag');document.getElementById('csv-upload')?.click();">
                            <div class="empty-illustration">
                                <svg width="90" height="90" viewBox="0 0 90 90" fill="none" role="img" aria-hidden="true">
                                    <rect x="10" y="18" width="70" height="56" rx="14" fill="url(#teachGrad)" stroke="#e2e8f0" stroke-width="2" />
                                    <path d="M30 10v18M60 10v18" stroke="#6366f1" stroke-width="4" stroke-linecap="round"/>
                                    <rect x="26" y="42" width="12" height="8" rx="3" fill="#6366f1" opacity=".25"/>
                                    <rect x="42" y="42" width="12" height="8" rx="3" fill="#6366f1" opacity=".15"/>
                                    <rect x="58" y="42" width="12" height="8" rx="3" fill="#6366f1" opacity=".15"/>
                                    <rect x="26" y="54" width="44" height="6" rx="3" fill="#6366f1" opacity=".2"/>
                                    <defs>
                                        <linearGradient id="teachGrad" x1="10" y1="18" x2="80" y2="74" gradientUnits="userSpaceOnUse">
                                            <stop stop-color="#ffffff"/>
                                            <stop offset="1" stop-color="#f1f5f9"/>
                                        </linearGradient>
                                    </defs>
                                </svg>
                                <div class="plus-floating" aria-hidden="true">+</div>
                            </div>
                            <h3 class="empty-state-title">Chưa có lịch giảng dạy nào</h3>
                            <p class="empty-state-subtitle">Kéo thả file Excel/CSV vào đây hoặc thêm mới để nhanh chóng xây dựng thời khóa biểu giảng dạy.</p>
                            <div class="empty-state-actions">
                                <label for="csv-upload" class="btn-import" tabindex="0">
                                    <span class="btn-icon"><i class="fas fa-file-import"></i></span>
                                    <span>Nhập Excel/CSV</span>
                                </label>
                                <button type="button" class="btn-secondary" onclick="ManageSchedules.addTeachingSchedule()">
                                    <span class="btn-icon"><i class="fas fa-plus"></i></span>
                                    <span>Thêm lịch thủ công</span>
                                </button>
                            </div>
                            <div class="empty-hint">Định dạng hỗ trợ: .csv, .xlsx. Dữ liệu chỉ lưu cục bộ.</div>
                        </div>
                    </td>
                </tr>
            `;
        }

        return rows.map((r, idx) => {
            const id = r.id || `teach_${idx}`;
            const phong = r.phonghoc || r.phong || '';
            const sotiet = r.sotiet || r.soTiet || '';
            const editing = this._editTeachId === id;
            const inputStyle = 'padding:6px 8px;border:1px solid #cbd5e1;border-radius:8px;width:100%;font-size:14px;';
            return `
            <tr id="teach-row-${id}" style="background:${idx % 2 === 0 ? '#fff' : '#f8fafc'};">
                <td style="text-align:center;padding:10px 12px;">${editing ? `<input class=\"teach-input\" data-field=\"thu\" value=\"${(r.thu||'').replace(/\"/g,'&quot;')}\" style=\"${inputStyle}\">` : (r.thu || '')}</td>
                <td style="text-align:center;padding:10px 12px;">${editing ? `<input class=\"teach-input\" data-field=\"lop\" value=\"${(r.lop||'').replace(/\"/g,'&quot;')}\" style=\"${inputStyle}\">` : (r.lop || '')}</td>
                <td style="text-align:left;padding:10px 12px;">${editing ? `<input class=\"teach-input\" data-field=\"hocphan\" value=\"${(r.hocphan||'').replace(/\"/g,'&quot;')}\" style=\"${inputStyle}\">` : (r.hocphan || '')}</td>
                <td style="text-align:center;padding:10px 12px;">${editing ? `<input class=\"teach-input\" data-field=\"bai\" value=\"${(r.bai||'').replace(/\"/g,'&quot;')}\" style=\"${inputStyle}\">` : (r.bai || '')}</td>
                <td style="text-align:center;padding:10px 12px;">${editing ? `<input class=\"teach-input\" data-field=\"sotiet\" value=\"${(sotiet||'').toString().replace(/\\"/g,'&quot;')}\" style=\"${inputStyle}\">` : sotiet}</td>
                <td style="text-align:center;padding:10px 12px;">${editing ? `<input class=\"teach-input\" data-field=\"phonghoc\" value=\"${(phong||'').replace(/\"/g,'&quot;')}\" style=\"${inputStyle}\">` : phong}</td>
                <td style="text-align:left;padding:10px 12px;">${editing ? `<input class=\"teach-input\" data-field=\"giangvien\" value=\"${(r.giangvien||'').replace(/\"/g,'&quot;')}\" style=\"${inputStyle}\">` : (r.giangvien || '')}</td>
                <td style="text-align:center;padding:10px 8px;">
                    ${editing
                        ? `<button data-action=\"teach-save\" data-id=\"${id}\" style=\"background:#22c55e;color:#fff;border:none;border-radius:8px;padding:6px 10px;font-weight:600;margin-right:6px\">Lưu</button>
                           <button data-action=\"teach-cancel\" data-id=\"${id}\" style=\"background:#e2e8f0;color:#0f172a;border:none;border-radius:8px;padding:6px 10px;font-weight:600\">Hủy</button>`
                        : `<button data-action=\"teach-edit\" data-id=\"${id}\" title=\"Sửa\" style=\"background:#f1f5f9;border:1px solid #e2e8f0;border-radius:8px;padding:6px 10px;color:#334155;font-weight:600\">✏️ Sửa</button>`}
                </td>
            </tr>`;
        }).join('');
    }
    // Xử lý upload file Excel/CSV, và các nút nhập nhanh/thủ công
    setupEventListeners() {
        // File inputs for both tabs
        document.addEventListener('change', async (e) => {
            const input = e.target;
            if (!(input instanceof HTMLInputElement) || input.type !== 'file') return;
            const file = input.files && input.files[0];
            if (!file) return;
            if (input.id === 'teaching-upload') {
                await this.importFromFile(file, 'teaching');
            }
            if (input.id === 'schedule-upload') {
                await this.importFromFile(file, 'work');
            }
            // reset so selecting same file will trigger change next time
            input.value = '';
        });

        // Inline edit actions for teaching rows
        document.addEventListener('click', async (e) => {
            const btn = e.target.closest('[data-action^="teach-"]');
            if (!btn) return;
            const id = btn.getAttribute('data-id');
            if (btn.dataset.action === 'teach-edit') {
                const rows = JSON.parse(localStorage.getItem('teachingSchedules') || '[]');
                const item = rows.find(r => (r.id || `teach_${rows.indexOf(r)}`) === id) || rows.find(r => r.id === id);
                this._editTeachBackup = item ? JSON.parse(JSON.stringify(item)) : null;
                this._editTeachId = id;
                this.render();
            }
            if (btn.dataset.action === 'teach-cancel') {
                this._editTeachId = null;
                this._editTeachBackup = null;
                this.render();
            }
            if (btn.dataset.action === 'teach-save') {
                try {
                    await this.saveTeachingRow(id);
                    this._editTeachId = null;
                    this._editTeachBackup = null;
                    this.render();
                    this.showNotification('Đã cập nhật lịch giảng.', 'success');
                } catch (err) {
                    alert('Không thể lưu thay đổi: ' + err);
                }
            }
        });

        // Quick add for teaching schedule
        document.getElementById('quickadd-teaching-btn')?.addEventListener('click', () => {
            showTeachingQuickAddModal();
        });
        // Manual add for work schedule
        document.getElementById('manualadd-work-btn')?.addEventListener('click', () => {
            showWorkManualAddModal();
        });
        // Quick add for work schedule
        document.getElementById('quickadd-work-btn')?.addEventListener('click', () => {
            showWorkQuickAddModal();
        });
        // do not close method here; more class methods continue below
    }


    importTeachingCSV(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            // Normalize content (remove BOM, CR) and split lines
            const text = (e.target.result || '').replace(/^\uFEFF/, '').replace(/\r/g, '');
            const lines = text.split('\n').filter(l => l.trim());
            if (lines.length < 2) {
                alert('File không có dữ liệu.');
                return;
            }

            // CSV parser that respects quotes
            const parseLine = (line) => {
                const out = [];
                let cur = '';
                let inQ = false;
                for (let i = 0; i < line.length; i++) {
                    const ch = line[i];
                    if (ch === '"') { inQ = !inQ; continue; }
                    if (ch === ',' && !inQ) { out.push(cur); cur = ''; continue; }
                    cur += ch;
                }
                out.push(cur);
                return out.map(s => s.trim());
            };

            // Remove Vietnamese diacritics for robust header matching
            const removeDiacritics = (str) => (str || '')
                .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // strip accents
                .replace(/đ/g, 'd').replace(/Đ/g, 'D');
            const normalizeHeader = (h) => removeDiacritics(String(h).toLowerCase())
                .replace(/[\s_/\\-]+/g, '')
                .replace(/[()]/g, '');

            const headerRaw = parseLine(lines[0]);
            const headerNorm = headerRaw.map(normalizeHeader);

            // Collect indices by token
            const indicesByToken = {};
            headerNorm.forEach((tok, i) => {
                indicesByToken[tok] = indicesByToken[tok] || [];
                indicesByToken[tok].push(i);
            });

            const findIdxList = (...cands) => {
                for (const c of cands) {
                    if (indicesByToken[c] && indicesByToken[c].length) return indicesByToken[c];
                }
                return [];
            };

            // Expected tokens (accent-free)
            const thuIdx = findIdxList('thungay', 'thu', 'ngay', 'thung');
            const lopIdx = findIdxList('lophoc', 'lop', 'class');
            const sangIdx = findIdxList('sang', 'buoisang', 'morning');
            const chieuIdx = findIdxList('chieu', 'buoichieu', 'afternoon');
            const hoiTruongIdx = findIdxList('hoitruong', 'phonghoc', 'phong', 'ht');
            const giaoVienIdx = findIdxList('giaovien', 'giangvien', 'gv', 'teacher');

            let count = 0;
            const storage = JSON.parse(localStorage.getItem('teachingSchedules') || '[]');

            for (let r = 1; r < lines.length; r++) {
                const cols = parseLine(lines[r]);
                if (!cols.length) continue;

                const get = (list, pos = 0) => (list && list[pos] !== undefined ? (cols[list[pos]] || '').trim() : '').trim();

                const thu = get(thuIdx);
                const lop = get(lopIdx);

                // Morning
                const subSang = get(sangIdx);
                const roomSang = get(hoiTruongIdx, 0);
                const gvSang = get(giaoVienIdx, 0);
                if (subSang) {
                    storage.push({ thu, lop, hocphan: subSang, bai: 'Sáng', phonghoc: roomSang, giangvien: gvSang });
                    count++;
                }

                // Afternoon
                const subChieu = get(chieuIdx);
                const roomChieu = get(hoiTruongIdx, 1) || (!subSang ? get(hoiTruongIdx, 0) : '');
                const gvChieu = get(giaoVienIdx, 1) || (!subSang ? get(giaoVienIdx, 0) : '');
                if (subChieu) {
                    storage.push({ thu, lop, hocphan: subChieu, bai: 'Chiều', phonghoc: roomChieu, giangvien: gvChieu });
                    count++;
                }
            }

            localStorage.setItem('teachingSchedules', JSON.stringify(storage));
            alert(`Đã nhập thành công ${count} dòng lịch giảng.`);
            if (window._scheduleManager) window._scheduleManager.render();
        };
        reader.readAsText(file, 'UTF-8');
    }

    // New: generic import for Excel/CSV using SheetJS
    async importFromFile(file, type) {
        try {
            if (!window.XLSX) {
                alert('Thiếu thư viện đọc Excel (XLSX). Tính năng nhập từ Excel tạm không khả dụng ở chế độ offline.');
                return; // keep UI stable
            }
            const ab = await file.arrayBuffer();
            const wb = XLSX.read(ab, { type: 'array' });
            const sheet = wb.Sheets[wb.SheetNames[0]];
            const rows2d = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: false, defval: '' });
            if (!rows2d || rows2d.length < 2) {
                alert('File không có dữ liệu.');
                return;
            }
            const header = (rows2d[0] || []).map(h => this._normalizeHeader(h));
            const body = rows2d.slice(1).filter(r => (r.join('').trim().length));

            if (type === 'teaching') {
                // map headers to indices
                const idx = (names) => names.map(n => header.indexOf(n)).find(i => i >= 0);
                const hThu = idx(['thu', 'ngay', 'thungay']);
                const hLop = idx(['lop', 'lophoc']);
                const hHocPhan = idx(['hocphan', 'hoc phan', 'mon', 'monhoc']);
                const hBai = idx(['bai', 'buoi', 'ca']);
                const hPhong = idx(['phong', 'phonghoc', 'hoitruong', 'ht']);
                const hSoTiet = idx(['sotiet', 'so tiet', 'tiet']);
                const hGV = idx(['giangvien', 'giao vien', 'giaovien', 'gv']);
                const required = { hThu, hLop, hHocPhan, hPhong, hGV };
                const missing = Object.entries(required).filter(([,v]) => v === -1 || v === undefined).length > 0;
                if (missing) {
                    alert('File Excel không đúng định dạng yêu cầu cho Lịch giảng. Cần các cột: Thứ, Lớp, Học phần, Phòng, Giảng viên (có thể khác dấu/viết).');
                    return;
                }
                const items = body.map((r, i) => ({
                    id: 'teach_' + Date.now() + '_' + i,
                    thu: String(r[hThu] || '').trim(),
                    lop: String(r[hLop] || '').trim(),
                    hocphan: String(r[hHocPhan] || '').trim(),
                    bai: String((hBai !== undefined && hBai >= 0) ? r[hBai] : '').trim(),
                    phonghoc: String(r[hPhong] || '').trim(),
                    giangvien: String(r[hGV] || '').trim(),
                    sotiet: (hSoTiet !== undefined && hSoTiet >= 0) ? String(r[hSoTiet] || '').trim() : ''
                })).filter(x => x.thu || x.lop || x.hocphan);
                if (!items.length) { alert('Không tìm thấy bản ghi hợp lệ.'); return; }
                this.showImportPreview(items.slice(0, 5), 'teaching', items);
            } else {
                // work schedule required format per spec: A=Ngày/Thứ, B=Nội dung công việc, C=Người thực hiện
                const idx = (names) => names.map(n => header.indexOf(n)).find(i => i >= 0);
                const hNgay = idx(['ngay', 'thu', 'thungay', 'ngaythu']);
                const hNoiDung = idx(['noidung', 'noi dung', 'noidungcongviec', 'congviec']);
                const hNguoi = idx(['nguoithuchien', 'nguoi thuc hien', 'thanhphan', 'canbo']);
                if ([hNgay, hNoiDung, hNguoi].some(v => v === -1 || v === undefined)) {
                    alert('File Excel không đúng định dạng chuẩn: Cột A = Ngày/Thứ, Cột B = Nội dung công việc, Cột C = Người thực hiện.');
                    return;
                }
                const items = body.map((r, i) => ({
                    id: 'work_' + Date.now() + '_' + i,
                    ngayThu: String(r[hNgay] || '').trim(),
                    noiDung: String(r[hNoiDung] || '').trim(),
                    nguoiThucHien: String(r[hNguoi] || '').trim()
                })).filter(x => x.ngayThu || x.noiDung);
                if (!items.length) { alert('Không tìm thấy bản ghi hợp lệ.'); return; }
                this.showImportPreview(items.slice(0, 5), 'work', items);
            }
        } catch (err) {
            console.error('Import error:', err);
            alert('Lỗi khi đọc file. Vui lòng kiểm tra định dạng hoặc nội dung.');
        }
    }

    _normalizeHeader(h) {
        const s = String(h || '')
            .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd').replace(/Đ/g, 'D')
            .toLowerCase().replace(/[\s_/\\-]+/g, '')
            .replace(/[()]/g, '');
        return s;
    }

    wireImportPreviewModal() {
        const modal = document.getElementById('importPreviewModal');
        if (!modal) return;
        const close = () => { modal.style.display = 'none'; this._pendingImport = null; };
        document.getElementById('importPreviewClose')?.addEventListener('click', close);
        document.getElementById('importPreviewCancel')?.addEventListener('click', close);
        document.getElementById('importPreviewConfirm')?.addEventListener('click', async () => {
            if (!this._pendingImport) return close();
            const { type, fullItems } = this._pendingImport;
            try {
                if (type === 'teaching') {
                    // Persist to IndexedDB and mirror to localStorage (used by renderer)
                    if (window.idb) await window.idb.bulkPut('teachingSchedules', fullItems);
                    const mirror = (JSON.parse(localStorage.getItem('teachingSchedules') || '[]')).filter(x => false); // reset
                    localStorage.setItem('teachingSchedules', JSON.stringify(fullItems));
                } else {
                    if (window.idb) await window.idb.bulkPut('workSchedules', fullItems);
                    localStorage.setItem('workSchedules', JSON.stringify(fullItems));
                }
                close();
                alert('Đã lưu dữ liệu nhập thành công.');
                if (window._scheduleManager) window._scheduleManager.render();
            } catch (e) {
                console.error('Persist error', e);
                alert('Không thể lưu dữ liệu vào bộ nhớ.');
            }
        });
    }

    showImportPreview(previewRows, type, fullItems) {
        const modal = document.getElementById('importPreviewModal');
        const body = document.getElementById('importPreviewBody');
        if (!modal || !body) return;
        this._pendingImport = { type, fullItems };
        const headers = type === 'teaching'
            ? ['Thứ', 'Lớp', 'Học phần', 'Bài', 'Phòng', 'Giảng viên']
            : ['Ngày/Thứ', 'Nội dung công việc', 'Người thực hiện'];
        const rowsHtml = previewRows.map(r => type === 'teaching'
            ? `<tr><td>${r.thu||''}</td><td>${r.lop||''}</td><td>${r.hocphan||''}</td><td>${r.bai||''}</td><td>${r.phonghoc||''}</td><td>${r.giangvien||''}</td></tr>`
            : `<tr><td>${r.ngayThu||''}</td><td>${r.noiDung||''}</td><td>${r.nguoiThucHien||''}</td></tr>`
        ).join('');
        const note = type === 'work'
            ? '<p style="margin:8px 0 10px;color:#334155">Định dạng chuẩn: Cột A = Ngày/Thứ, Cột B = Nội dung công việc, Cột C = Người thực hiện.</p>'
            : '<p style="margin:8px 0 10px;color:#334155">Cần các cột: Thứ, Lớp, Học phần, (tuỳ chọn Bài), Phòng, Giảng viên.</p>';
        body.innerHTML = `${note}
            <table style="width:100%;border-collapse:collapse">
                <thead><tr>${headers.map(h=>`<th style=\"text-align:left;border-bottom:1px solid #e2e8f0;padding:6px\">${h}</th>`).join('')}</tr></thead>
                <tbody>${rowsHtml || '<tr><td colspan="6" style="padding:8px">Không có dữ liệu để xem trước</td></tr>'}</tbody>
            </table>`;
        modal.style.display = 'flex';
    }


    ensureTeachingIds() {
        const arr = JSON.parse(localStorage.getItem('teachingSchedules') || '[]');
        let changed = false;
        for (let i = 0; i < arr.length; i++) {
            if (!arr[i].id) {
                arr[i].id = 'teach_' + Date.now().toString(36) + '_' + i + '_' + Math.random().toString(36).slice(2,6);
                changed = true;
            }
            if (arr[i].phong && !arr[i].phonghoc) {
                arr[i].phonghoc = arr[i].phong;
            }
        }
        if (changed) {
            localStorage.setItem('teachingSchedules', JSON.stringify(arr));
            if (window.idb && arr.length) {
                window.idb.bulkPut('teachingSchedules', arr).catch(() => {});
            }
        }
    }

    async saveTeachingRow(id) {
        const rowEl = document.getElementById(`teach-row-${id}`);
        if (!rowEl) throw new Error('Không tìm thấy hàng để lưu.');
        const getVal = (f) => rowEl.querySelector(`.teach-input[data-field="${f}"]`)?.value.trim() || '';
        const updated = {
            id,
            thu: getVal('thu'),
            lop: getVal('lop'),
            hocphan: getVal('hocphan'),
            bai: getVal('bai'),
            sotiet: getVal('sotiet'),
            phonghoc: getVal('phonghoc'),
            giangvien: getVal('giangvien')
        };
        // basic validation
        if (!updated.lop || !updated.hocphan) {
            throw new Error('Vui lòng nhập tối thiểu Lớp và Học phần.');
        }
        const arr = JSON.parse(localStorage.getItem('teachingSchedules') || '[]');
        const idx = arr.findIndex(r => r.id === id);
        if (idx === -1) {
            // fallback: try by comparing backup
            const byFields = arr.findIndex(r => r.lop === this._editTeachBackup?.lop && r.hocphan === this._editTeachBackup?.hocphan && (r.bai||'') === (this._editTeachBackup?.bai||''));
            if (byFields !== -1) {
                updated.id = arr[byFields].id || id;
                arr[byFields] = { ...arr[byFields], ...updated };
            } else {
                arr.push(updated);
            }
        } else {
            arr[idx] = { ...arr[idx], ...updated };
        }
        localStorage.setItem('teachingSchedules', JSON.stringify(arr));
        if (window.idb) {
            await window.idb.put('teachingSchedules', updated);
        }
    }
    

    async hydrateFromIndexedDB() {
        try {
            if (!window.idb) return;
            const teach = await window.idb.getAll('teachingSchedules');
            if (Array.isArray(teach) && teach.length && !localStorage.getItem('teachingSchedules')) {
                localStorage.setItem('teachingSchedules', JSON.stringify(teach));
            }
            const work = await window.idb.getAll('workSchedules');
            if (Array.isArray(work) && work.length && !localStorage.getItem('workSchedules')) {
                localStorage.setItem('workSchedules', JSON.stringify(work));
            }
        } catch (err) {
            console.warn('Không thể đọc IndexedDB:', err);
        }
    }

    setupFormHandlers() {
        const form = document.getElementById('addScheduleForm');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                // Kiểm tra dữ liệu
                const title = form.title.value.trim();
                const date = form.date.value;
                const time = form.time.value;
                if (!title) {
                    alert('Vui lòng nhập tiêu đề.');
                    form.title.focus();
                    return;
                }
                if (!date) {
                    alert('Vui lòng chọn ngày.');
                    form.date.focus();
                    return;
                }
                if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
                    alert('Ngày không hợp lệ.');
                    form.date.focus();
                    return;
                }
                if (!time) {
                    alert('Vui lòng chọn giờ.');
                    form.time.focus();
                    return;
                }
                if (!/^\d{2}:\d{2}$/.test(time)) {
                    alert('Giờ không hợp lệ.');
                    form.time.focus();
                    return;
                }
                this.addSchedule(new FormData(form));
            });
        }
    }

    addSchedule(formData) {
        const schedule = {
            id: 'schedule_' + Date.now(),
            title: formData.get('title'),
            description: formData.get('description'),
            date: formData.get('date'),
            time: formData.get('time'),
            location: formData.get('location'),
            priority: formData.get('priority'),
            participants: formData.get('participants'),
            createdAt: new Date().toISOString(),
            createdBy: getCurrentUser()?.username || 'system'
        };

        this.schedules.push(schedule);
        this.saveData();
        this.closeModal();
        this.render();
        
        this.showNotification('Đã thêm lịch công tác thành công!', 'success');
    }

    editSchedule(id) {
        // Implementation for editing schedule
        this.showNotification('Chức năng chỉnh sửa sẽ được phát triển trong phiên bản tiếp theo', 'info');
    }

    deleteSchedule(id) {
        if (confirm('Bạn có chắc chắn muốn xóa lịch công tác này?')) {
            this.schedules = this.schedules.filter(schedule => schedule.id !== id);
            this.saveData();
            this.render();
            this.showNotification('Đã xóa lịch công tác thành công!', 'success');
        }
    }

    showNotification(message, type = 'info') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check' : type === 'error' ? 'times' : 'info'}-circle"></i>
            <span>${message}</span>
        `;

        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === 'success' ? '#d1fae5' : type === 'error' ? '#fee2e2' : '#dbeafe'};
            color: ${type === 'success' ? '#065f46' : type === 'error' ? '#991b1b' : '#1e40af'};
            padding: 1rem;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            z-index: 1000;
            display: flex;
            align-items: center;
            gap: 0.5rem;
            max-width: 400px;
            animation: slideIn 0.3s ease-out;
        `;

        document.body.appendChild(notification);

        setTimeout(() => {
            notification.style.opacity = '0';
            setTimeout(() => {
                if (document.body.contains(notification)) {
                    document.body.removeChild(notification);
                }
            }, 300);
        }, 3000);
    }

    destroy() {
        // Cleanup method
        const modal = document.getElementById('addScheduleModal');
        if (modal) {
            modal.remove();
        }
    }
}

// Global function to get current user
function getCurrentUser() {
    return window.storageManager?.getCurrentUser() || null;
}

// Export for global use
window.ScheduleManager = ScheduleManager;

// Quick add modal for Teaching Schedule
function showTeachingQuickAddModal(){
    let modal=document.getElementById('quickadd-teaching-modal');
    if(!modal){
        modal=document.createElement('div');
        modal.id='quickadd-teaching-modal';
        modal.className='modal';
        modal.innerHTML=`<div class="modal-content modern-modal" style="max-width:360px;">
            <span class="close" id="close-quickadd-teaching">&times;</span>
            <h2 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#1e293b;text-align:center">Nhập nhanh lịch giảng</h2>
            <form id="quickadd-teaching-form" style="display:flex;flex-direction:column;gap:10px;">
                <input name="thu" placeholder="Thứ" required>
                <input name="lop" placeholder="Lớp" required>
                <input name="hocphan" placeholder="Học phần" required>
                <input name="bai" placeholder="Bài" required>
                <input name="phong" placeholder="Phòng" required>
                <input name="sotiet" type="number" min="0" placeholder="Số tiết (tuỳ chọn)">
                <input name="giangvien" placeholder="Giảng viên" required>
                <div style="display:flex;gap:8px;margin-top:4px;">
                    <button type="submit" class="btn btn-success" style="flex:1">Thêm</button>
                    <button type="button" id="cancel-quickadd-teaching" class="btn btn-secondary" style="flex:1">Hủy</button>
                </div>
            </form>
        </div>`;
        document.body.appendChild(modal);
    }
    modal.style.display='flex';
    document.getElementById('close-quickadd-teaching').onclick=()=>modal.style.display='none';
    document.getElementById('cancel-quickadd-teaching').onclick=()=>modal.style.display='none';
    document.getElementById('quickadd-teaching-form').onsubmit=function(e){
        e.preventDefault();
        const data=Object.fromEntries(new FormData(this));
        let list=JSON.parse(localStorage.getItem('teachingSchedules')||'[]');
        list.push({thu:data.thu,lop:data.lop,hocphan:data.hocphan,bai:data.bai,phonghoc:data.phong,sotiet:data.sotiet||'',giangvien:data.giangvien});
        localStorage.setItem('teachingSchedules', JSON.stringify(list));
        modal.style.display='none';
        window._scheduleManager?.render();
    };
}

// Manual add modal for Work Schedule
function showWorkManualAddModal(){
    let modal=document.getElementById('manualadd-work-modal');
    if(!modal){
        modal=document.createElement('div');
        modal.id='manualadd-work-modal';
        modal.className='modal';
        modal.innerHTML=`<div class="modal-content modern-modal" style="max-width:380px;">
            <span class="close" id="close-manualadd-work">&times;</span>
            <h2 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#1e293b;text-align:center">Nhập thủ công lịch công tác</h2>
            <form id="manualadd-work-form" style="display:flex;flex-direction:column;gap:10px;">
                <input name="ngayThu" placeholder="Thứ, ngày" required>
                <input name="noiDung" placeholder="Nội dung" required>
                <div style="display:flex;gap:8px;">
                    <input type="time" name="timeStart" style="flex:1">
                    <input type="time" name="timeEnd" style="flex:1">
                </div>
                <input name="diaDiem" placeholder="Địa điểm">
                <select name="loai">
                    <option value="hop">Họp</option>
                    <option value="congtac">Công tác</option>
                    <option value="khac">Khác</option>
                </select>
                <input name="chuTri" placeholder="Chủ trì/Chỉ đạo">
                <input name="thanhPhan" placeholder="Thành phần tham dự">
                <div style="display:flex;gap:8px;margin-top:4px;">
                    <button type="submit" class="btn btn-success" style="flex:1">Thêm</button>
                    <button type="button" id="cancel-manualadd-work" class="btn btn-secondary" style="flex:1">Hủy</button>
                </div>
            </form>
        </div>`;
        document.body.appendChild(modal);
    }
    modal.style.display='flex';
    document.getElementById('close-manualadd-work').onclick=()=>modal.style.display='none';
    document.getElementById('cancel-manualadd-work').onclick=()=>modal.style.display='none';
    document.getElementById('manualadd-work-form').onsubmit=function(e){
        e.preventDefault();
        const data=Object.fromEntries(new FormData(this));
        if(!data.ngayThu || !data.noiDung){ alert('Thiếu Thứ/ngày hoặc Nội dung'); return; }
        const arr=JSON.parse(localStorage.getItem('workSchedules')||'[]');
        const thoiGian=(data.timeStart && data.timeEnd)? `${data.timeStart}–${data.timeEnd}` : '';
        const item={...data, thoiGian};
        arr.push(item);
        localStorage.setItem('workSchedules', JSON.stringify(arr));
        window._scheduleManager?._createReminderForWork?.(item);
        window._scheduleManager?.render();
        modal.style.display='none';
    };
}

// Quick add modal for Work Schedule
function showWorkQuickAddModal(){
    let modal=document.getElementById('quickadd-work-modal');
    if(!modal){
        modal=document.createElement('div');
        modal.id='quickadd-work-modal';
        modal.className='modal';
        modal.innerHTML=`<div class="modal-content modern-modal" style="max-width:340px;">
            <span class="close" id="close-quickadd-work">&times;</span>
            <h2 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#1e293b;text-align:center">Nhập nhanh công tác</h2>
            <form id="quickadd-work-form" style="display:flex;flex-direction:column;gap:10px;">
                <input name="ngayThu" placeholder="Thứ, ngày" required>
                <input name="noiDung" placeholder="Nội dung" required>
                <input name="thoiGian" placeholder="Thời gian (ví dụ 08:00–09:30)">
                <input name="diaDiem" placeholder="Địa điểm">
                <input name="chuTri" placeholder="Chủ trì/Chỉ đạo">
                <div style="display:flex;gap:8px;">
                    <button type="submit" class="btn btn-success" style="flex:1">Thêm</button>
                    <button type="button" id="cancel-quickadd-work" class="btn btn-secondary" style="flex:1">Hủy</button>
                </div>
            </form>
        </div>`;
        document.body.appendChild(modal);
    }
    modal.style.display='flex';
    document.getElementById('close-quickadd-work').onclick=()=>modal.style.display='none';
    document.getElementById('cancel-quickadd-work').onclick=()=>modal.style.display='none';
    document.getElementById('quickadd-work-form').onsubmit=function(e){
        e.preventDefault();
        const data=Object.fromEntries(new FormData(this));
        const arr=JSON.parse(localStorage.getItem('workSchedules')||'[]');
        arr.push(data);
        localStorage.setItem('workSchedules', JSON.stringify(arr));
        window._scheduleManager?.render();
        modal.style.display='none';
    };
}

// Show manual add modal for teaching schedule
function showTeachingManualAddModal() {
    let modal = document.getElementById('manualadd-teaching-modal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'manualadd-teaching-modal';
        modal.className = 'modal';
        modal.innerHTML = `
            <div class="modal-content modern-modal">
                <span class="close" id="close-manualadd-teaching">&times;</span>
                <h2 style="font-size:1.5rem;font-weight:700;color:#1e293b;margin-bottom:18px;">Nhập thủ công lịch giảng</h2>
                <form id="manualadd-teaching-form" style="display:flex;flex-direction:column;gap:12px;max-width:340px;margin:auto;">
                    <input type="text" name="thu" placeholder="Thứ" required style="padding:8px 12px;border-radius:8px;border:1px solid #cbd5e1;font-size:15px;">
                    <input type="text" name="lop" placeholder="Lớp" required style="padding:8px 12px;border-radius:8px;border:1px solid #cbd5e1;font-size:15px;">
                    <input type="text" name="hocphan" placeholder="Học phần" required style="padding:8px 12px;border-radius:8px;border:1px solid #cbd5e1;font-size:15px;">
                    <input type="text" name="bai" placeholder="Bài" required style="padding:8px 12px;border-radius:8px;border:1px solid #cbd5e1;font-size:15px;">
                    <input type="text" name="phong" placeholder="Phòng học" required style="padding:8px 12px;border-radius:8px;border:1px solid #cbd5e1;font-size:15px;">
                    <input type="number" name="sotiet" placeholder="Số tiết (tuỳ chọn)" style="padding:8px 12px;border-radius:8px;border:1px solid #cbd5e1;font-size:15px;">
                    <input type="text" name="giangvien" placeholder="Giảng viên" required style="padding:8px 12px;border-radius:8px;border:1px solid #cbd5e1;font-size:15px;">
                    <div style="display:flex;gap:10px;margin-top:8px;">
                        <button type="submit" class="btn btn-success" style="flex:1;padding:10px 0;border-radius:8px;font-size:15px;font-weight:600;">Thêm</button>
                        <button type="button" class="btn btn-secondary" id="cancel-manualadd-teaching" style="flex:1;padding:10px 0;border-radius:8px;font-size:15px;font-weight:600;">Hủy</button>
                    </div>
                </form>
            </div>
        `;
        document.body.appendChild(modal);
        // Thêm CSS cho modal nếu chưa có
        if (!document.getElementById('modal-style')) {
            const style = document.createElement('style');
            style.id = 'modal-style';
            style.innerHTML = `
                .modal {
                    position: fixed;
                    top: 0; left: 0; width: 100vw; height: 100vh;
                    background: rgba(30,41,59,0.35);
                    display: flex; align-items: center; justify-content: center;
                    z-index: 9999;
                }
                .modern-modal {
                    background: #fff;
                    border-radius: 16px;
                    box-shadow: 0 8px 32px rgba(0,0,0,0.18);
                    padding: 32px 32px 24px 32px;
                    min-width: 340px;
                    max-width: 400px;
                    width: 100%;
                    max-height: 90vh;
                    overflow-y: auto;
                    position: relative;
                    margin:auto;
                }
                .modern-modal h2 {
                    text-align:center;
                }
                .modal .close {
                    position: absolute;
                    top: 18px; right: 22px;
                    font-size: 28px;
                    color: #64748b;
                    cursor: pointer;
                }
            `;
            document.head.appendChild(style);
        }
    }
    if (!modal) {
        alert('Không thể tạo modal nhập thủ công. Kiểm tra lại scripts hoặc DOM!');
        return;
    }
    try {
        modal.style.display = 'flex';
        document.getElementById('close-manualadd-teaching').onclick = () => { modal.style.display = 'none'; };
        document.getElementById('cancel-manualadd-teaching').onclick = () => { modal.style.display = 'none'; };
        document.getElementById('manualadd-teaching-form').onsubmit = function(e) {
            e.preventDefault();
            const data = Object.fromEntries(new FormData(this));
            // Simple validation
            if (!data.thu || !data.lop || !data.hocphan || !data.bai || !data.phong || !data.giangvien) {
                alert('Vui lòng nhập đầy đủ thông tin!');
                return;
            }
            // Save to localStorage
            let teachingSchedules = JSON.parse(localStorage.getItem('teachingSchedules') || '[]');
            teachingSchedules.push({ ...data, sotiet: data.sotiet || '' });
            localStorage.setItem('teachingSchedules', JSON.stringify(teachingSchedules));
            modal.style.display = 'none';
            if (window._scheduleManager) window._scheduleManager.render();
        };
    } catch (err) {
        alert('Lỗi khi mở modal nhập thủ công: ' + err);
        console.error('Modal error:', err);
    }
}
} else {
    console.log('[Schedules] ScheduleManager already defined, skipping redefinition');
}
