// Documents Management Module - Database API Version
console.log('[Documents] Loading database API version');

class DocumentsManager {
    constructor() {
        console.log('[Documents] DocumentsManager constructor called');
        this.currentTab = 'incoming';
        this.documents = [];
        this.isLoading = false;
        this.apiBase = '/project/modules/documents';
    }

    async initialize() {
        console.log('[Documents] DocumentsManager initialize called');
        this.createSimpleTable();
        await this.loadDocuments();
    }

    createSimpleTable() {
        console.log('[Documents] Creating simple table with database integration');

        // Remove existing
        const existing = document.getElementById('docSimpleShell');
        if(existing) existing.remove();

        // Create new shell
        const shell = document.createElement('div');
        shell.id = 'docSimpleShell';
        shell.style.cssText = 'position:fixed;top:100px;left:50%;transform:translateX(-50%);z-index:9999;background:#fff;padding:20px;border-radius:8px;border:1px solid #e2e8f0;box-shadow:0 4px 12px rgba(0,0,0,0.15);max-width:90vw;width:1000px;max-height:80vh;overflow-y:auto;';

        shell.innerHTML = `
            <div style="margin-bottom:16px;text-align:center;font-weight:600;color:#1d4ed8;">📄 Quản lý Văn bản - Database API</div>
            <div class="doc-simple-header">
                <div class="doc-simple-tabs">
                    <button class="ds-tab active" data-dstab="incoming">Văn bản đến</button>
                    <button class="ds-tab" data-dstab="outgoing">Văn bản đi</button>
                </div>
                <div class="doc-simple-actions">
                    <input type="text" id="docSearch" placeholder="Tìm kiếm..." style="padding:6px 12px;border:1px solid #d1d5db;border-radius:4px;width:200px;">
                    <button id="docAddBtn" style="padding:6px 12px;background:#10b981;color:#fff;border:none;border-radius:4px;cursor:pointer;">+ Thêm mới</button>
                    <button id="docRefreshBtn" style="padding:6px 12px;background:#3b82f6;color:#fff;border:none;border-radius:4px;cursor:pointer;">🔄 Làm mới</button>
                </div>
            </div>
            <div id="docLoading" style="text-align:center;padding:20px;display:none;">Đang tải...</div>
            <div class="doc-simple-table-wrapper">
                <table class="doc-simple-table" id="docSimpleTable">
                    <thead>
                        <tr>
                            <th>TT</th>
                            <th>Số hiệu</th>
                            <th>Ngày đến</th>
                            <th>Trích yếu</th>
                            <th>Ý kiến chỉ đạo</th>
                            <th>Thực hiện</th>
                            <th>Thao tác</th>
                        </tr>
                    </thead>
                    <tbody id="docTableBody">
                        <tr>
                            <td colspan="7" style="text-align:center;padding:20px;color:#64748b;">Đang tải dữ liệu...</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div style="margin-top:16px;text-align:center;">
                <button onclick="document.getElementById('docSimpleShell').remove()" style="padding:8px 16px;background:#ef4444;color:#fff;border:none;border-radius:4px;cursor:pointer;">Đóng</button>
            </div>`;

        document.body.appendChild(shell);
        console.log('[Documents] Simple table created and appended to body');

        // Add event listeners
        this.addEventListeners();

        // Add basic CSS
        if(!document.getElementById('docSimpleStyles')) {
            const st = document.createElement('style');
            st.id='docSimpleStyles';
            st.textContent = `
                .doc-simple-table{width:100%;border-collapse:collapse;font-size:14px;background:#fff;margin-top:10px;}
                .doc-simple-table th{background:#f1f5f9;text-align:left;padding:8px 10px;font-weight:600;border-bottom:1px solid #e2e8f0;}
                .doc-simple-table td{padding:6px 10px;border-bottom:1px solid #f1f5f9;vertical-align:top;}
                .doc-simple-table tbody tr:hover{background:#f8fafc;}
                .doc-simple-tabs{display:flex;gap:4px;margin-bottom:10px;}
                .doc-simple-tabs .ds-tab{padding:8px 14px;border:1px solid #cbd5e1;background:#fff;border-radius:6px;cursor:pointer;font-weight:500;}
                .doc-simple-tabs .ds-tab.active{background:#1d4ed8;color:#fff;border-color:#1d4ed8;}
                .doc-simple-actions{display:flex;gap:8px;align-items:center;margin-bottom:10px;}
                .ds-act{background:#f8fafc;border:1px solid #e2e8f0;padding:4px 8px;border-radius:4px;font-weight:600;cursor:pointer;font-size:12px;}
                .ds-act:hover{background:#e2e8f0;}
            `;
            document.head.appendChild(st);
        }
    }

    addEventListeners() {
        // Tab switching
        document.querySelectorAll('.ds-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const tabName = e.target.dataset.dstab;
                this.switchTab(tabName);
            });
        });

        // Search
        const searchInput = document.getElementById('docSearch');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchDocuments(e.target.value);
            });
        }

        // Add button
        const addBtn = document.getElementById('docAddBtn');
        if (addBtn) {
            addBtn.addEventListener('click', () => {
                this.showAddForm();
            });
        }

        // Refresh button
        const refreshBtn = document.getElementById('docRefreshBtn');
        if (refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                this.loadDocuments();
            });
        }
    }

    async switchTab(tabName) {
        console.log('[Documents] Switching to tab:', tabName);
        this.currentTab = tabName;

        // Update UI
        document.querySelectorAll('.ds-tab').forEach(tab => {
            tab.classList.toggle('active', tab.dataset.dstab === tabName);
        });

        await this.loadDocuments();
    }

    async loadDocuments() {
        if (this.isLoading) return;

        this.isLoading = true;
        const loadingEl = document.getElementById('docLoading');
        const tableBody = document.getElementById('docTableBody');

        if (loadingEl) loadingEl.style.display = 'block';
        if (tableBody) tableBody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:20px;">Đang tải dữ liệu...</td></tr>';

        try {
            const response = await fetch(`${this.apiBase}/get.php?direction=${this.currentTab}&limit=100`);
            const result = await response.json();

            if (result.success) {
                this.documents = result.data;
                this.renderDocuments();
            } else {
                throw new Error(result.error || 'Failed to load documents');
            }
        } catch (error) {
            console.error('[Documents] Error loading documents:', error);
            if (tableBody) {
                tableBody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:20px;color:#ef4444;">Lỗi tải dữ liệu: ${error.message}</td></tr>`;
            }
        } finally {
            this.isLoading = false;
            if (loadingEl) loadingEl.style.display = 'none';
        }
    }

    renderDocuments() {
        const tableBody = document.getElementById('docTableBody');
        if (!tableBody) return;

        if (this.documents.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:20px;color:#64748b;">Không có văn bản nào</td></tr>';
            return;
        }

        let html = '';
        this.documents.forEach((doc, index) => {
            const date = new Date(doc.document_date).toLocaleDateString('vi-VN');
            const receivedDate = doc.received_date ? new Date(doc.received_date).toLocaleDateString('vi-VN') : '';

            html += `
                <tr>
                    <td>${index + 1}</td>
                    <td>${this.escapeHtml(doc.document_number)}</td>
                    <td>${this.currentTab === 'incoming' ? receivedDate : date}</td>
                    <td>${this.escapeHtml(doc.title)}</td>
                    <td>${this.escapeHtml(doc.notes || '')}</td>
                    <td>${this.escapeHtml(doc.assigned_to_name || '')}</td>
                    <td>
                        <button class="ds-act" onclick="window.documentsManager.showActionsMenu(${doc.id}, event)">…</button>
                    </td>
                </tr>`;
        });

        tableBody.innerHTML = html;
    }

    searchDocuments(query) {
        const filtered = this.documents.filter(doc =>
            doc.title.toLowerCase().includes(query.toLowerCase()) ||
            doc.document_number.toLowerCase().includes(query.toLowerCase()) ||
            (doc.sender && doc.sender.toLowerCase().includes(query.toLowerCase())) ||
            (doc.receiver && doc.receiver.toLowerCase().includes(query.toLowerCase()))
        );
        this.renderFilteredDocuments(filtered);
    }

    renderFilteredDocuments(filteredDocs) {
        const tableBody = document.getElementById('docTableBody');
        if (!tableBody) return;

        if (filteredDocs.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:20px;color:#64748b;">Không tìm thấy văn bản nào</td></tr>';
            return;
        }

        let html = '';
        filteredDocs.forEach((doc, index) => {
            const date = new Date(doc.document_date).toLocaleDateString('vi-VN');
            const receivedDate = doc.received_date ? new Date(doc.received_date).toLocaleDateString('vi-VN') : '';

            html += `
                <tr>
                    <td>${index + 1}</td>
                    <td>${this.escapeHtml(doc.document_number)}</td>
                    <td>${this.currentTab === 'incoming' ? receivedDate : date}</td>
                    <td>${this.escapeHtml(doc.title)}</td>
                    <td>${this.escapeHtml(doc.notes || '')}</td>
                    <td>${this.escapeHtml(doc.assigned_to_name || '')}</td>
                    <td>
                        <button class="ds-act" onclick="window.documentsManager.showActionsMenu(${doc.id}, event)">…</button>
                    </td>
                </tr>`;
        });

        tableBody.innerHTML = html;
    }

    showActionsMenu(docId, event) {
        event.stopPropagation();

        // Remove existing menu
        const existing = document.querySelector('.doc-actions-menu');
        if (existing) existing.remove();

        const menu = document.createElement('div');
        menu.className = 'doc-actions-menu';
        menu.style.cssText = 'position:absolute;background:#fff;border:1px solid #e2e8f0;border-radius:6px;padding:4px 0;z-index:10000;box-shadow:0 4px 12px rgba(0,0,0,0.15);min-width:120px;';
        menu.innerHTML = `
            <div class="doc-action-item" onclick="window.documentsManager.viewDocument(${docId})">👁️ Xem</div>
            <div class="doc-action-item" onclick="window.documentsManager.editDocument(${docId})">✏️ Sửa</div>
            <div class="doc-action-item" onclick="window.documentsManager.deleteDocument(${docId})">🗑️ Xóa</div>
        `;

        document.body.appendChild(menu);

        // Position menu
        const rect = event.target.getBoundingClientRect();
        menu.style.left = rect.left + 'px';
        menu.style.top = (rect.bottom + 2) + 'px';

        // Add menu styles
        if (!document.getElementById('docMenuStyles')) {
            const st = document.createElement('style');
            st.id = 'docMenuStyles';
            st.textContent = `
                .doc-action-item{padding:8px 12px;cursor:pointer;font-size:14px;}
                .doc-action-item:hover{background:#f1f5f9;}
            `;
            document.head.appendChild(st);
        }

        // Close menu when clicking outside
        document.addEventListener('click', function closeMenu() {
            menu.remove();
            document.removeEventListener('click', closeMenu);
        });
    }

    async viewDocument(docId) {
        const doc = this.documents.find(d => d.id === docId);
        if (!doc) return;

        alert(`Xem văn bản: ${doc.title}\\nSố hiệu: ${doc.document_number}\\nNgày: ${new Date(doc.document_date).toLocaleDateString('vi-VN')}`);
    }

    async editDocument(docId) {
        const doc = this.documents.find(d => d.id === docId);
        if (!doc) return;

        alert(`Chỉnh sửa văn bản: ${doc.title}\\n(Tính năng đang phát triển)`);
    }

    async deleteDocument(docId) {
        if (!confirm('Bạn có chắc chắn muốn xóa văn bản này?')) return;

        try {
            const response = await fetch(`${this.apiBase}/delete.php?id=${docId}`, {
                method: 'DELETE'
            });
            const result = await response.json();

            if (result.success) {
                alert('Xóa văn bản thành công!');
                await this.loadDocuments();
            } else {
                throw new Error(result.error || 'Failed to delete document');
            }
        } catch (error) {
            console.error('[Documents] Error deleting document:', error);
            alert('Lỗi xóa văn bản: ' + error.message);
        }
    }

    showAddForm() {
        alert('Thêm văn bản mới\\n(Tính năng đang phát triển)');
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Make available globally
window.DocumentsManager = DocumentsManager;
console.log('[Documents] DocumentsManager class defined globally');

// Auto-initialize if in dashboard
document.addEventListener('DOMContentLoaded', function() {
    console.log('[Documents] DOM loaded, checking for dashboard environment');

    // Check for legacy containers
    const hasLegacy = document.getElementById('incoming-table-body') || document.getElementById('outgoing-table-body');
    console.log('[Documents] Legacy containers found:', !!hasLegacy);

    if(hasLegacy) {
        console.log('[Documents] Dashboard environment detected, initializing DocumentsManager');
        if(!window.documentsManager) {
            window.documentsManager = new DocumentsManager();
        }
        window.documentsManager.initialize();
    }
});
        
        // Trong môi trường dashboard, luôn tạo simple table để đảm bảo hiển thị
        if(document.getElementById('incoming-table-body') || document.getElementById('outgoing-table-body')){
            console.log('[Documents] Dashboard environment detected, creating simple table shell immediately');
            this.ensureSimpleTableShell();
        }
        
        // Restore saved view state BEFORE first render
        try {
            const saved = JSON.parse(localStorage.getItem('docs:view:state')||'null');
            if (saved) {
                this.currentTab = saved.tab || this.currentTab;
                this.sortField = saved.sortField || this.sortField;
                this.sortDirection = saved.sortDirection || this.sortDirection;
                this.filters = { ...this.filters, ...(saved.filters||{}) };
            }
        } catch(_){}

        // Sync UI controls to restored filters
        try {
            const searchInput = document.getElementById('documentSearch');
            const statusFilter = document.getElementById('statusFilter');
            const organizationFilter = document.getElementById('organizationFilter');
            const fromDateFilter = document.getElementById('fromDateFilter');
            const toDateFilter = document.getElementById('toDateFilter');
            if (searchInput) searchInput.value = this.filters.search || '';
            if (statusFilter) statusFilter.value = this.filters.status || '';
            if (organizationFilter) organizationFilter.value = this.filters.organization || '';
            if (fromDateFilter) fromDateFilter.value = this.filters.fromDate || '';
            if (toDateFilter) toDateFilter.value = this.filters.toDate || '';
        } catch(_){}

        this.loadDocuments();
        this.initializeEventListeners();
        this.updateDocumentStats();
        this.loadOrganizations();
        this.showPendingNotifications?.();
        // Render quick chips on init
        this.renderQuickFilterChips();
        this.initDarkModeToggle();
        
        // Debug state after initialization
        setTimeout(() => {
            this.debugDocumentsState();
            
            // Force display if still not visible
            const shell = document.getElementById('docSimpleShell');
            if(!shell || shell.offsetWidth === 0) {
                console.warn('[Documents] Shell not visible, forcing display');
                this.forceDisplayTable();
            }
        }, 200);
    }

    ensureModernLayout() {
                // Nếu đã có bảng legacy (#incoming-table-body) thì không tạo modern shell (dùng fallback render)
                if(document.getElementById('incoming-table-body') || document.getElementById('outgoing-table-body')){
                    console.log('[Documents] Legacy dashboard table detected – skip modern shell');
                    return;
                }
                // Nếu đã có #documents (từ dashboard.js), skip modern shell – sẽ dùng legacy render
                if(document.getElementById('documents')){
                    console.log('[Documents] Dashboard documents container detected – skip modern shell, use legacy');
                    return;
                }
                let host = document.getElementById('documentsModule');
                if(!host){
                    // Tránh tạo quá sớm trước khi dashboard.js inject HTML – thử lại 1 lần sau 250ms
                    this._layoutTries = (this._layoutTries||0)+1;
                    if(this._layoutTries < 2){
                        setTimeout(()=>{ try{ this.ensureModernLayout(); }catch(e){ console.warn(e);} },250);
                        return;
                    }
                    console.warn('[Documents] Không tìm thấy #documentsModule – tự động tạo mới để hiển thị bảng (sau retry)');
                    host = document.createElement('div');
                    host.id = 'documentsModule';
                    const main = document.querySelector('main, #main, .main-content, .content, #dashboard-overview');
                    if(main) main.appendChild(host); else document.body.appendChild(host);
                }
                if(host.querySelector('.doc-shell')) return; // already upgraded
                const shell = document.createElement('section');
                shell.className = 'doc-shell';
                shell.innerHTML = `
                    <div class="doc-header">
                        <div class="doc-title"><h1><span class="dot"></span>Quản lý Văn bản</h1><div class="doc-sub">Theo dõi vòng đời văn bản đến / đi</div></div>
                        <div class="doc-actions">
                            <button class="btn-gradient" id="btnAddDoc"><i class="fas fa-plus"></i><span>Thêm văn bản</span></button>
                            <button class="btn-soft" id="btnExportDocs" title="Xuất CSV"><i class="fas fa-download"></i></button>
                            <button class="btn-soft" id="btnRefreshDocs" title="Tải lại"><i class="fas fa-rotate"></i></button>
                <button class="btn-soft" id="btnDensity" title="Chuyển mật độ (Ctrl+D)"><i class="fas fa-layer-group"></i></button>
                            <button class="btn-soft" id="btnToggleDark" title="Chế độ sáng/tối"><i class="fas fa-moon"></i></button>
                        </div>
                    </div>
                    <div class="stats-grid" id="docStats">
                        <div class="stat-card"><div class="stat-icon bg-blue"><i class="fas fa-inbox"></i></div><div class="stat-meta"><div class="stat-label">Văn bản đến</div><div class="stat-value" id="statIncoming">0</div></div><div class="stat-spark"></div></div>
                        <div class="stat-card"><div class="stat-icon bg-indigo"><i class="fas fa-paper-plane"></i></div><div class="stat-meta"><div class="stat-label">Văn bản đi</div><div class="stat-value" id="statOutgoing">0</div></div><div class="stat-spark"></div></div>
                        <div class="stat-card"><div class="stat-icon bg-amber"><i class="fas fa-hourglass-half"></i></div><div class="stat-meta"><div class="stat-label">Chờ xử lý</div><div class="stat-value" id="statPending">0</div></div></div>
                        <div class="stat-card"><div class="stat-icon bg-emerald"><i class="fas fa-check-circle"></i></div><div class="stat-meta"><div class="stat-label">Hoàn thành</div><div class="stat-value" id="statDone">0</div></div></div>
                    </div>
                    <div class="doc-tabs" role="tablist">
                        <button class="doc-tab active" data-view="incoming" id="tabIncoming"><i class="fas fa-download"></i> Văn bản đến</button>
                        <button class="doc-tab" data-view="outgoing" id="tabOutgoing"><i class="fas fa-upload"></i> Văn bản đi</button>
                    </div>
                    <div class="filter-bar">
                        <div class="filter-search"><i class="fas fa-search"></i><input id="docSearch" placeholder="Tìm số, nội dung, cơ quan ban hành..."/><button class="clear-btn" id="clearDocSearch" aria-label="Xóa tìm kiếm">&times;</button></div>
                        <div class="filter-items">
                            <select id="filterStatusModern" class="sel"><option value="">Tất cả trạng thái</option><option value="processing">Chờ xử lý</option><option value="completed">Đã hoàn thành</option><option value="overdue">Quá hạn</option></select>
                            <select id="filterAgencyModern" class="sel"><option value="">Tất cả cơ quan</option></select>
                            <input type="date" id="filterFromModern" class="date" aria-label="Từ ngày" />
                            <input type="date" id="filterToModern" class="date" aria-label="Đến ngày" />
                            <div class="quick-chips" id="quickChipsModern">
                                <button data-chip="overdue" class="chip" title="Chỉ văn bản quá hạn">Quá hạn</button>
                                <button data-chip="pending" class="chip" title="Đang chờ xử lý">Chờ xử lý</button>
                                <button data-chip="hasAttachment" class="chip" title="Có tệp đính kèm">Có tệp</button>
                            </div>
                        </div>
                    </div>
                    <div class="doc-table-wrapper">
                        <table class="doc-table" id="modernDocTable"><thead><tr>
                            <th class="th-indicator" title="Tiến độ / hạn"></th>
                            <th>Số</th>
                            <th>Ngày</th>
                            <th>Nội dung</th>
                            <th>Cơ quan &amp; Ý kiến</th>
                            <th>Thực hiện</th>
                            <th>Hạn</th>
                            <th>Trạng thái</th>
                            <th aria-label="Thao tác"></th>
                        </tr></thead><tbody id="modernDocTbody"></tbody></table>
                        <div class="empty-state" id="docEmptyState" hidden><i class="fas fa-folder-open"></i><p>Không có văn bản phù hợp bộ lọc</p></div>
                    </div>
                    <div id="docPaginationModern" style="margin-top:8px;display:flex;justify-content:flex-end;gap:4px;flex-wrap:wrap"></div>
                `;
                host.prepend(shell);
                // Events
                shell.querySelector('#tabIncoming')?.addEventListener('click',()=>this.switchModernTab('incoming'));
                shell.querySelector('#tabOutgoing')?.addEventListener('click',()=>this.switchModernTab('outgoing'));
                // Always open modal (permission handled inside modal for save action)
                shell.querySelector('#btnAddDoc')?.addEventListener('click',()=>{ try { showAddDocumentModal?.(this.currentTab); } catch(e){ console.warn('Open add document modal failed', e);} });
                shell.querySelector('#btnExportDocs')?.addEventListener('click',()=> this.exportToExcel?.());
                shell.querySelector('#btnRefreshDocs')?.addEventListener('click',()=> this.loadDocumentsForTab?.(this.currentTab));
                shell.querySelector('#btnDensity')?.addEventListener('click',()=>{ const compact = document.body.classList.toggle('density-compact'); localStorage.setItem('pref:density', compact? 'compact':'normal'); });
                shell.querySelector('#clearDocSearch')?.addEventListener('click',()=>{ const inp=shell.querySelector('#docSearch'); if(inp){inp.value=''; this.filters.search=''; this.loadDocuments(); this.saveViewState(); }});
                shell.querySelector('#docSearch')?.addEventListener('input', this.debounce(e=>{ this.filters.search=e.target.value; this.currentPage=1; this.loadDocuments(); this.saveViewState(); },300));
                shell.querySelectorAll('#quickChipsModern .chip').forEach(ch=>{
                        ch.addEventListener('click',()=>{
                                ch.classList.toggle('active');
                                const key=ch.getAttribute('data-chip');
                                if(key==='overdue') this.filters.overdueOnly=ch.classList.contains('active');
                                if(key==='hasAttachment') this.filters.hasAttachment=ch.classList.contains('active');
                                if(key==='pending') { this.filters.status = ch.classList.contains('active') ? 'processing' : ''; const s = shell.querySelector('#filterStatusModern'); if(s){ if(this.filters.status) s.value='processing'; else if(s.value==='processing') s.value=''; } }
                                this.currentPage=1; this.loadDocuments(); this.saveViewState();
                        });
                });
                shell.querySelector('#filterStatusModern')?.addEventListener('change',e=>{ this.filters.status=e.target.value; this.currentPage=1; this.loadDocuments(); this.saveViewState();});
                shell.querySelector('#filterAgencyModern')?.addEventListener('change',e=>{ this.filters.organization=e.target.value; this.currentPage=1; this.loadDocuments(); this.saveViewState();});
                shell.querySelector('#filterFromModern')?.addEventListener('change',e=>{ this.filters.fromDate=e.target.value; this.currentPage=1; this.loadDocuments(); this.saveViewState();});
                shell.querySelector('#filterToModern')?.addEventListener('change',e=>{ this.filters.toDate=e.target.value; this.currentPage=1; this.loadDocuments(); this.saveViewState();});
        }

        switchModernTab(tab) {
                this.currentTab = tab;
                document.querySelectorAll('.doc-tab').forEach(t=>t.classList.remove('active'));
                document.querySelector(`.doc-tab[data-view="${tab}"]`)?.classList.add('active');
                this.currentPage=1; this.loadDocumentsForTab(tab); this.saveViewState();
        }

    // Đảm bảo đang ở đúng tab trước khi render (dùng khi vừa tạo văn bản)
    ensureTab(tab) {
        if(this.currentTab===tab) return;
        // Nếu có nút tab modern thì dùng switchModernTab để đồng bộ UI
        if(document.querySelector(`.doc-tab[data-view="${tab}"]`)){
            this.switchModernTab(tab);
        } else {
            // Legacy: chỉ set và reload
            this.currentTab = tab;
            try{ this.loadDocumentsForTab(tab); }catch(e){ console.warn('ensureTab load fail', e); }
        }
    }

    /* ---------------- Simple Table Shell (fallback) ---------------- */
    ensureSimpleTableShell() {
        console.log('[Documents] ensureSimpleTableShell called');
        
        // Always create if dashboard containers detected, regardless of existing shell
        const legacyIncoming = document.getElementById('incoming-table-body');
        const legacyOutgoing = document.getElementById('outgoing-table-body');
        
        console.log('[Documents] Legacy containers found:', {
            incoming: !!legacyIncoming,
            outgoing: !!legacyOutgoing
        });
        
        if(!legacyIncoming && !legacyOutgoing) {
            console.log('[Documents] No legacy containers found, skipping simple shell');
            return; // không phải legacy
        }
        
        // Remove existing shell to recreate fresh
        const existing = document.getElementById('docSimpleShell');
        if(existing) existing.remove();
        
        // Ẩn hoàn toàn khu vực legacy để tránh CSS cũ ảnh hưởng
        try { legacyIncoming?.closest('.documents-content')?.classList.add('hidden'); } catch(_){ }
        try { legacyIncoming?.closest('.documents-content')?.style.setProperty('display','none','important'); } catch(_){ }
        try { legacyOutgoing?.closest('.documents-content')?.style.setProperty('display','none','important'); } catch(_){ }
        let host = document.getElementById('documents-incoming')?.parentElement || 
                   document.getElementById('documents-outgoing')?.parentElement || 
                   document.getElementById('dashboard-overview') ||
                   document.getElementById('documents') ||
                   document.querySelector('.documents-content') ||
                   document.querySelector('#dashboard-overview');
        
        if(!host){
            console.warn('[Documents] Vẫn không tìm thấy host, tạo container mới');
            host = document.createElement('div');
            host.id = 'documents-host';
            host.style.cssText = 'margin:20px 0;padding:16px;background:#fff;border-radius:8px;border:1px solid #e2e8f0;';
            const main = document.querySelector('main, #main, .main-content, .content, #dashboard-overview, body');
            if(main) main.appendChild(host); else document.body.appendChild(host);
        }
        
        console.log('[Documents] Using host container:', host.id || host.tagName);
        
        // Force create shell even if host is not ideal
        if(!host) {
            console.error('[Documents] No host found, creating fallback in body');
            host = document.body;
        }
        
        const shell = document.createElement('div');
        shell.id = 'docSimpleShell';
        console.log('[Documents] Created shell element with ID:', shell.id);
        
        shell.innerHTML = `
            <div class="doc-simple-header">
                <div class="doc-simple-tabs" role="tablist">
                    <button type="button" class="ds-tab active" data-dstab="incoming">Văn bản đến</button>
                    <button type="button" class="ds-tab" data-dstab="outgoing">Văn bản đi</button>
                    <button type="button" class="ds-add" id="dsAddBtn">+ Thêm</button>
                </div>
            </div>
            <div class="doc-simple-table-wrapper">
                <table class="doc-simple-table" aria-describedby="Bảng văn bản" id="docSimpleTable">
                    <thead id="docSimpleHead"></thead>
                    <tbody id="docSimpleBody"><tr><td style="padding:12px">Đang tải...</td></tr></tbody>
                </table>
            </div>`;
        host.insertBefore(shell, host.firstChild);
        console.log('[Documents] Shell inserted into DOM, host children count:', host.children.length);
        
        // Style tối thiểu tách khỏi CSS cũ
        if(!document.getElementById('docSimpleStyles')){
            const st = document.createElement('style');
            st.id='docSimpleStyles';
            st.textContent = `#docSimpleShell{display:block!important;visibility:visible!important;position:relative;z-index:100;margin:20px 0;background:#fff;padding:16px;border-radius:8px;border:1px solid #e2e8f0;box-shadow:0 2px 8px rgba(0,0,0,0.1);max-width:100%;overflow:visible} .doc-simple-table{width:100%!important;border-collapse:collapse;font-size:14px;background:#fff;display:table!important;table-layout:auto} .doc-simple-table th{background:#f1f5f9;text-align:left;padding:8px 10px;font-weight:600;border-bottom:1px solid #e2e8f0;white-space:nowrap} .doc-simple-table td{padding:6px 10px;border-bottom:1px solid #f1f5f9;vertical-align:top;word-wrap:break-word} .doc-simple-table tbody tr:hover{background:#f8fafc} .doc-simple-tabs{display:flex!important;gap:4px;margin-bottom:10px;flex-wrap:wrap} .doc-simple-tabs .ds-tab{padding:8px 14px;border:1px solid #cbd5e1;background:#fff;border-radius:6px;cursor:pointer;font-weight:500;transition:all 0.2s} .doc-simple-tabs .ds-tab.active{background:#1d4ed8;color:#fff;border-color:#1d4ed8} .doc-simple-tabs .ds-tab:hover:not(.active){background:#f1f5f9} .doc-simple-header{margin:12px 0 4px} .ds-add{margin-left:auto;background:#059669;color:#fff;border:1px solid #059669;padding:8px 14px;border-radius:6px;cursor:pointer;font-weight:600;transition:background 0.2s} .ds-add:hover{background:#047857} .doc-simple-tabs{width:100%;} .doc-simple-tabs button{display:flex;align-items:center} .ds-act{background:#f8fafc;border:1px solid #e2e8f0;padding:4px 8px;border-radius:4px;font-weight:600;cursor:pointer;font-size:12px;transition:all 0.2s} .ds-act:hover{background:#e2e8f0} @media (max-width:760px){.doc-simple-table{font-size:12px}.doc-simple-table th,.doc-simple-table td{padding:4px 6px}}`;
            document.head.appendChild(st);
        }
        // Tab events
        shell.querySelectorAll('.ds-tab').forEach(btn=>btn.addEventListener('click',()=>{
            shell.querySelectorAll('.ds-tab').forEach(b=>b.classList.remove('active'));
            btn.classList.add('active');
            this.currentTab = btn.getAttribute('data-dstab');
            this.loadDocumentsForTab(this.currentTab);
        }));
        shell.querySelector('#dsAddBtn')?.addEventListener('click',()=>{
            try { showAddDocumentModal(this.currentTab); } catch(e){ console.warn('Open modal fail', e);} 
        });
        console.log('[Documents] Simple table shell created');
        
        // Debug: Verify shell is in DOM
        setTimeout(() => {
            const shellCheck = document.getElementById('docSimpleShell');
            const tableCheck = document.getElementById('docSimpleTable');
            console.log('[Documents] Shell verification:', {
                shellExists: !!shellCheck,
                tableExists: !!tableCheck,
                shellVisible: shellCheck ? shellCheck.offsetWidth > 0 : false,
                tableVisible: tableCheck ? tableCheck.offsetWidth > 0 : false
            });
        }, 100);
        
        // Always auto-switch to incoming to show the new format
        setTimeout(()=>{
            const incomingTab = shell.querySelector('[data-dstab="incoming"]');
            if(incomingTab) {
                console.log('[Documents] Auto-clicking incoming tab to show new format');
                incomingTab.click();
            }
        }, 50);
    }

    initDarkModeToggle() {
        const btn=document.getElementById('btnToggleDark'); if(!btn) return;
        const apply=()=>{ if(localStorage.getItem('pref:dark')==='1') document.body.classList.add('dark'); else document.body.classList.remove('dark'); };
        apply();
        btn.addEventListener('click',()=>{ const cur=localStorage.getItem('pref:dark')==='1'; localStorage.setItem('pref:dark',cur?'0':'1'); apply(); });
        // restore density preference
        const dPref = localStorage.getItem('pref:density'); if(dPref==='compact') document.body.classList.add('density-compact');
        // shortcut Ctrl+D
        document.addEventListener('keydown',(e)=>{ if(e.ctrlKey && e.key.toLowerCase()==='d'){ e.preventDefault(); document.getElementById('btnDensity')?.click(); }});
    }

    initializeEventListeners() {
        // Tab switching
        document.querySelectorAll('.documents-tabs .tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchTab(e.target.getAttribute('data-tab'));
            });
        });

        // Add document button (RBAC)
        const addBtn = document.getElementById('addDocumentBtn');
        if (addBtn) {
            const canCreate = window.storageManager?.can?.('create','document');
            if (!canCreate) {
                // Keep button clickable so UI can show form; indicate no-perm visually
                addBtn.classList.add('no-perm');
                addBtn.title = 'Bạn không có quyền tạo văn bản';
            }
            addBtn.addEventListener('click', () => {
                // Always open form; permission to save is handled inside the modal
                if (typeof showAddDocumentModal === 'function') {
                    showAddDocumentModal(this.currentTab);
                }
            });
        }

        // Search functionality
        const searchInput = document.getElementById('documentSearch');
        if (searchInput) {
            searchInput.addEventListener('input', this.debounce((e) => {
                this.filters.search = e.target.value;
                this.currentPage = 1;
                this.loadDocuments();
                this.showSearchSuggestions(e.target.value);
                this.saveViewState();
            }, 300));

            searchInput.addEventListener('blur', () => {
                setTimeout(() => {
                    const ss = document.getElementById('searchSuggestions');
                    if (ss) ss.style.display = 'none';
                }, 200);
            });
        }

        // Filter controls
        this.initializeFilters();

        // Table sorting
        this.initializeTableSorting();

    // Export dropdown
        this.initializeExportDropdown();
    }

    // Get the latest non-draft approval entry
    getLatestApproval(doc) {
        if (!doc || !Array.isArray(doc.approvals) || doc.approvals.length === 0) return null;
        const finalized = doc.approvals.filter(a => !a.draft);
        const arr = finalized.length ? finalized : doc.approvals;
        // return the most recent by time
        return arr.slice().sort((a,b)=>new Date(b.at)-new Date(a.at))[0];
    }

    // Map internal status to label
    formatApprovalLabel(status) {
        const map = { approved: 'Đã duyệt', needs_changes: 'Trả lại', rejected: 'Từ chối' };
        return map[status] || '';
    }

    // Build display HTML for the directive column that wraps long content
    getDirectiveTextForDisplay(doc) {
        const latest = this.getLatestApproval(doc);
        const label = latest ? this.formatApprovalLabel(latest.status) : '';
    const mainText = (latest && latest.comment) ? latest.comment : (doc.direction || '');
    const suffix = label ? ` <span style="color:#6b7280">(${label})</span>` : '';
    // Preserve line breaks but allow clamp (use <br> instead of white-space: pre-wrap)
    const safe = (mainText || '').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\n/g,'<br>');
    return `<div class="clamp-2" style="word-break:break-word;">${safe}${suffix}</div>`;
    }

    initializeFilters() {
        const statusFilter = document.getElementById('statusFilter');
        const organizationFilter = document.getElementById('organizationFilter');
        const fromDateFilter = document.getElementById('fromDateFilter');
        const toDateFilter = document.getElementById('toDateFilter');

        if (statusFilter) {
            statusFilter.addEventListener('change', (e) => {
                this.filters.status = e.target.value;
                this.currentPage = 1;
                this.loadDocuments();
                this.saveViewState();
            });
        }

        if (organizationFilter) {
            organizationFilter.addEventListener('change', (e) => {
                this.filters.organization = e.target.value;
                this.currentPage = 1;
                this.loadDocuments();
                this.saveViewState();
            });
        }

        if (fromDateFilter) {
            fromDateFilter.addEventListener('change', (e) => {
                this.filters.fromDate = e.target.value;
                this.currentPage = 1;
                this.loadDocuments();
                this.saveViewState();
            });
        }

        if (toDateFilter) {
            toDateFilter.addEventListener('change', (e) => {
                this.filters.toDate = e.target.value;
                this.currentPage = 1;
                this.loadDocuments();
                this.saveViewState();
            });
        }
    }

    initializeTableSorting() {
        document.querySelectorAll('.sortable').forEach(header => {
            header.addEventListener('click', () => {
                let sortField = header.getAttribute('data-sort');
                if (this.sortField === sortField) {
                    this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
                } else {
                    this.sortField = sortField;
                    this.sortDirection = 'asc';
                }
                this.updateSortIndicators();
                this.loadDocuments();
                this.saveViewState();
            });
        });
    }

    initializeExportDropdown() {
        const dropdownToggle = document.querySelector('.dropdown-toggle');
        if (dropdownToggle) {
            dropdownToggle.addEventListener('click', (e) => {
                e.stopPropagation();
                this.toggleExportDropdown();
            });
        }

        // Close dropdown when clicking outside
        document.addEventListener('click', () => {
            const dropdown = document.getElementById('exportDropdown');
            if (dropdown) {
                dropdown.classList.remove('show');
            }
        });
    }

    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    switchTab(tabName) {
        this.currentTab = tabName;
        this.currentPage = 1;
        
        // Update tab buttons
        document.querySelectorAll('.documents-tabs .tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`.documents-tabs [data-tab="${tabName}"]`).classList.add('active');

        // Update content
    document.querySelectorAll('.documents-content .tab-content').forEach(content => {
            content.classList.remove('active');
        });
    // Current markup uses ids: documents-incoming / documents-outgoing
    const container = document.getElementById(`documents-${tabName}`) || document.getElementById(`${tabName}-documents`);
    if (container) container.classList.add('active');

        this.loadDocuments();
        this.updateDocumentStats();
    }

    loadDocuments() {
        this.loadDocumentsForTab(this.currentTab);
    }

    loadDocumentsForTab(tabName) {
        console.log('[Documents] loadDocumentsForTab called with:', tabName);
        // Ensure currentTab is set
        if (tabName) this.currentTab = tabName;
        
        // Always force simple shell when legacy containers exist (dashboard environment)
        const hasLegacy = document.getElementById('incoming-table-body') || document.getElementById('outgoing-table-body');
        if(hasLegacy){
            console.log('[Documents] Dashboard legacy containers detected, ensuring simple shell');
            this.ensureSimpleTableShell();
        }
        
        // If backend API is available (PHP session user injected), prefer remote fetch
        const hasBackend = typeof window.USER_DATA !== 'undefined' || document.querySelector('meta[name="backend-enabled"]');
        // If we've detected backend errors recently, prefer local only
        const backendOk = (typeof window.DOCS_BACKEND_OK === 'undefined') ? true : !!window.DOCS_BACKEND_OK;
        if (hasBackend && backendOk) {
            this.fetchDocumentsFromServer(tabName).then(result => {
                const { docs, total } = result;
                console.log('[Documents] Fetched from server:', docs.length, 'documents for', tabName);
                const startIndex = (this.currentPage - 1) * this.itemsPerPage;
                const endIndex = startIndex + this.itemsPerPage;
                const paginatedDocs = docs.slice(startIndex, endIndex);
                this.renderDocumentsTable(paginatedDocs, tabName);
                this.renderPagination(total, tabName);
                this.checkOverdueDocuments(docs);
                this.highlightRowsByDeadline();
                this.renderQuickFilterChips();
            }).catch(err => {
                console.warn('Remote documents load failed, fallback to local', err);
                // mark backend as unhealthy for short-term to avoid repeated failing requests
                window.DOCS_BACKEND_OK = false;
                this._loadDocumentsLocal(tabName);
            });
        } else {
            this._loadDocumentsLocal(tabName);
        }
    }

    _loadDocumentsLocal(tabName){
        const documents = storage.getDocuments();
        let docs = tabName === 'incoming' ? documents.incoming : documents.outgoing;
        docs = this.applyFilters(docs);
        docs = this.applySorting(docs);
        const totalItems = docs.length;
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        const paginatedDocs = docs.slice(startIndex, endIndex);
        this.renderDocumentsTable(paginatedDocs, tabName);
        this.renderPagination(totalItems, tabName);
        this.checkOverdueDocuments(docs);
        this.highlightRowsByDeadline();
        this.renderQuickFilterChips();
    }

    async fetchDocumentsFromServer(tabName){
        const params = new URLSearchParams();
        params.set('path','documents');
        params.set('direction', tabName==='outgoing'?'outgoing':'incoming');
        if (this.filters.search) params.set('search', this.filters.search);
        // Basic pagination done client-side after pulling up to limit; request larger limit
        params.set('limit','500');
    // Determine relative path to api.php (dashboard is in /pages/ so need ../project/)
    const apiBase = window.DOC_API_BASE || (window.location.pathname.includes('/pages/') ? '../project/api.php' : 'project/api.php');
        try{
            const resp = await fetch(`${apiBase}?${params.toString()}`, { credentials:'same-origin' });
            if(resp.status === 401){
                showNotification('Phiên đăng nhập hết hạn, vui lòng đăng nhập lại', 'error');
                setTimeout(()=>{ window.location.href='index.php'; }, 1200);
                throw new Error('Unauthorized');
            }
            if(!resp.ok) throw new Error('HTTP '+resp.status);
            let docs = await resp.json();
            // successful roundtrip
            window.DOCS_BACKEND_OK = true;
            if(!Array.isArray(docs)) docs = [];
            // Map backend fields to UI model
            docs = docs.map(d=>this.mapServerDoc(d));
            // Apply remaining client filters/sort (status, org, date range)
            docs = this.applyFilters(docs);
            docs = this.applySorting(docs);
            return { docs, total: docs.length };
        }catch(e){
            // mark backend unhealthy and rethrow
            window.DOCS_BACKEND_OK = false;
            throw e;
        }
    }

    mapServerDoc(d){
        console.log('[Documents] Mapping server doc:', d);
        const mapped = {
            id: d.id,
            number: d.document_number,
            incomingNumber: d.direction==='incoming'? d.document_number : undefined,
            // Prefer document_date; fallback to received_date so legacy date column is not empty
            date: d.document_date || d.received_date || null,
            receivedDate: d.received_date,
            summary: d.title,
            organization: d.direction==='incoming'? d.sender : d.receiver,
            issuer: d.sender,
            recipient: d.receiver,
            direction: d.direction,
            status: d.status === 'approved'? 'completed': (d.status||'processing'),
            priority: d.priority,
            // placeholders for fields only in local model
            deadline: d.deadline || null,
            implementer: d.assigned_to_name || '',
            attachments: d.file_path ? [{ id:'srv_'+d.id, name: d.file_path.split('/').pop(), size: d.file_size||0 }] : []
        };
        console.log('[Documents] Mapped to:', mapped);
        return mapped;
    }

    // Optimistic prepend of a freshly created doc so user sees it immediately
    optimisticInsert(type, doc){
        try {
            const tabName = this.currentTab;
            if ((type==='incoming' && tabName!=='incoming') || (type==='outgoing' && tabName!=='outgoing')) return; // only if same tab
            // Apply current filters to decide visibility
            let list = [doc];
            list = this.applyFilters(list);
            if(!list.length){
                // Nếu bộ lọc hiện tại ẩn văn bản mới => thông báo cho người dùng
                try { showNotification('Văn bản mới đã được tạo nhưng đang bị ẩn bởi bộ lọc hiện tại', 'info'); } catch(_){ }
                return; // Không render tạm tránh lệch tiêu chí lọc
            }
            // Merge with current rendered docs (we don't have direct cache, so re-pull and unshift)
            const documents = storage.getDocuments();
            let docs = tabName==='incoming'? documents.incoming.slice(): documents.outgoing.slice();
            // Avoid duplicate if already present
            if(!docs.find(d=>d.id===doc.id)) docs.unshift(doc);
            // Apply filters/sort/pagination again
            docs = this.applyFilters(docs);
            docs = this.applySorting(docs);
            const totalItems = docs.length;
            const paginated = docs.slice(0, this.itemsPerPage);
            this.renderDocumentsTable(paginated, tabName);
            this.renderPagination(totalItems, tabName);
        } catch(e){ console.warn('optimisticInsert error', e); }
    }

    applyFilters(docs) {
        return docs.filter(doc => {
            // Search filter
            if (this.filters.search) {
                const searchTerm = this.filters.search.toLowerCase();
                const numberStr = String(doc.number || doc.incomingNumber || '').toLowerCase();
                const summaryStr = String(doc.summary || '').toLowerCase();
                const orgStr = String(doc.organization || doc.issuer || '').toLowerCase();
                const matchesSearch = numberStr.includes(searchTerm) || summaryStr.includes(searchTerm) || orgStr.includes(searchTerm);
                if (!matchesSearch) return false;
            }

            // Status filter
            if (this.filters.status && doc.status !== this.filters.status) {
                return false;
            }

            // Organization filter
            if (this.filters.organization && (doc.organization||doc.issuer) !== this.filters.organization) {
                return false;
            }

            // Date range filter
            if (this.filters.fromDate) {
                const docDate = new Date(doc.date || doc.issueDate || doc.receivedDate);
                const fromDate = new Date(this.filters.fromDate);
                if (docDate < fromDate) return false;
            }

            if (this.filters.toDate) {
                const docDate = new Date(doc.date || doc.issueDate || doc.receivedDate);
                const toDate = new Date(this.filters.toDate);
                if (docDate > toDate) return false;
            }

            // Overdue-only quick filter (by deadline date)
            if (this.filters.overdueOnly) {
                if (!doc.deadline) return false;
                const d = new Date(doc.deadline);
                const today = new Date();
                const dd = new Date(d.getFullYear(), d.getMonth(), d.getDate());
                const td = new Date(today.getFullYear(), today.getMonth(), today.getDate());
                if (dd - td >= 0) return false;
            }

            // Has attachment quick filter
            if (this.filters.hasAttachment) {
                const hasAtt = !!(doc.attachmentName || (Array.isArray(doc.attachments) && doc.attachments.length) || doc.attachmentDataUrl);
                if (!hasAtt) return false;
            }

            return true;
        });
    }

    applySorting(docs) {
        return docs.sort((a, b) => {
            let aValue, bValue;

            switch (this.sortField) {
                case 'number':
                    aValue = a.number || a.incomingNumber || '';
                    bValue = b.number || b.incomingNumber || '';
                    break;
                case 'date':
                    aValue = new Date(a.date || a.issueDate || a.receivedDate || 0);
                    bValue = new Date(b.date || b.issueDate || b.receivedDate || 0);
                    break;
                case 'deadline':
                    aValue = a.deadline ? new Date(a.deadline) : new Date(8640000000000000);
                    bValue = b.deadline ? new Date(b.deadline) : new Date(8640000000000000);
                    break;
                case 'summary':
                    aValue = String(a.summary||'').toLowerCase();
                    bValue = String(b.summary||'').toLowerCase();
                    break;
                case 'organization':
                    aValue = String(a.organization||a.issuer||'').toLowerCase();
                    bValue = String(b.organization||b.issuer||'').toLowerCase();
                    break;
                default:
                    return 0;
            }

            if (aValue < bValue) {
                return this.sortDirection === 'asc' ? -1 : 1;
            }
            if (aValue > bValue) {
                return this.sortDirection === 'asc' ? 1 : -1;
            }
            return 0;
        });
    }

    renderDocumentsTable(docs, tabName) {
        // Simple shell path ưu tiên
        const simpleHead = document.getElementById('docSimpleHead');
        const simpleBody = document.getElementById('docSimpleBody');
        if(simpleHead && simpleBody){
            if(tabName==='incoming'){
                // Cấu trúc cột yêu cầu: TT, Số hiệu, Ngày đến, Trích yếu, Ý kiến chỉ đạo, Thực hiện, Thao tác
                simpleHead.innerHTML = `<tr><th style="width:56px">TT</th><th>Số hiệu</th><th>Ngày đến</th><th>Trích yếu</th><th>Ý kiến chỉ đạo</th><th>Thực hiện</th><th style="width:70px">...</th></tr>`;
                const offset = (this.currentPage - 1) * this.itemsPerPage;
                simpleBody.innerHTML = docs.length? docs.map((d,i)=>{
                    const directive = (d.direction_comment||d.directionText||d.direction||'').toString().replace(/</g,'&lt;');
                    return `<tr data-id="${d.id}" data-type="incoming">`
                        + `<td>${offset + i + 1}</td>`
                        + `<td>${(d.number||d.incomingNumber||'').toString().replace(/</g,'&lt;')}</td>`
                        + `<td>${d.date?new Date(d.date).toLocaleDateString('vi-VN'):''}</td>`
                        + `<td>${(d.summary||'').replace(/</g,'&lt;')}</td>`
                        + `<td>${directive||''}</td>`
                        + `<td>${(d.implementer||'')}</td>`
                        + `<td><button type="button" class="ds-act" aria-label="Thao tác" data-actions="${d.id}">…</button></td>`
                        + `</tr>`;
                }).join('') : '<tr><td colspan="7" style="padding:12px;color:#64748b">Không có văn bản</td></tr>';
            } else {
                simpleHead.innerHTML = `<tr><th>Số hiệu</th><th>Ngày gửi</th><th>Trích yếu</th><th>Nơi nhận</th><th>Người ký</th><th>Người thực hiện</th><th>Trạng thái</th><th>Thao tác</th></tr>`;
                simpleBody.innerHTML = docs.length? docs.map(d=>`<tr data-id="${d.id}"><td>${d.number||''}</td><td>${d.date?new Date(d.date).toLocaleDateString('vi-VN'):''}</td><td>${(d.summary||'').replace(/</g,'&lt;')}</td><td>${(d.recipient||'').replace(/</g,'&lt;')}</td><td>${(d.signer||'')}</td><td>${(d.implementer||'')}</td><td>${(d.status||'')}</td><td><button class="btn btn-sm" data-view="${d.id}">Xem</button></td></tr>`).join('') : '<tr><td colspan="8" style="padding:12px;color:#64748b">Không có văn bản</td></tr>';
            }
            // Bind view buttons
            simpleBody.querySelectorAll('button[data-view]')?.forEach(btn=>btn.addEventListener('click',()=>{ try { this.viewDocument?.(btn.getAttribute('data-view')); } catch(e){ console.warn('View fail', e);} }));
            // Bind action menus for incoming
            simpleBody.querySelectorAll('button[data-actions]')?.forEach(btn=>btn.addEventListener('click',(e)=>{ e.stopPropagation(); openDocActionsMenu(btn.getAttribute('data-actions'),'incoming', btn); }));
            console.log('[Documents] Simple table rendered', docs.length, 'rows for', tabName);
            return; // Skip legacy/modern paths
        }
        // Modern body rendering
        const modernBody = document.getElementById('modernDocTbody');
        if(modernBody){
            modernBody.innerHTML = docs.map(d=>this.renderModernRow(d,tabName)).join('');
            if(!docs.length) document.getElementById('docEmptyState')?.removeAttribute('hidden'); else document.getElementById('docEmptyState')?.setAttribute('hidden','hidden');
            this.attachModernRowHandlers(modernBody);
            this.updateModernStats();
            this.renderModernPagination();
            console.log('[Documents] Rendered modern rows:', modernBody.querySelectorAll('tr').length);
            return;
        }
        let legacy = document.getElementById(`${tabName}-documents`) || document.getElementById(`documents-${tabName}`);
        // New: support dashboard legacy tbody ids
        if(!legacy){
            legacy = tabName==='incoming' ? document.getElementById('incoming-table-body') : document.getElementById('outgoing-table-body');
        }
        if(legacy){
            try { console.log('[Documents] Legacy container target for', tabName, '->', legacy.id); } catch(_){ }
            if(tabName==='incoming'){
                legacy.innerHTML = docs.map(d=>`<tr data-id="${d.id}" data-type="${tabName}">`
                    + `<td>${d.number||d.incomingNumber||''}</td>`
                    + `<td>${d.date?new Date(d.date).toLocaleDateString('vi-VN'):''}</td>`
                    + `<td>${(d.summary||'').replace(/</g,'&lt;')}</td>`
                    + `<td>${(d.organization||d.issuer||d.recipient||'').replace(/</g,'&lt;')}</td>`
                    + `<td>${(d.direction_comment||d.directionText||d.direction||'').replace(/</g,'&lt;')}</td>`
                    + `<td>${(d.implementer||'')}</td>`
                    + `<td>${d.deadline? new Date(d.deadline).toLocaleDateString('vi-VN'):''}</td>`
                    + `<td><button class="btn btn-sm" data-view="${d.id}">Xem</button></td>`
                    + `</tr>`).join('');
            } else {
                console.log('[Documents][RenderLegacyOutgoing] docs length before render:', docs.length, docs);
                legacy.innerHTML = docs.map(d=>`<tr data-id="${d.id}" data-type="${tabName}">`
                    + `<td>${d.number||''}</td>`
                    + `<td>${(d.summary||'').replace(/</g,'&lt;')}</td>`
                    + `<td>${(d.recipient||'').replace(/</g,'&lt;')}</td>`
                    + `<td>${(d.signer||'')}</td>`
                    + `<td>${(d.implementer||'')}</td>`
                    + `<td>${d.date?new Date(d.date).toLocaleDateString('vi-VN'):''}</td>`
                    + `<td>${(d.status||'')}</td>`
                    + `<td><button class="btn btn-sm" data-view="${d.id}">Xem</button></td>`
                    + `</tr>`).join('');
                console.log('[Documents][RenderLegacyOutgoing] tbody rows now:', legacy.querySelectorAll('tr').length);
                // Force display in case CSS hidden
                try { legacy.closest('table')?.removeAttribute('hidden'); legacy.closest('.tab-content')?.classList.add('active'); } catch(_){ }
                if(legacy.querySelectorAll('tr').length===0){
                    console.warn('[Documents][RenderLegacyOutgoing] Row render failed, raw HTML snippet:', legacy.innerHTML.slice(0,200));
                }
            }
            // Simple click binding
            legacy.querySelectorAll('button[data-view]')?.forEach(btn=>{
                btn.addEventListener('click', e=>{ const id = btn.getAttribute('data-view'); try{ documentsManager.viewDocument(id); }catch(err){ console.warn('View doc failed', err);} });
            });
            console.log('[Documents] Legacy render complete for', tabName);
        } else {
            console.warn('[Documents] Không tìm thấy container render (modern hay legacy) – sẽ chờ DOM.');
            this._pendingRenders = this._pendingRenders || {};
            this._pendingRenders[tabName] = docs;
            if(!this._renderPoll){
                let attempts = 0;
                this._renderPoll = setInterval(()=>{
                    attempts++;
                    const any = document.getElementById('modernDocTbody') || document.getElementById('incoming-table-body') || document.getElementById('outgoing-table-body');
                    if(any){
                        const pend = { ...this._pendingRenders };
                        this._pendingRenders = {};
                        Object.entries(pend).forEach(([t, ds])=>{ try { this.renderDocumentsTable(ds, t); } catch(e){ console.error('Deferred render failed', e);} });
                    }
                    if(any || attempts>30){
                        clearInterval(this._renderPoll);
                        this._renderPoll = null;
                        if(!any) console.warn('[Documents] Hết thời gian chờ container render.');
                    }
                }, 200);
            }
        }
    // Mobile card support could be adapted to modern layout if desired (currently skipped)
    }

    renderModernRow(doc, tabName){
        const indicator = this.buildIndicatorBar(doc);
        if(tabName==='incoming'){
            return `<tr data-id="${doc.id}" data-type="${tabName}" class="doc-row">`
                + indicator
                + this.buildNumberCell(doc, tabName)
                + this.buildDateCell(doc)
                + this.buildSummaryCell(doc)
                + this.buildOrganizationAndDirectiveCell(doc)
                + this.buildImplementerCell(doc)
                + this.buildDeadlineCell(doc)
                + this.buildStatusCell(doc)
                + this.buildActionsCell(doc)
                + `</tr>`;
        }
        // Outgoing layout parallels incoming for consistency
        return `<tr data-id="${doc.id}" data-type="${tabName}" class="doc-row">`
            + indicator
            + this.buildNumberCell(doc, tabName)
            + this.buildDateCell(doc)
            + this.buildSummaryCell(doc)
            + this.buildOrganizationAndDirectiveCell(doc)
            + this.buildImplementerCell(doc)
            + this.buildDeadlineCell(doc)
            + this.buildStatusCell(doc)
            + this.buildActionsCell(doc)
            + `</tr>`;
    }

    // Force display table as last resort
    forceDisplayTable() {
        console.log('[Documents] Force displaying table');
        
        // Remove any existing shell
        const existing = document.getElementById('docSimpleShell');
        if(existing) existing.remove();
        
        // Create new shell directly in body
        const shell = document.createElement('div');
        shell.id = 'docSimpleShell';
        shell.style.cssText = 'position:fixed;top:100px;left:50%;transform:translateX(-50%);z-index:9999;background:#fff;padding:20px;border-radius:8px;border:1px solid #e2e8f0;box-shadow:0 4px 12px rgba(0,0,0,0.15);max-width:90vw;width:800px;';
        
        shell.innerHTML = `
            <div style="margin-bottom:16px;text-align:center;font-weight:600;color:#1d4ed8;">📄 Quản lý Văn bản - Debug Mode</div>
            <div class="doc-simple-header">
                <div class="doc-simple-tabs" role="tablist">
                    <button type="button" class="ds-tab active" data-dstab="incoming">Văn bản đến</button>
                    <button type="button" class="ds-tab" data-dstab="outgoing">Văn bản đi</button>
                    <button type="button" class="ds-add" id="dsAddBtn">+ Thêm</button>
                </div>
            </div>
            <div class="doc-simple-table-wrapper">
                <table class="doc-simple-table" aria-describedby="Bảng văn bản" id="docSimpleTable">
                    <thead id="docSimpleHead"></thead>
                    <tbody id="docSimpleBody"><tr><td style="padding:12px;text-align:center;color:#64748b;">Đang tải dữ liệu...</td></tr></tbody>
                </table>
            </div>
            <div style="margin-top:16px;text-align:center;">
                <button onclick="document.getElementById('docSimpleShell').remove()" style="padding:8px 16px;background:#ef4444;color:#fff;border:none;border-radius:4px;cursor:pointer;">Đóng</button>
            </div>`;
        
        document.body.appendChild(shell);
        console.log('[Documents] Force shell created and appended to body');
        
        // Load data immediately
        this.loadDocumentsForTab('incoming');
        
        // Add CSS if not exists
        if(!document.getElementById('docSimpleStyles')) {
            const st = document.createElement('style');
            st.id='docSimpleStyles';
            st.textContent = `.doc-simple-table{width:100%;border-collapse:collapse;font-size:14px;background:#fff;margin-top:10px;} .doc-simple-table th{background:#f1f5f9;text-align:left;padding:8px 10px;font-weight:600;border-bottom:1px solid #e2e8f0;} .doc-simple-table td{padding:6px 10px;border-bottom:1px solid #f1f5f9;vertical-align:top;} .doc-simple-table tbody tr:hover{background:#f8fafc;} .doc-simple-tabs{display:flex;gap:4px;margin-bottom:10px;} .doc-simple-tabs .ds-tab{padding:8px 14px;border:1px solid #cbd5e1;background:#fff;border-radius:6px;cursor:pointer;font-weight:500;} .doc-simple-tabs .ds-tab.active{background:#1d4ed8;color:#fff;border-color:#1d4ed8;} .ds-add{margin-left:auto;background:#059669;color:#fff;border:1px solid #059669;padding:8px 14px;border-radius:6px;cursor:pointer;font-weight:600;} .ds-act{background:#f8fafc;border:1px solid #e2e8f0;padding:4px 8px;border-radius:4px;font-weight:600;cursor:pointer;font-size:12px;} @media (max-width:760px){.doc-simple-table{font-size:12px;}}`;
            document.head.appendChild(st);
        }
    }
    buildIndicatorBar(doc){
        const now = Date.now();
        let cls='ok';
        if(doc.deadline){
            const dl = new Date(doc.deadline).getTime();
            if(dl < now) cls='over'; else if(dl - now < 2*86400000) cls='soon';
        }
        return `<td class="col-indicator ${cls}" aria-label="${cls==='over'?'Quá hạn':cls==='soon'?'Sắp đến hạn':'Đúng hạn'}"></td>`;
    }
    buildNumberCell(doc, tab){
        const num = tab==='incoming' ? (doc.number||doc.incomingNumber||'') : (doc.number||'');
    const firstAttName = (Array.isArray(doc.attachments) && doc.attachments.length) ? doc.attachments[0].name : doc.attachmentName;
    const attach = firstAttName ? `<button class="cell-attach" title="Tải tệp: ${firstAttName}${(Array.isArray(doc.attachments) && doc.attachments.length>1)?' (+'+(doc.attachments.length-1)+' tệp)':''}" aria-label="Tải tệp ${firstAttName}" data-dl="${doc.id}"><i class='fas fa-paperclip'></i></button>`:'';
        return `<td class="col-number"><span class="num">${num}</span>${attach}</td>`;
    }
    buildDateCell(doc){ return `<td class="col-date">${doc.date? new Date(doc.date).toLocaleDateString('vi-VN'):''}</td>`; }
    buildSummaryCell(doc){ const sum = (doc.summary||''); return `<td class="col-summary"><div class="sum clamp2" title="${sum.replace(/"/g,'&quot;')}">${sum}</div><div class="row-actions-group">${this.buildRowActions(doc)}</div></td>`; }
    // Split organization (cơ quan ban hành) and directive (ý kiến chỉ đạo)
    buildOrganizationCell(doc){
        const org = (doc.organization || doc.issuer || doc.recipient || '')||'';
        return `<td class="col-org" title="${org.replace(/"/g,'&quot;')}">${org}</td>`;
    }
    buildDirectiveCell(doc){
        const latest = this.getLatestApproval(doc);
        const directiveSource = (latest && latest.comment) ? latest.comment : (doc.direction||'');
        const directive = (directiveSource||'').replace(/</g,'&lt;').replace(/>/g,'&gt;');
        // Keep approval badge inline (compact) if available
        const badge = latest ? this.buildApprovalBadge(latest) : '';
        return `<td class="col-directive"><div class="directive clamp2" title="${directive.replace(/"/g,'&quot;')}">${directive||''}</div>${badge}</td>`;
    }
    buildOrganizationAndDirectiveCell(doc){
        // Combine organization and directive into one cell matching header "Cơ quan & Ý kiến"
        const orgCell = this.buildOrganizationCell(doc).replace(/^<td[^>]*>|<\/td>$/g,'');
        const directiveContent = (()=>{ const latest=this.getLatestApproval(doc); const directiveSource=(latest && latest.comment)?latest.comment:(doc.direction||''); return (directiveSource||'').replace(/</g,'&lt;').replace(/>/g,'&gt;'); })();
        const badge = (()=>{ const latest=this.getLatestApproval(doc); return latest? this.buildApprovalBadge(latest):''; })();
        return `<td class="col-org-dir"><div class="org clamp1">${orgCell}</div><div class="dir clamp1" title="${directiveContent.replace(/"/g,'&quot;')}">${directiveContent}</div>${badge}</td>`;
    }
    buildImplementerCell(doc){
        if(!doc.implementer) return `<td class="col-impl"></td>`;
        const initials = (doc.implementer||'').split(/\s+/).map(p=>p[0]||'').slice(-2).join('').toUpperCase();
        return `<td class="col-impl"><div class="user-mini" title="${doc.implementer.replace(/"/g,'&quot;')}">${initials}</div></td>`;
    }
    buildDeadlineCell(doc){ return `<td class="col-deadline">${this.renderDeadlineChip(doc.deadline)}</td>`; }
    buildStatusCell(doc){ return `<td class="col-status">${this.buildStatusLifecycle(doc)}</td>`; }
    buildActionsCell(doc){ return `<td class="col-actions"><div class="row-actions-group">${this.buildRowActions(doc)}</div></td>`; }
    buildRowActions(doc){
        const canEdit = window.storageManager?.can?.('edit','document');
        const canDelete = window.storageManager?.can?.('delete','document');
        return `<button data-act="open" title="Chi tiết"><i class="fas fa-eye"></i></button>`+
            (canEdit?`<button data-act="edit" title="Chỉnh sửa"><i class="fas fa-edit"></i></button>`:'')+
            (canDelete?`<button data-act="del" title="Xóa" class="danger"><i class="fas fa-trash"></i></button>`:'');
    }
    buildApprovalBadge(latest){
    const map={approved:{c:'approved',t:'Đã duyệt',icon:'fa-circle-check'},needs_changes:{c:'changes',t:'Cần sửa',icon:'fa-pen'},rejected:{c:'rejected',t:'Từ chối',icon:'fa-ban'},pending:{c:'pending',t:'Chờ duyệt',icon:'fa-clock'}};
    if(!latest) return `<span class="badge appr ${map.pending.c}" data-approval-pop title="${map.pending.t}"><i class="fas ${map.pending.icon}"></i></span>`;
    const m=map[latest.status]||map.pending;
        return `<span class="badge appr ${m.c}" data-approval-pop title="${m.t}"><i class="fas ${m.icon}"></i></span>`;
    }
    buildStatusLifecycle(doc){
        const st = doc.status || 'processing';
        const map={processing:{c:'processing',t:'Đang xử lý',icon:'fa-hourglass-half'},completed:{c:'completed',t:'Hoàn thành',icon:'fa-check'},overdue:{c:'overdue',t:'Quá hạn',icon:'fa-triangle-exclamation'}};
        const m=map[st]||map.processing;
        return `<span class="badge life ${m.c}" title="${m.t}"><i class="fas ${m.icon}"></i></span>`;
    }

    attachModernRowHandlers(scope){
        scope.querySelectorAll('tr[data-id]')?.forEach(r=>{
            r.addEventListener('click',(e)=>{
                if(e.target.closest('.row-actions-group')) return; // action buttons
                if(e.target.closest('[data-approval-pop]')) return; // approval popover
                const id=r.getAttribute('data-id');
                this.openDocumentDrawer(id);
            });
        });
        // Action buttons
        scope.querySelectorAll('.row-actions-group button').forEach(btn=>{
            btn.addEventListener('click',(e)=>{
                e.stopPropagation();
                const tr = btn.closest('tr'); if(!tr) return; const id=tr.getAttribute('data-id');
                const act = btn.getAttribute('data-act');
                if(act==='open') this.viewDocument(id); else if(act==='edit') this.editDocument(id); else if(act==='del') this.deleteDocument(id);
            });
        });
        // Inline approval popover
        scope.querySelectorAll('[data-approval-pop]').forEach(el=>{
            el.addEventListener('click',(e)=>{ e.stopPropagation(); this.openInlineApprovalPopover(el); });
        });
        // Attachment download
        scope.querySelectorAll('[data-dl]')?.forEach(b=> b.addEventListener('click',(e)=>{ e.stopPropagation(); this.downloadAttachment(b.getAttribute('data-dl')); }));
    }

    openInlineApprovalPopover(anchor){
        this.closeInlineApprovalPopover();
        const tr = anchor.closest('tr'); if(!tr) return; const id = tr.getAttribute('data-id');
        const pop = document.createElement('div');
        pop.className='approval-pop';
        pop.innerHTML=`<div class='ap-head'>Duyệt nhanh</div>
            <div class='ap-actions'>
                <button data-ap='approved'><i class="fas fa-check"></i> Duyệt</button>
                <button data-ap='needs_changes'><i class="fas fa-pen"></i> Sửa</button>
                <button data-ap='rejected' class='danger'><i class="fas fa-ban"></i> Từ chối</button>
            </div>
            <textarea rows='2' class='ap-note' placeholder='Ghi chú (tùy chọn)'></textarea>
            <div class='ap-footer'><button data-ap='save' class='primary'>Lưu</button><button data-ap='cancel' class='ghost'>Hủy</button></div>`;
        document.body.appendChild(pop);
        const rect = anchor.getBoundingClientRect();
        pop.style.top = (window.scrollY + rect.bottom + 6)+'px';
        pop.style.left = Math.min(window.scrollX + rect.left, window.scrollX + window.innerWidth - 260)+'px';
        let chosen=null;
        pop.querySelectorAll('.ap-actions button').forEach(b=>b.addEventListener('click',()=>{pop.querySelectorAll('.ap-actions button').forEach(x=>x.classList.remove('sel')); b.classList.add('sel'); chosen=b.getAttribute('data-ap'); }));
        pop.addEventListener('click',(e)=>{
            const ap = e.target.getAttribute?.('data-ap');
            if(ap==='cancel'){ this.closeInlineApprovalPopover(); }
            if(ap==='save'){
                if(!chosen){ this.closeInlineApprovalPopover(); return; }
                const note = pop.querySelector('.ap-note').value.trim();
                this.saveQuickApproval(id, chosen, note);
                this.closeInlineApprovalPopover();
            }
        });
        setTimeout(()=>{ document.addEventListener('click', this._apOutside = (ev)=>{ if(!pop.contains(ev.target)) this.closeInlineApprovalPopover(); }, {once:true}); }, 20);
    }
    closeInlineApprovalPopover(){
        const ex = document.querySelector('.approval-pop');
        if(ex) ex.remove();
        if(this._apOutside){ document.removeEventListener('click', this._apOutside); this._apOutside=null; }
    }
    saveQuickApproval(id, status, comment){
        try {
            const all = storage.getDocuments();
            const incoming = all.incoming||[]; const outgoing = all.outgoing||[];
            let doc = incoming.find(d=>d.id===id); let type='incoming';
            if(!doc){ doc = outgoing.find(d=>d.id===id); type='outgoing'; }
            if(!doc) return;
            const approvals = Array.isArray(doc.approvals)? doc.approvals.slice():[];
            approvals.push({ status, comment, by:(window.storageManager?.getCurrentUser?.()?.fullName||'Hệ thống'), at:new Date().toISOString(), draft:false });
            storage.updateDocument(type, doc.id, { approvals, direction: comment || doc.direction || '' });
            showNotification('Đã cập nhật phê duyệt', 'success');
            this.loadDocumentsForTab(this.currentTab);
        } catch(e){ console.warn('Quick approval failed', e); showNotification('Lỗi phê duyệt', 'error'); }
    }

    updateModernStats(){
        try{
            const all=storage.getDocuments();
            const incoming=all.incoming||[]; const outgoing=all.outgoing||[];
            const pending=incoming.filter(d=>(d.status||'processing')==='processing');
            const done=incoming.filter(d=>(d.status||'')==='completed');
            const set=(id,val)=>{ const el=document.getElementById(id); if(el) el.textContent=val; };
            set('statIncoming',incoming.length); set('statOutgoing',outgoing.length); set('statPending',pending.length); set('statDone',done.length);
        }catch(_){ }
    }

    renderModernPagination(){
        const container=document.getElementById('docPaginationModern'); if(!container) return;
        const all=storage.getDocuments();
        const list=(this.currentTab==='incoming'?(all.incoming||[]):(all.outgoing||[]));
        const pages=Math.max(1,Math.ceil(list.length/this.itemsPerPage));
        if(this.currentPage>pages) this.currentPage=pages;
        let html='';
        for(let i=1;i<=pages;i++) html+=`<button class="btn-soft" data-pg="${i}" style="${i===this.currentPage?'background:#2563eb;color:#fff;border-color:#1d4ed8':''}">${i}</button>`;
        container.innerHTML=html;
        container.querySelectorAll('[data-pg]')?.forEach(b=>b.addEventListener('click',()=>{ this.currentPage=Number(b.getAttribute('data-pg')); this.loadDocumentsForTab(this.currentTab); }));
    }

    bindRowClickHandlers(tbody) {
        if (!tbody || tbody.dataset.boundClick) return;
        tbody.dataset.boundClick = '1';
        tbody.addEventListener('click', (e) => {
            const ignore = e.target.closest('a,button,input,select,textarea,.action-dropdown,.action-menu,.approval-badge');
            if (ignore) return;
            const tr = e.target.closest('tr[data-id]');
            if (!tr) return;
            const id = tr.getAttribute('data-id');
            this.openDocumentDrawer(id);
        });
    }

    renderMobileCards(docs, tabName) {
        const cardsId = tabName === 'incoming' ? 'incoming-mobile-cards' : 'outgoing-mobile-cards';
        const cardsContainer = document.getElementById(cardsId);
        
        if (!cardsContainer) return;

        if (docs.length === 0) {
            cardsContainer.innerHTML = `
                <div style="text-align: center; padding: 2rem; color: #6c757d;">
                    <div style="font-size: 3rem; margin-bottom: 1rem;">📄</div>
                    <div>Không có văn bản nào</div>
                </div>
            `;
            return;
        }

    cardsContainer.innerHTML = docs.map(doc => `
            <div class="document-card" data-id="${doc.id}">
                <div class="document-card-header">
                    <div class="document-number">${doc.number || doc.incomingNumber || 'N/A'}</div>
                    <div class="document-date">${doc.date ? new Date(doc.date).toLocaleDateString('vi-VN') : (doc.receivedDate ? new Date(doc.receivedDate).toLocaleDateString('vi-VN') : 'N/A')}</div>
                </div>
                
                <div class="document-summary">${doc.summary || 'Không có tiêu đề'}</div>
                
                <div class="document-organization">
                    <strong>${tabName === 'incoming' ? 'Cơ quan ban hành:' : 'Nơi nhận:'}</strong> ${doc.organization || doc.issuer || 'N/A'}
                </div>
                
                <div class="document-deadline">
                    <strong>${tabName === 'incoming' ? 'Hạn xử lý:' : 'Ngày gửi:'}</strong> 
                    ${tabName === 'incoming' ? (doc.deadline ? new Date(doc.deadline).toLocaleDateString('vi-VN') : 'N/A') : (doc.date ? new Date(doc.date).toLocaleDateString('vi-VN') : (doc.issueDate ? new Date(doc.issueDate).toLocaleDateString('vi-VN') : 'N/A'))}
                </div>
        ${tabName === 'outgoing' ? `<div class="document-meta"><strong>Người ký:</strong> ${doc.signer || ''}</div>` : ''}
        ${tabName === 'outgoing' ? `<div class="document-meta"><strong>Người thực hiện:</strong> ${doc.implementer || ''}</div>` : ''}
                ${tabName === 'incoming' ? (()=>{ const content = this.getDirectiveTextForDisplay(doc); return `<div class="document-directive" style="color:#374151;font-size:.9rem;margin-top:6px;"><strong>Ý kiến:</strong></div>${content}`; })() : ''}
                ${tabName === 'incoming' ? (()=>{ const a = this.getLatestApproval(doc); if(!a) return ''; const label=this.formatApprovalLabel(a.status); const comment=a.comment?` - ${a.comment}`:''; return `<div class="document-approval" style="color:#374151;font-size:.9rem;margin-top:6px;"><strong>Kết quả duyệt:</strong> ${label}${comment}</div>`; })() : ''}
                
        <div class="document-card-footer">
                    ${this.renderStatusBadge(doc.status)}
                    <div class="card-actions">
                        <button class="card-action-btn" onclick="documentsManager.openCreateReminderModal('${doc.id}')" title="Tạo nhắc việc">
                            🔔
                        </button>
                        <button class="card-action-btn" onclick="documentsManager.viewDocument('${doc.id}')" title="Xem chi tiết">
                            👁️
                        </button>
            ${window.storageManager?.can?.('edit','document')?`<button class=\"card-action-btn\" onclick=\"documentsManager.editDocument('${doc.id}')\" title=\"Chỉnh sửa\">✏️</button>`:''}
            ${window.storageManager?.can?.('delete','document')?`<button class=\"card-action-btn danger\" onclick=\"documentsManager.deleteDocument('${doc.id}')\" title=\"Xóa\">🗑️</button>`:''}
                    </div>
                </div>
            </div>
        `).join('');
    }

    renderStatusBadge(status) {
        const statusConfig = {
            'processing': { label: '⏳ Đang xử lý', class: 'processing' },
            'completed': { label: '✅ Hoàn thành', class: 'completed' },
            'overdue': { label: '⚠️ Quá hạn', class: 'overdue' }
        };

        const config = statusConfig[status] || { label: status, class: 'default' };
        return `<span class="status-badge ${config.class}">${config.label}</span>`;
    }

    // Render deadline chip with relative time; empty string when no deadline
    renderDeadlineChip(deadline) {
        if (!deadline) return '';
        const d = new Date(deadline);
        const today = new Date();
        // normalize to date only
        const dd = new Date(d.getFullYear(), d.getMonth(), d.getDate());
        const td = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        const diffDays = Math.round((dd - td) / 86400000);
        let cls = 'safe';
        if (diffDays < 0) cls = 'overdue';
        else if (diffDays <= 2) cls = 'soon';
        const dateStr = d.toLocaleDateString('vi-VN');
        const rel = diffDays === 0 ? 'Hôm nay' : (diffDays > 0 ? `Còn ${diffDays} ngày` : `Trễ ${Math.abs(diffDays)} ngày`);
        return `<span class="deadline-chip ${cls}" title="${dateStr}">${dateStr} · ${rel}</span>`;
    }

    // Highlight rows depending on deadline (overdue or within 2 days)
    highlightRowsByDeadline() {
        try {
            const rows = document.querySelectorAll('.documents-table tbody tr[data-id]');
            const docs = storage.getDocuments();
            const all = [...(docs.incoming||[]), ...(docs.outgoing||[])];
            rows.forEach(row => {
                row.classList.remove('row-overdue','row-soon');
                const id = row.getAttribute('data-id');
                const doc = all.find(d=>String(d.id)===String(id));
                if (!doc || !doc.deadline) return;
                const d = new Date(doc.deadline);
                const today = new Date();
                const dd = new Date(d.getFullYear(), d.getMonth(), d.getDate());
                const td = new Date(today.getFullYear(), today.getMonth(), today.getDate());
                const diff = Math.round((dd-td)/86400000);
                if (diff < 0) row.classList.add('row-overdue');
                else if (diff <= 2) row.classList.add('row-soon');
            });
        } catch(_) {}
    }

    renderActionButtons(documentId) {
        return `
            <div class="action-dropdown">
                <button class="action-btn" onclick="documentsManager.toggleActionMenu('${documentId}')" aria-label="Mở menu thao tác">
                    <span aria-hidden="true">⋮</span> Thao tác
                </button>
                <div id="actionMenu-${documentId}" class="action-menu">
                    <button onclick="documentsManager.openApprovalModal('${documentId}')">
                        ✅ Duyệt ý kiến
                    </button>
                    <button onclick="documentsManager.openCreateReminderModal('${documentId}')">
                        🔔 Tạo nhắc việc
                    </button>
                    <button onclick="documentsManager.viewDocument('${documentId}')">
                        👁️ Xem chi tiết
                    </button>
                    <button onclick="documentsManager.editDocument('${documentId}')">
                        ✏️ Chỉnh sửa
                    </button>
                    <button onclick="documentsManager.deleteDocument('${documentId}')" class="danger">
                        🗑️ Xóa
                    </button>
                </div>
            </div>
        `;
    }

    renderDocumentRow(doc, tabName) {
    const canEdit = window.storageManager?.can?.('edit','document');
    const canDelete = window.storageManager?.can?.('delete','document');
    if (tabName === 'incoming') {
            return `
                <tr>
                    <td>
                        ${doc.incomingNumber}
                        ${doc.attachments ? '<span class="attachment-icon" title="Có file đính kèm">📎</span>' : ''}
                    </td>
                    <td>${formatDate(doc.receivedDate)}</td>
                    <td>${doc.summary}</td>
                    <td>${doc.issuer || ''}</td>
                    <td>${doc.deadline ? formatDate(doc.deadline) : ''}</td>
                    <td><span class="badge ${this.getStatusBadgeClass(doc.status)}">${this.getStatusText(doc.status)}</span></td>
                    <td>
            <button class="btn btn-sm btn-secondary" onclick="viewDocument('${doc.id}', 'incoming')" title="Xem">👁️</button>
            ${canEdit?`<button class=\"btn btn-sm btn-primary\" onclick=\"editDocument('${doc.id}', 'incoming')\" title=\"Sửa\">✏️</button>`:''}
            ${canDelete?`<button class=\"btn btn-sm btn-danger\" onclick=\"deleteDocument('${doc.id}', 'incoming')\" title=\"Xóa\">🗑️</button>`:''}
                    </td>
                </tr>
            `;
        } else {
            return `
                <tr>
                    <td>${doc.number}</td>
                    <td>${formatDate(doc.issueDate)}</td>
                    <td>${doc.type}</td>
                    <td>${doc.summary}</td>
                    <td>${doc.recipient || ''}</td>
                    <td><span class="badge ${this.getStatusBadgeClass(doc.status)}">${this.getStatusText(doc.status)}</span></td>
                    <td>
            <button class="btn btn-sm btn-secondary" onclick="viewDocument('${doc.id}', 'outgoing')" title="Xem">👁️</button>
            ${canEdit?`<button class=\"btn btn-sm btn-primary\" onclick=\"editDocument('${doc.id}', 'outgoing')\" title=\"Sửa\">✏️</button>`:''}
            ${canDelete?`<button class=\"btn btn-sm btn-danger\" onclick=\"deleteDocument('${doc.id}', 'outgoing')\" title=\"Xóa\">🗑️</button>`:''}
                    </td>
                </tr>
            `;
        }
    }

    getStatusBadgeClass(status) {
        switch(status) {
            case 'completed': return 'badge-success';
            case 'pending': return 'badge-warning';
            case 'draft': return 'badge-info';
            case 'sent': return 'badge-success';
            default: return 'badge-info';
        }
    }

    getStatusText(status) {
        switch(status) {
            case 'completed': return 'Hoàn thành';
            case 'pending': return 'Đang xử lý';
            case 'draft': return 'Dự thảo';
            case 'sent': return 'Đã gửi';
            default: return 'Mới';
        }
    }
}

// Global functions for document operations
function showAddDocumentModal(type) {
    // Build modal with flex column layout (header + scrollable body + sticky footer)
    const modalHtml = `
        <div class="modal show aligns-top" id="documentModal" role="dialog" aria-modal="true" style="display:flex;position:fixed;inset:0;background:rgba(15,23,42,0.45);z-index:11000;box-sizing:border-box;">
            <div class="modal-content large" onclick="event.stopPropagation()">
                <div class="modal-header">
                    <h3>Thêm văn bản ${type === 'incoming' ? 'đến' : 'đi'}</h3>
                    <button class="modal-close" onclick="closeModal('documentModal')" aria-label="Đóng">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="documentForm" class="compact-grid">
                        ${type === 'incoming' ? getIncomingDocumentForm() : getOutgoingDocumentForm()}
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" onclick="closeModal('documentModal')">Hủy</button>
                    <button type="button" class="btn btn-primary" onclick="saveDocument('${type}')">Lưu văn bản</button>
                </div>
            </div>
        </div>
    `;
    // Ensure modalContainer exists
    let container = document.getElementById('modalContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'modalContainer';
        document.body.appendChild(container);
    }
    container.innerHTML = modalHtml;
    // Bind multi-file attachment input each time modal opens
    try {
        const form = container.querySelector('#documentForm');
        const input = form?.querySelector('#attachment');
        const list = form?.querySelector('#attachmentList');
        if (input && list) {
            const renderList = () => {
                const files = Array.from(input.files||[]);
                if(!files.length){ list.innerHTML = '<div class="att-empty">Chưa chọn tệp nào</div>'; return; }
                list.innerHTML = '<ul class="att-ul">'+ files.map((f,i)=>`<li data-index="${i}"><span class="att-name" title="${f.name}">${f.name}</span><span class="att-meta">${Math.round(f.size/1024)} KB</span><button type="button" class="att-remove" aria-label="Xóa" data-remove="${i}">×</button></li>`).join('') + '</ul>';
            };
            input.addEventListener('change', ()=>{ renderList(); });
            list.addEventListener('click', (e)=>{
                const btn = e.target.closest('button.att-remove');
                if(!btn) return;
                const idx = parseInt(btn.getAttribute('data-remove'),10);
                const dt = new DataTransfer();
                Array.from(input.files).forEach((f,i)=>{ if(i!==idx) dt.items.add(f); });
                input.files = dt.files; // update selection
                renderList();
            });
            renderList();
        }
    } catch(err){ console.warn('Bind attachment list failed', err); }
    // Permission: if user lacks create permission, disable save and show warning
    try {
        const canCreate = window.storageManager?.can?.('create','document');
        const modal = document.getElementById('documentModal');
        if (modal && !canCreate) {
            const saveBtn = modal.querySelector('.modal-footer .btn.btn-primary');
            if (saveBtn) { saveBtn.disabled = true; saveBtn.title = 'Bạn không có quyền tạo văn bản'; saveBtn.style.opacity = '0.6'; }
            if (modal.querySelector('.permission-warning') === null) {
                const warn = document.createElement('div');
                warn.className = 'permission-warning';
                warn.style.cssText = 'background:#fff1f2;color:#9f1239;padding:10px;border-radius:6px;border:1px solid #fecaca;margin-bottom:12px;';
                warn.textContent = 'Bạn không có quyền thêm văn bản. Chỉ xem biểu mẫu.';
                const body = modal.querySelector('.modal-body');
                if (body) body.insertBefore(warn, body.firstChild);
            }
        }
    } catch(e){ console.warn('Permission check for add document modal failed', e); }
    // Close when clicking outside content
    const overlay = document.getElementById('documentModal');
    if (overlay) {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeModal('documentModal');
        }, { once: true });
        // ESC close & basic focus trap
        const handleKey = (e)=>{
            if(e.key==='Escape'){ closeModal('documentModal'); document.removeEventListener('keydown',handleKey); }
            if(e.key==='Tab'){
                try {
                    const focusables = overlay.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
                    if(!focusables.length) return;
                    const first = focusables[0];
                    const last = focusables[focusables.length-1];
                    if(e.shiftKey && document.activeElement === first){ e.preventDefault(); last.focus(); }
                    else if(!e.shiftKey && document.activeElement === last){ e.preventDefault(); first.focus(); }
                } catch(err) { /* ignore */ }
            }
        };
        document.addEventListener('keydown',handleKey);
        // focus first field
        setTimeout(()=>{ overlay.querySelector('input,select,textarea,button')?.focus(); },10);
        // Auto scale to fit viewport height (avoid internal scroll for initial fields)
        requestAnimationFrame(()=>{
            try {
                const content = overlay.querySelector('.modal-content');
                if(!content) return;
                // Detect header height (support more layouts: fixed OR sticky, various class names)
                let headerHeight = 0;
                const headerSelectors = 'header, .top-bar, .app-header, nav, .main-header, .header, .header-bar, .layout-header, #main-header';
                const candidates = document.querySelectorAll(headerSelectors);
                candidates.forEach(el=>{
                    try {
                        const style = getComputedStyle(el);
                        const pos = style.position;
                        if((pos === 'fixed' || pos === 'sticky') && Math.abs(parseInt(style.top||'0',10)) <= 2){
                            const rect = el.getBoundingClientRect();
                            if(rect.top <= 2){
                                const h = rect.height;
                                if(h > headerHeight && h < window.innerHeight * 0.6) headerHeight = h; // sanity bounds
                            }
                        }
                    } catch(_){}
                });
                // Fallback: scan a few top-level elements for fixed/sticky bars if still 0
                if(!headerHeight){
                    const all = Array.from(document.body.children).slice(0,12);
                    all.forEach(el=>{
                        try {
                            const st = getComputedStyle(el);
                            if((st.position==='fixed' || st.position==='sticky')){
                                const r = el.getBoundingClientRect();
                                if(r.top <= 2 && r.height > 40 && r.height < 200) headerHeight = Math.max(headerHeight, r.height);
                            }
                        }catch(_){ }
                    });
                }
                // Allow manual override if app sets global (e.g., window.APP_FIXED_HEADER_HEIGHT = 60.78)
                if(typeof window.APP_FIXED_HEADER_HEIGHT === 'number' && window.APP_FIXED_HEADER_HEIGHT > 30 && window.APP_FIXED_HEADER_HEIGHT < 300){
                    headerHeight = window.APP_FIXED_HEADER_HEIGHT;
                }
                if(!headerHeight) headerHeight = 72; // fallback
                // Normalize fractional pixel to 2 decimals to avoid accumulating rounding when computing available height
                headerHeight = Math.round(headerHeight * 100) / 100;
                overlay.style.setProperty('--doc-modal-header-height', headerHeight + 'px');
                const available = window.innerHeight - headerHeight - 40; // header + margins
                const rect = content.getBoundingClientRect();
                if(rect.height > available){
                    let scale = available / rect.height;
                    if(scale < 0.72) scale = 0.72; // readability floor
                    if(scale < 0.995){
                        content.dataset.originalTransform = content.style.transform || '';
                        content.style.transform = `scale(${scale})`;
                        content.style.transformOrigin = 'center top';
                    }
                }
                // Ensure not hidden under header
                const afterRect = content.getBoundingClientRect();
                // Header clearance now handled via overlay padding; no marginTop adjustment needed.
            } catch(err){ console.warn('Auto scale document modal failed', err); }
        });
    }
    // lock background scroll to keep modal centered
    document.body.classList.add('modal-open');
}

function getIncomingDocumentForm() {
    return `
        <div class="form-group">
            <label for="incomingNumber">Số đến *</label>
            <input type="text" id="incomingNumber" name="incomingNumber" required>
        </div>
        <div class="form-group">
            <label for="receivedDate">Ngày đến *</label>
            <input type="date" id="receivedDate" name="receivedDate" required>
        </div>
        <div class="form-group">
            <label for="type">Loại văn bản *</label>
            <select id="type" name="type" required>
                <option value="">Chọn loại</option>
                <option value="Công văn">Công văn</option>
                <option value="Báo cáo">Báo cáo</option>
                <option value="Kế hoạch">Kế hoạch</option>
                <option value="Quyết định">Quyết định</option>
                <option value="Đề xuất">Đề xuất</option>
                <option value="Danh sách">Danh sách</option>
                <option value="Phụ lục">Phụ lục</option>
                <option value="Khác">Khác</option>
            </select>
        </div>
        <div class="form-group">
            <label for="priority">Ưu tiên</label>
            <select id="priority" name="priority">
                <option value="Bình thường" selected>Bình thường</option>
                <option value="Khẩn">Khẩn</option>
                <option value="Thượng khẩn">Thượng khẩn</option>
            </select>
        </div>
        <div class="form-group">
            <label for="status">Trạng thái</label>
            <select id="status" name="status">
                <option value="processing" selected>Đang xử lý</option>
                <option value="completed">Hoàn thành</option>
                <option value="overdue">Quá hạn</option>
            </select>
        </div>
        <div class="form-group full-row">
            <label for="summary">Nội dung *</label>
            <textarea id="summary" name="summary" required placeholder="Nhập nội dung văn bản..."></textarea>
        </div>
        <div class="form-group">
            <label for="issuer">Cơ quan ban hành *</label>
            <input type="text" id="issuer" name="issuer" required placeholder="Tên cơ quan ban hành">
        </div>
        <div class="form-group">
            <label for="implementer">Người thực hiện</label>
            <input type="text" id="implementer" name="implementer" placeholder="Tên người/đơn vị thực hiện">
        </div>
        <div class="form-group">
            <label for="deadline">Hạn xử lý</label>
            <input type="date" id="deadline" name="deadline">
        </div>
        <div class="form-group">
            <label for="direction">Ý kiến chỉ đạo</label>
            <textarea id="direction" name="direction" placeholder="Nhập ý kiến chỉ đạo (nếu có)"></textarea>
        </div>
        <div class="form-group">
            <label for="attachment">Tệp đính kèm</label>
            <input type="file" id="attachment" name="attachment" accept=".pdf,.doc,.docx,.xls,.xlsx,.rar">
            <small>Word, PDF, Excel, RAR</small>
        </div>
        <div class="form-group full-row">
            <label for="note">Ghi chú</label>
            <textarea id="note" name="note" placeholder="Nhập ghi chú thêm..."></textarea>
        </div>
    `;
}

function getOutgoingDocumentForm() {
    return `
        <div class="form-group">
            <label for="number">Số hiệu *</label>
            <input type="text" id="number" name="number" placeholder="STT + Loại + K7" required>
        </div>
        <div class="form-group">
            <label for="issueDate">Ngày ban hành *</label>
            <input type="date" id="issueDate" name="issueDate" required>
        </div>
        <div class="form-group">
            <label for="type">Loại văn bản *</label>
            <select id="type" name="type" required>
                <option value="">Chọn loại</option>
                <option value="Công văn">Công văn</option>
                <option value="Báo cáo">Báo cáo</option>
                <option value="Kế hoạch">Kế hoạch</option>
                <option value="Quyết định">Quyết định</option>
                <option value="Đề xuất">Đề xuất</option>
                <option value="Danh sách">Danh sách</option>
                <option value="Phụ lục">Phụ lục</option>
                <option value="Khác">Khác</option>
            </select>
        </div>
        <div class="form-group full-row">
            <label for="summary">Nội dung *</label>
            <textarea id="summary" name="summary" required></textarea>
        </div>
        <div class="form-group">
            <label for="signer">Người ký</label>
            <input type="text" id="signer" name="signer">
        </div>
        <div class="form-group">
            <label for="implementer">Người thực hiện</label>
            <input type="text" id="implementer" name="implementer">
        </div>
        <div class="form-group">
            <label for="status">Trạng thái</label>
            <select id="status" name="status">
                <option value="draft">Dự thảo</option>
                <option value="completed">Hoàn thành</option>
                <option value="sent">Đã gửi</option>
            </select>
        </div>
        <div class="form-group full-row">
            <label for="recipient">Nơi nhận</label>
            <textarea id="recipient" name="recipient"></textarea>
        </div>
    `;
}

// Read a File object as Data URL (Base64)
function readFileAsDataURL(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

async function saveDocument(type) {
    const form = document.getElementById('documentForm');
    if (!form) {
        showNotification('Không tìm thấy biểu mẫu', 'error');
        return;
    }
    const formData = new FormData(form);
    const docData = {};
    for (let [key, value] of formData.entries()) {
        // FormData values can be File objects; only trim strings
        if (typeof value === 'string') {
            docData[key] = value.trim();
        } else {
            docData[key] = value; // keep File or other object as-is
        }
    }
    // Multi-file attachments
    const fileInput = form.querySelector('#attachment');
    const attachments = [];
    if (fileInput && fileInput.files && fileInput.files.length) {
        const files = Array.from(fileInput.files);
        for (const f of files) {
            let data = null;
            if (f.size <= 6 * 1024 * 1024) {
                try { data = await readFileAsDataURL(f); } catch(e){ console.warn('Read fail', f.name, e); }
            }
            attachments.push({
                id: 'att_'+Date.now()+Math.random().toString(36).slice(2),
                name: f.name,
                size: f.size,
                sizeKB: Math.round(f.size/1024),
                type: f.type || '',
                inline: !!data,
                data
            });
        }
    }

    // Basic validation
    if (type === 'incoming') {
        if (!docData.incomingNumber || !docData.receivedDate || !docData.summary || !docData.issuer) {
            showNotification('Vui lòng nhập đầy đủ các trường bắt buộc: Số đến, Ngày đến, Loại văn bản, Nội dung, Cơ quan ban hành', 'error');
            return;
        }
    } else {
        if (!docData.number || !docData.issueDate || !docData.type || !docData.summary || !docData.recipient) {
            showNotification('Vui lòng nhập đầy đủ các trường bắt buộc: Số đi, Ngày đi, Loại văn bản, Nội dung, Cơ quan ban hành', 'error');
            return;
        }
    }

    // Chuẩn hóa dữ liệu lưu
    let payload;
    if (type === 'incoming') {
        payload = {
            type: 'incoming',
            number: docData.incomingNumber,
            date: docData.receivedDate,
            summary: docData.summary,
            organization: docData.issuer || '',
            issuer: docData.issuer || '',
            direction: docData.direction || '',
            implementer: docData.implementer || '',
            deadline: docData.deadline || '',
            docType: docData.type || '',
            priority: docData.priority || 'Bình thường',
            status: docData.status || 'processing',
            note: docData.note || '',
            attachments,
            history: []
        };
    } else {
        payload = {
            type: 'outgoing',
            number: docData.number,
            issueDate: docData.issueDate,
            date: docData.issueDate,
            summary: docData.summary,
            docType: docData.type,
            organization: docData.recipient || '',
            recipient: docData.recipient || '',
            signer: docData.signer || '',
            implementer: docData.implementer || '',
            status: docData.status || 'draft',
            tags: docData.tags || '',
            note: docData.note || '',
            attachments,
            history: []
        };
    }
    console.log('[Documents] Form data:', docData);
    console.log('[Documents] Payload created:', payload);
    // Thêm lịch sử tạo mới
    try {
        const user = window.storageManager?.getCurrentUser?.();
        const by = user?.fullName || user?.username || 'Hệ thống';
        payload.history.push({ action: 'created', by, at: new Date().toISOString(), changes: [] });
    } catch (_) {}

    const hasBackend = typeof window.USER_DATA !== 'undefined' || document.querySelector('meta[name="backend-enabled"]');
    if (hasBackend) {
        // Map payload to backend schema
        const serverPayload = {
            document_number: payload.number || payload.incomingNumber,
            title: payload.summary,
            direction: payload.type === 'outgoing' ? 'outgoing' : 'incoming',
            sender: payload.type === 'incoming' ? (payload.issuer || payload.organization) : (payload.signer || ''),
            receiver: payload.type === 'incoming' ? '' : (payload.recipient || payload.organization || ''),
            content: payload.summary,
            document_date: payload.date || payload.issueDate || new Date().toISOString().slice(0,10),
            received_date: payload.type === 'incoming' ? (payload.date || new Date().toISOString().slice(0,10)) : undefined,
            priority: (payload.priority || 'normal').toLowerCase().replace('bình thường', 'normal').replace('khẩn', 'high').replace('thượng khẩn', 'urgent'),
            type_id: null // could map docType -> document_types later
        };
        console.log('[Documents] Server payload:', serverPayload);
        try {
            const apiBase = window.DOC_API_BASE || (window.location.pathname.includes('/pages/') ? '../project/api.php' : 'project/api.php');
            const resp = await fetch(apiBase+'?path=documents', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify(serverPayload)
            });
            if(!resp.ok){
                const t = await resp.text();
                throw new Error('HTTP '+resp.status+' '+t);
            }
            const js = await resp.json();
            if(js && js.success){
                console.log('[Documents] Created document on server', js);
                showNotification('Đã lưu văn bản (CSDL)', 'success');
                closeModal('documentModal');
                // Đảm bảo người dùng đang ở đúng tab để thấy kết quả
                if(window.documentsManager){ try { window.documentsManager.ensureTab(type); } catch(_){ } }
                if(window.documentsManager){ 
                    const currentTab = window.documentsManager.currentTab || type;
                    console.log('[Documents] Refreshing server list and ensuring created item visible:', currentTab);
                    try{
                        // Try to fetch fresh list, then ensure the created id is present in UI
                        const resp = await window.documentsManager.fetchDocumentsFromServer(currentTab);
                        let docs = resp.docs || [];
                        const serverId = js.id || js.insertId || (`srv_${Date.now()}`);
                        if(!docs.find(d=>String(d.id)===String(serverId))){
                            // Build a server-like record from serverPayload so mapServerDoc can convert it
                            const serverLike = {
                                id: serverId,
                                document_number: serverPayload.document_number,
                                title: serverPayload.title,
                                document_date: serverPayload.document_date,
                                received_date: serverPayload.received_date,
                                sender: serverPayload.sender,
                                receiver: serverPayload.receiver,
                                direction: serverPayload.direction,
                                status: serverPayload.status || 'processing',
                                priority: serverPayload.priority
                            };
                            const mapped = window.documentsManager.mapServerDoc(serverLike);
                            docs.unshift(mapped);
                        }
                        // Render first page from the (possibly augmented) list
                        const startIndex = (window.documentsManager.currentPage - 1) * window.documentsManager.itemsPerPage;
                        const paginated = docs.slice(startIndex, startIndex + window.documentsManager.itemsPerPage);
                        window.documentsManager.renderDocumentsTable(paginated, currentTab);
                        window.documentsManager.renderPagination(docs.length, currentTab);
                        if(window.updateStatsFromDB) window.updateStatsFromDB();
                    } catch(e){
                        console.warn('Error refreshing server list after create, falling back to optimistic UI', e);
                        try{ const optimistic = { id: js.id||(`srv_${Date.now()}`), ...payload }; window.documentsManager.optimisticInsert(type, optimistic); } catch(_){}
                    }
                }
            } else {
                throw new Error('Response invalid');
            }
        } catch(err){
        console.warn('Save to backend failed, fallback local', err);
        // mark backend unhealthy to avoid repeated failing fetches
        window.DOCS_BACKEND_OK = false;
            const newId = storage.addDocument(type, payload);
            if (newId) {
                showNotification('Lưu local (offline) thành công', 'warning');
                closeModal('documentModal');
                if(window.documentsManager){ try { window.documentsManager.ensureTab(type); } catch(_){ } }
                if (window.documentsManager) {
                    try { window.documentsManager.optimisticInsert(type, { id:newId, ...payload }); } catch(e){ }
            // Force reload the tab where we saved
            try{ window.documentsManager.loadDocumentsForTab(type); } catch(e){ window.documentsManager.loadDocuments(); }
                }
            } else {
                showNotification('Không thể lưu văn bản', 'error');
            }
        }
        return;
    }

    // Local fallback only (no backend)
    const newId = storage.addDocument(type, payload);
    if (newId) {
        showNotification('Văn bản đã được thêm (local)', 'success');
        closeModal('documentModal');
    if(window.documentsManager){ try { window.documentsManager.ensureTab(type); } catch(_){ } }
        if (window.documentsManager) {
            try { window.documentsManager.optimisticInsert(type, { id:newId, ...payload }); } catch(e){ }
            window.documentsManager.loadDocuments();
        }
    } else {
        showNotification('Có lỗi xảy ra khi lưu văn bản', 'error');
    }
}

function exportDocuments(type) {
    showNotification('Tính năng xuất Excel đang được phát triển', 'info');
}

function viewDocument(id, type) {
    if (window.documentsManager?.viewDocument) {
        window.documentsManager.viewDocument(id);
    } else {
        showNotification('Không thể mở chi tiết văn bản lúc này', 'error');
    }
}

function editDocument(id, type) {
    if (!window.storageManager?.can?.('edit','document')) { showNotification('Bạn không có quyền sửa văn bản', 'error'); return; }
    if (window.documentsManager?.editDocument) {
        window.documentsManager.editDocument(id);
    } else {
        showNotification('Không thể mở màn hình chỉnh sửa lúc này', 'error');
    }
}

function deleteDocument(id, type) {
    if (!window.storageManager?.can?.('delete','document')) { showNotification('Bạn không có quyền xóa văn bản', 'error'); return; }
    if (window.documentsManager?.deleteDocument) {
        window.documentsManager.deleteDocument(id);
    } else {
        if (confirm('Bạn có chắc chắn muốn xóa văn bản này?')) {
            if (storage.deleteDocument(type, id)) {
                showNotification('Văn bản đã được xóa', 'success');
                if (window.documentsManager) window.documentsManager.loadDocuments();
                if (window.dashboardManager) window.dashboardManager.loadDocumentsModule?.();
            } else {
                showNotification('Có lỗi xảy ra khi xóa văn bản', 'error');
            }
        }
    }
}

// Notification utility (simple toast)
function showNotification(message, type = 'info') {
    let container = document.getElementById('notificationContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'notificationContainer';
        container.style.position = 'fixed';
        container.style.top = '24px';
        container.style.right = '24px';
        container.style.zIndex = '2000';
        document.body.appendChild(container);
    }
    const notif = document.createElement('div');
    notif.className = `notification ${type}`;
    notif.textContent = message;
    notif.style.padding = '14px 22px';
    notif.style.marginBottom = '12px';
    notif.style.borderRadius = '8px';
    notif.style.background = type === 'error' ? '#fee2e2' : type === 'success' ? '#d1fae5' : '#dbeafe';
    notif.style.color = type === 'error' ? '#991b1b' : type === 'success' ? '#065f46' : '#1e40af';
    notif.style.boxShadow = '0 4px 12px rgba(0,0,0,0.12)';
    container.appendChild(notif);
    setTimeout(() => {
        notif.remove();
        if (container.childElementCount === 0) container.remove();
    }, 2500);
}

// Simple action menu (modal-like popover) for row actions
function openDocActionsMenu(id, type, anchorBtn){
    // Remove existing
    document.getElementById('docActionsMenu')?.remove();
    const menu = document.createElement('div');
    menu.id='docActionsMenu';
    menu.style.position='fixed';
    menu.style.zIndex='12000';
    menu.style.background='#fff';
    menu.style.border='1px solid #e2e8f0';
    menu.style.borderRadius='8px';
    menu.style.boxShadow='0 6px 18px rgba(0,0,0,0.12)';
    menu.style.padding='6px';
    menu.style.minWidth='160px';
    menu.innerHTML = `
        <button type="button" class="dam-item" data-act="view">Xem chi tiết</button>
        <button type="button" class="dam-item" data-act="edit">Sửa</button>
        <button type="button" class="dam-item danger" data-act="delete">Xóa</button>`;
    document.body.appendChild(menu);
    // position
    try {
        const rect = anchorBtn.getBoundingClientRect();
        menu.style.top = (rect.bottom + 6) + 'px';
        menu.style.left = Math.max(8, rect.right - menu.offsetWidth) + 'px';
    } catch(_){ menu.style.top='120px'; menu.style.right='40px'; }
    // style items
    if(!document.getElementById('docActionsMenuStyles')){
        const st=document.createElement('style');
        st.id='docActionsMenuStyles';
        st.textContent = `#docActionsMenu .dam-item{display:block;width:100%;text-align:left;background:transparent;border:none;padding:8px 10px;border-radius:6px;font-size:14px;cursor:pointer;color:#0f172a}#docActionsMenu .dam-item:hover{background:#f1f5f9}#docActionsMenu .dam-item.danger{color:#b91c1c}#docActionsMenu .dam-item.danger:hover{background:#fee2e2}`;
        document.head.appendChild(st);
    }
    const close=()=>{ menu.remove(); document.removeEventListener('click', outside); };
    const outside=(ev)=>{ if(!menu.contains(ev.target)) close(); };
    setTimeout(()=>document.addEventListener('click', outside),0);
    menu.querySelectorAll('.dam-item').forEach(btn=>btn.addEventListener('click',()=>{
        const act = btn.getAttribute('data-act');
        try {
            if(act==='view') viewDocument(id,type);
            else if(act==='edit') editDocument(id,type);
            else if(act==='delete') deleteDocument(id,type);
        } catch(e){ console.warn('Action failed', e);} finally { close(); }
    }));
}

// Utility functions
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.remove();
    }
    document.body.classList.remove('modal-open');
}

function addModalStyles() {
    if (!document.getElementById('modal-styles')) {
        const style = document.createElement('style');
        style.id = 'modal-styles';
        style.textContent = `
            .modal-overlay {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0,0,0,0.5);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 1000;
            }
            .modal {
                background: white;
                border-radius: 8px;
                width: 90%;
                max-width: 600px;
                max-height: 90vh;
                overflow-y: auto;
            }
            .modal-header {
                padding: 20px;
                border-bottom: 1px solid #e5e7eb;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
            .modal-header h3 {
                margin: 0;
                color: var(--primary-color);
            }
            .modal-close {
                background: none;
                border: none;
                font-size: 24px;
                cursor: pointer;
            }
            .modal-body {
                padding: 20px;
            }
            .modal-footer {
                padding: 20px;
                border-top: 1px solid #e5e7eb;
                display: flex;
                justify-content: flex-end;
                gap: 10px;
            }
            .attachment-icon {
                color: var(--primary-color);
                margin-left: 5px;
            }
            .documents-toolbar {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 20px;
                padding: 15px;
                background: var(--bg-color);
                border-radius: var(--border-radius);
                flex-wrap: wrap;
                gap: 15px;
            }
            .toolbar-actions {
                display: flex;
                gap: 10px;
            }
            @media (max-width: 768px) {
                .documents-toolbar {
                    flex-direction: column;
                    align-items: stretch;
                }
                .search-filters {
                    flex-direction: column;
                    gap: 10px;
                }
                .toolbar-actions {
                    justify-content: center;
                }
            }
        `;
        document.head.appendChild(style);
    }
}

// Additional methods for enhanced functionality
DocumentsManager.prototype.updateDocumentStats = function() {
    const docs = storage.getDocuments();
    const incoming = docs.incoming || [];
    const outgoing = docs.outgoing || [];
    const all = [...incoming, ...outgoing];

    // Align with actual stat card IDs used in markup (statIncoming, statOutgoing, statPending, statDone)
    const set = (id,val)=>{ const el=document.getElementById(id); if(el) el.textContent=String(val); };
    const pending = all.filter(d => ['pending','processing'].includes(d.status));
    const done = all.filter(d => d.status === 'completed');
    set('statIncoming', incoming.length);
    set('statOutgoing', outgoing.length);
    set('statPending', pending.length);
    set('statDone', done.length);
};

DocumentsManager.prototype.loadOrganizations = function() {
    const documents = storage.getDocuments();
    const allDocs = [...documents.incoming, ...documents.outgoing];
    const organizations = [...new Set(allDocs.map(doc => doc.organization).filter(org => org))];
    
    const organizationFilter = document.getElementById('organizationFilter');
    if (organizationFilter) {
        organizationFilter.innerHTML = '<option value="">Tất cả cơ quan</option>' +
            organizations.map(org => `<option value="${org}">${org}</option>`).join('');
    }
};

DocumentsManager.prototype.showSearchSuggestions = function(searchTerm) {
    if (!searchTerm || searchTerm.length < 2) {
        const suggestionsEl = document.getElementById('searchSuggestions');
        if (suggestionsEl) suggestionsEl.style.display = 'none';
        return;
    }

    const documents = storage.getDocuments();
    const allDocs = [...documents.incoming, ...documents.outgoing];
    const suggestions = [];

    // Get unique suggestions
    allDocs.forEach(doc => {
        if (doc.summary && doc.summary.toLowerCase().includes(searchTerm.toLowerCase())) {
            if (!suggestions.includes(doc.summary)) {
                suggestions.push(doc.summary);
            }
        }
        if (doc.organization && doc.organization.toLowerCase().includes(searchTerm.toLowerCase())) {
            if (!suggestions.includes(doc.organization)) {
                suggestions.push(doc.organization);
            }
        }
    });

    const suggestionsEl = document.getElementById('searchSuggestions');
    if (suggestionsEl && suggestions.length > 0) {
        suggestionsEl.innerHTML = suggestions.slice(0, 5).map(suggestion => 
            `<div class="suggestion-item" onclick="documentsManager.selectSuggestion('${suggestion}')">${suggestion}</div>`
        ).join('');
        suggestionsEl.style.display = 'block';
    }
};

DocumentsManager.prototype.selectSuggestion = function(suggestion) {
    const searchInput = document.getElementById('documentSearch');
    if (searchInput) {
        searchInput.value = suggestion;
        this.filters.search = suggestion;
        this.currentPage = 1;
        this.loadDocuments();
    }
    const suggestionsEl = document.getElementById('searchSuggestions');
    if (suggestionsEl) suggestionsEl.style.display = 'none';
};

DocumentsManager.prototype.updateSortIndicators = function() {
    document.querySelectorAll('.sort-indicator').forEach(indicator => {
        indicator.className = 'sort-indicator';
    });

    const activeHeader = document.querySelector(`[data-sort="${this.sortField}"] .sort-indicator`);
    if (activeHeader) {
        activeHeader.classList.add(this.sortDirection);
    }
};

DocumentsManager.prototype.toggleActionMenu = function(documentId) {
    // Close existing portal menu if open
    const existingPortal = document.getElementById('actionMenuPortal');
    if (existingPortal) existingPortal.remove();

    // Clear show state on all inline menus
    document.querySelectorAll('.action-menu').forEach(menu => menu.classList.remove('show'));

    // Source elements
    const sourceMenu = document.getElementById(`actionMenu-${documentId}`);
    const dropdown = sourceMenu?.closest('.action-dropdown');
    const triggerBtn = dropdown?.querySelector('.action-btn');
    if (!sourceMenu || !triggerBtn) return;

    // Clone menu as a portal to body to avoid clipping by overflow hidden
    const portal = sourceMenu.cloneNode(true);
    portal.id = 'actionMenuPortal';
    portal.style.position = 'fixed';
    portal.style.zIndex = '2000';
    portal.style.display = 'block';
    portal.classList.add('show');
    document.body.appendChild(portal);

    // Positioning near trigger
    const rect = triggerBtn.getBoundingClientRect();
    // Measure portal dimensions
    const pw = portal.offsetWidth || 160; // min width set in CSS
    const ph = portal.offsetHeight || 140;
    let top = rect.bottom + 6;
    let left = rect.right - pw; // right align to button

    // Keep within viewport horizontally
    const margin = 8;
    if (left < margin) left = margin;
    if (left + pw > window.innerWidth - margin) left = window.innerWidth - margin - pw;

    // Flip above if not enough space below
    if (top + ph > window.innerHeight - margin) {
        top = Math.max(margin, rect.top - ph - 6);
    }

    portal.style.top = `${top}px`;
    portal.style.left = `${left}px`;

    // Wire up actions (clone lost original inline onclick bindings in some browsers)
    // Delegate by querying buttons and dispatching click on source equivalents
    const portalButtons = portal.querySelectorAll('button');
    const sourceButtons = sourceMenu.querySelectorAll('button');
    portalButtons.forEach((btn, idx) => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            // Map to source button onclick handler if present
            const srcBtn = sourceButtons[idx];
            // Close the portal first
            portal.remove();
            if (srcBtn) srcBtn.click();
        });
    });

    // Close on outside click, scroll, or resize
    const closePortal = (e) => {
        if (!portal.contains(e.target) && e.target !== triggerBtn) {
            portal.remove();
            window.removeEventListener('scroll', closePortal, true);
            window.removeEventListener('resize', closePortal, true);
            document.removeEventListener('click', closePortal, true);
        }
    };
    setTimeout(() => { // defer to avoid immediate close from the same click
        document.addEventListener('click', closePortal, true);
        window.addEventListener('scroll', closePortal, true);
        window.addEventListener('resize', closePortal, true);
    }, 0);
};

DocumentsManager.prototype.toggleExportDropdown = function() {
    const dropdown = document.getElementById('exportDropdown');
    if (dropdown) {
        dropdown.classList.toggle('show');
        // Inject actions if not present
        if (!dropdown.dataset.enhanced) {
            dropdown.dataset.enhanced = '1';
            try {
                // Append items if container is a list; otherwise leave as-is
                const btnSnap = document.createElement('button'); btnSnap.className='dropdown-item'; btnSnap.innerHTML='<i class="fas fa-database"></i> Xuất snapshot';
                const btnImport = document.createElement('button'); btnImport.className='dropdown-item'; btnImport.innerHTML='<i class="fas fa-upload"></i> Nhập snapshot';
                const btnBackup = document.createElement('button'); btnBackup.className='dropdown-item'; btnBackup.innerHTML='<i class="fas fa-save"></i> Tạo backup';
                dropdown.appendChild(btnSnap); dropdown.appendChild(btnImport); dropdown.appendChild(btnBackup);
                const canExport = window.storageManager?.can?.('export','system');
                const canImport = window.storageManager?.can?.('import','system');
                const canBackup = window.storageManager?.can?.('backup','system');
                if (!canExport) btnSnap.setAttribute('disabled','disabled');
                if (!canImport) btnImport.setAttribute('disabled','disabled');
                if (!canBackup) btnBackup.setAttribute('disabled','disabled');

                btnSnap.addEventListener('click', ()=>{
                    if (!window.storageManager?.can?.('export','system')) return;
                    const snap = storage.exportAllData();
                    if (!snap) { showNotification('Không thể tạo snapshot', 'error'); return; }
                    const blob = new Blob([JSON.stringify(snap)], {type:'application/json'});
                    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'snapshot.json'; a.click(); URL.revokeObjectURL(a.href);
                    showNotification('Đã xuất snapshot', 'success');
                });
                btnImport.addEventListener('click', ()=>{
                    if (!window.storageManager?.can?.('import','system')) return;
                    const inp = document.createElement('input'); inp.type='file'; inp.accept='.json,application/json';
                    inp.onchange = async () => { const f = inp.files[0]; if (!f) return; try { const txt = await f.text(); const snap = JSON.parse(txt); const ok = storage.importAllData(snap, { merge:true }); showNotification(ok?'Đã nhập snapshot':'Nhập snapshot thất bại', ok?'success':'error'); if (ok) documentsManager.loadDocuments(); } catch(e){ console.error(e); showNotification('Tệp snapshot không hợp lệ','error'); } };
                    inp.click();
                });
                btnBackup.addEventListener('click', ()=>{ if (!window.storageManager?.can?.('backup','system')) return; const ok = storage.addBackupSnapshot(); showNotification(ok?'Đã tạo backup':'Tạo backup thất bại', ok?'success':'error'); });
            } catch(_) {}
        }
    }
};

// Download attachment(s) – supports legacy single fields & new attachments[] array
DocumentsManager.prototype.downloadAttachment = function(id, index) {
    const all = storage.getDocuments();
    const docs = [].concat(all.incoming||[], all.outgoing||[]);
    const doc = docs.find(d => d.id === id);
    if (!doc) { showNotification('Không tìm thấy văn bản', 'error'); return; }
    // New multi attachments array
    if (Array.isArray(doc.attachments) && doc.attachments.length) {
        let att = null;
        if (typeof index === 'number') {
            att = doc.attachments[index];
        } else if (doc.attachments.length === 1) {
            att = doc.attachments[0];
        } else {
            // Nếu nhiều tệp & chưa chọn index: hiển thị prompt chọn
            const names = doc.attachments.map((a,i)=> (i+1)+'. '+a.name).join('\n');
            const pick = prompt('Chọn số thứ tự tệp để tải:\n'+names,'1');
            const idx = parseInt(pick,10)-1;
            if (!isNaN(idx) && doc.attachments[idx]) att = doc.attachments[idx];
        }
        if (!att) { showNotification('Hủy tải tệp', 'info'); return; }
        if (att.inline && att.data) {
            const a = document.createElement('a'); a.href = att.data; a.download = att.name; document.body.appendChild(a); a.click(); a.remove();
        } else {
            // Không có data (tệp lớn) -> tạo blob rỗng giữ tên
            const empty = new Blob([new Uint8Array()], { type: att.type||'application/octet-stream'});
            const url = URL.createObjectURL(empty); const a = document.createElement('a'); a.href=url; a.download=att.name; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(url); a.remove();},400);
            showNotification('Tệp lớn chỉ lưu metadata - không có nội dung nhúng', 'info');
        }
        return;
    }
    // Legacy single attachment fields
    if (doc.attachmentDataUrl && doc.attachmentName) {
        const a = document.createElement('a'); a.href = doc.attachmentDataUrl; a.download = doc.attachmentName; document.body.appendChild(a); a.click(); a.remove(); return; }
    if (doc.attachmentName) {
        const emptyBlob = new Blob([new Uint8Array()], { type: doc.attachmentType || 'application/octet-stream' });
        const url = URL.createObjectURL(emptyBlob);
        const a = document.createElement('a'); a.href=url; a.download=doc.attachmentName; document.body.appendChild(a); a.click(); setTimeout(()=>{URL.revokeObjectURL(url); a.remove();},400);
        showNotification('Tệp cũ chỉ lưu tên - không có nội dung nhúng', 'info');
        return;
    }
    showNotification('Không có tệp đính kèm', 'info');
};

// Navigation methods
DocumentsManager.prototype.goToPage = function(page) {
    this.currentPage = page;
    this.loadDocuments();
};

DocumentsManager.prototype.previousPage = function() {
    if (this.currentPage > 1) {
        this.currentPage--;
        this.loadDocuments();
    }
};

DocumentsManager.prototype.nextPage = function() {
    const documents = storage.getDocuments();
    const docs = this.currentTab === 'incoming' ? documents.incoming : documents.outgoing;
    const filteredDocs = this.applyFilters(docs);
    const totalPages = Math.ceil(filteredDocs.length / this.itemsPerPage);
    
    if (this.currentPage < totalPages) {
        this.currentPage++;
        this.loadDocuments();
    }
};

DocumentsManager.prototype.previousPageOut = function() {
    this.previousPage();
};

DocumentsManager.prototype.nextPageOut = function() {
    this.nextPage();
};

DocumentsManager.prototype.clearFilters = function() {
    this.filters = {
        search: '',
        status: '',
        organization: '',
        fromDate: '',
    toDate: '',
    overdueOnly: false,
    hasAttachment: false
    };
    
    // Clear UI
    const searchInput = document.getElementById('documentSearch');
    const statusFilter = document.getElementById('statusFilter');
    const organizationFilter = document.getElementById('organizationFilter');
    const fromDateFilter = document.getElementById('fromDateFilter');
    const toDateFilter = document.getElementById('toDateFilter');

    if (searchInput) searchInput.value = '';
    if (statusFilter) statusFilter.value = '';
    if (organizationFilter) organizationFilter.value = '';
    if (fromDateFilter) fromDateFilter.value = '';
    if (toDateFilter) toDateFilter.value = '';

    this.currentPage = 1;
    this.saveViewState();
    this.loadDocuments();
};

DocumentsManager.prototype.filterOverdue = function() {
    this.filters.overdueOnly = true;
    const statusFilter = document.getElementById('statusFilter');
    if (statusFilter) statusFilter.value = '';
    this.currentPage = 1;
    this.saveViewState();
    this.loadDocuments();
};

// Persist current view state
DocumentsManager.prototype.saveViewState = function() {
    try {
        const state = {
            tab: this.currentTab,
            sortField: this.sortField,
            sortDirection: this.sortDirection,
            filters: this.filters
        };
        localStorage.setItem('docs:view:state', JSON.stringify(state));
    } catch (_) {}
};

// Render quick filter chips under the search box
DocumentsManager.prototype.renderQuickFilterChips = function() {
    const container = document.getElementById('quickFilterChips');
    if (!container) return;
    const chips = [];
    // Status quick chips (single-select behavior)
    const statusMap = [
        { key:'pending', label:'Chờ xử lý' },
        { key:'processing', label:'Đang xử lý' },
        { key:'completed', label:'Hoàn thành' }
    ];
    statusMap.forEach(s => {
        const active = this.filters.status === s.key;
        chips.push(`<button class="filter-chip ${active?'active':''}" data-chip="status" data-value="${s.key}" title="Lọc: ${s.label}">${s.label}${active?'<span class="chip-x" aria-hidden="true">×</span>':''}</button>`);
    });
    // Overdue chip (by deadline)
    chips.push(`<button class="filter-chip ${this.filters.overdueOnly?'active':''}" data-chip="overdue">Quá hạn${this.filters.overdueOnly?'<span class="chip-x">×</span>':''}</button>`);
    // Has attachment chip
    chips.push(`<button class="filter-chip ${this.filters.hasAttachment?'active':''}" data-chip="hasAttachment">Có tệp${this.filters.hasAttachment?'<span class=\"chip-x\">×</span>':''}</button>`);
    // Organization selected chip
    if (this.filters.organization) {
        const org = this.filters.organization;
        chips.push(`<button class="filter-chip active" data-chip="organization">Cơ quan: ${org}<span class="chip-x">×</span></button>`);
    }
    // Clear all if any filter active
    const anyActive = this.filters.search || this.filters.status || this.filters.organization || this.filters.fromDate || this.filters.toDate || this.filters.overdueOnly || this.filters.hasAttachment;
    if (anyActive) {
        chips.push(`<button class="filter-chip clear" data-chip="clear">Xóa bộ lọc</button>`);
    }
    container.innerHTML = chips.join('');
    // Bind events (delegate once)
    if (!container.dataset.bound) {
        container.dataset.bound = '1';
        container.addEventListener('click', (e) => {
            const btn = e.target.closest('.filter-chip');
            if (!btn) return;
            const type = btn.getAttribute('data-chip');
            if (type === 'status') {
                const val = btn.getAttribute('data-value');
                // toggle: if already active, clear; else set
                this.filters.status = (this.filters.status === val) ? '' : val;
                const statusSel = document.getElementById('statusFilter');
                if (statusSel) statusSel.value = this.filters.status;
            } else if (type === 'overdue') {
                this.filters.overdueOnly = !this.filters.overdueOnly;
            } else if (type === 'hasAttachment') {
                this.filters.hasAttachment = !this.filters.hasAttachment;
            } else if (type === 'organization') {
                this.filters.organization = '';
                const orgSel = document.getElementById('organizationFilter');
                if (orgSel) orgSel.value = '';
            } else if (type === 'clear') {
                this.clearFilters();
                this.renderQuickFilterChips();
                return;
            }
            this.currentPage = 1;
            this.saveViewState();
            this.loadDocuments();
            this.renderQuickFilterChips();
        });
    }
};

// Right-side drawer to show details and quick actions
DocumentsManager.prototype.openDocumentDrawer = function(id) {
    const all = storage.getDocuments();
    let doc = (all.incoming||[]).find(d=>String(d.id)===String(id));
    let type = 'incoming';
    if (!doc) { doc = (all.outgoing||[]).find(d=>String(d.id)===String(id)); type = 'outgoing'; }
    if (!doc) { showNotification('Không tìm thấy văn bản', 'error'); return; }

    // Build drawer UI
    const overlayId = 'docDrawerOverlay';
    let overlay = document.getElementById(overlayId);
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.id = overlayId;
        overlay.className = 'doc-drawer-overlay';
        overlay.innerHTML = `<div class="doc-drawer" role="dialog" aria-modal="true" aria-labelledby="docDrawerTitle">
            <div class="doc-drawer-header">
                <div class="title" id="docDrawerTitle">${type==='incoming'?'Văn bản đến':'Văn bản đi'}</div>
                <button class="drawer-close" aria-label="Đóng">×</button>
            </div>
            <div class="doc-drawer-body"></div>
        </div>`;
        document.body.appendChild(overlay);
        // close handlers
        overlay.addEventListener('click', (e)=>{ if (e.target === overlay) this.closeDocumentDrawer(); });
        overlay.querySelector('.drawer-close').addEventListener('click', ()=> this.closeDocumentDrawer());
        document.addEventListener('keydown', (ev)=>{ if (ev.key==='Escape') this.closeDocumentDrawer(); });
    }

    // Compose body content
    const deadlineText = type==='incoming' ? (doc.deadline? new Date(doc.deadline).toLocaleDateString('vi-VN') : '—') : (doc.date? new Date(doc.date).toLocaleDateString('vi-VN') : (doc.issueDate? new Date(doc.issueDate).toLocaleDateString('vi-VN'):'—'));
    const org = doc.organization || doc.issuer || doc.recipient || '';
    const directive = type==='incoming' ? (doc.direction || this.getLatestApproval(doc)?.comment || '—') : '';
    const approvalBlock = type==='incoming' ? `
        <div class="drawer-section">
            <div class="section-title">Duyệt nhanh</div>
            <div class="form-group"><label for="drawerApprovalComment">Ý kiến phản hồi</label>
                <textarea id="drawerApprovalComment" rows="3" placeholder="Nhập nhận xét..."></textarea>
            </div>
            <div class="form-row" style="display:flex;gap:8px;flex-wrap:wrap;">
                <button class="btn btn-primary" id="drawerApprove">Duyệt</button>
                <button class="btn" id="drawerReturn">Trả lại</button>
                <button class="btn" id="drawerDraft">Lưu tạm</button>
            </div>
        </div>` : '';
    const assignBlock = `
        <div class="drawer-section">
            <div class="section-title">Phân công</div>
            <div class="form-row" style="display:flex;gap:8px;align-items:center;">
                <select id="drawerAssignee" style="flex:1;min-width:160px;"><option value="">-- Chọn người thực hiện --</option>${(window.storageManager?.getStaff?.()||[]).map(s=>`<option value="${(s.fullName||s.name||s.email||'').replace(/"/g,'&quot;')}">${(s.fullName||s.name||s.email||'')}</option>`).join('')}</select>
                <button class="btn" id="drawerAssignSave">Lưu</button>
            </div>
        </div>`;
    const reminderBlock = `
        <div class="drawer-section">
            <div class="section-title">Nhắc việc</div>
            <button class="btn" id="drawerCreateReminder">Tạo nhắc việc</button>
        </div>`;
    let attachmentHtml = 'Không có';
    if (Array.isArray(doc.attachments) && doc.attachments.length) {
        if (doc.attachments.length === 1) {
            attachmentHtml = `<a href="#" class="drawerAtt" data-att="0">${doc.attachments[0].name}</a>`;
        } else {
            attachmentHtml = '<ul class="drawer-att-list">' + doc.attachments.map((a,i)=>`<li><a href="#" class="drawerAtt" data-att="${i}">${a.name}</a> <span class="att-size">(${Math.round(a.size/1024)} KB${!a.inline?' - meta':''})</span></li>`).join('') + '</ul>';
        }
    } else if (doc.attachmentName) {
        attachmentHtml = `<a href="#" id="drawerDownload">${doc.attachmentName}</a>`;
    }
    const statusBadge = this.renderStatusBadge(doc.status || (type==='incoming'?'processing':'draft'));
    const bodyHtml = `
        <div class="drawer-meta">
            <div><strong>${type==='incoming'?'Số đến':'Số hiệu'}:</strong> ${doc.number || doc.incomingNumber || '—'}</div>
            <div><strong>${type==='incoming'?'Ngày đến':'Ngày ban hành'}:</strong> ${doc.date ? new Date(doc.date).toLocaleDateString('vi-VN') : (doc.issueDate? new Date(doc.issueDate).toLocaleDateString('vi-VN') : '—')}</div>
            <div><strong>${type==='incoming'?'Cơ quan ban hành':'Nơi nhận'}:</strong> ${org || '—'}</div>
            ${type==='incoming'?`<div><strong>Hạn xử lý:</strong> ${this.renderDeadlineChip(doc.deadline) || '—'}</div>`:''}
            <div><strong>Trạng thái:</strong> ${statusBadge}</div>
            ${type==='incoming'?`<div><strong>Ý kiến:</strong> <div style="margin-top:4px">${(directive||'').replace(/</g,'&lt;').replace(/>/g,'&gt;')}</div></div>`:''}
            ${type==='incoming'?`<div><strong>Tệp đính kèm:</strong> ${attachmentHtml}</div>`:''}
        </div>
        ${approvalBlock}
        ${assignBlock}
        ${reminderBlock}
    `;
    overlay.querySelector('.doc-drawer-body').innerHTML = bodyHtml;

    // Wire actions
    if (type==='incoming') {
        const triggerApproval = async (explicit) => {
            const comment = document.getElementById('drawerApprovalComment').value || '';
            const entry = { status: explicit, comment, at: new Date().toISOString() };
            const user = window.storageManager?.getCurrentUser?.();
            entry.by = user?.fullName || user?.username || 'Người duyệt';
            const docs2 = storage.getDocuments();
            const arr = docs2.incoming || [];
            const dIdx = arr.findIndex(x => x.id === doc.id);
            if (dIdx !== -1) {
                const current = arr[dIdx];
                const approvals = Array.isArray(current.approvals) ? current.approvals : [];
                approvals.push(entry);
                const statusMap = { approved: 'completed', needs_changes: 'processing', rejected: 'overdue' };
                const updates = { approvals, direction: entry.comment || current.direction || '' };
                updates.status = statusMap[entry.status] || current.status;
                storage.updateDocument('incoming', doc.id, updates);
                showNotification('Đã cập nhật phê duyệt', 'success');
                this.loadDocumentsForTab(this.currentTab);
            }
        };
        overlay.querySelector('#drawerApprove')?.addEventListener('click', ()=> triggerApproval('approved'));
        overlay.querySelector('#drawerReturn')?.addEventListener('click', ()=> triggerApproval('needs_changes'));
        overlay.querySelector('#drawerDraft')?.addEventListener('click', ()=>{
            const comment = document.getElementById('drawerApprovalComment').value || '';
            const entry = { status: 'approved', comment, at: new Date().toISOString(), draft:true };
            const user = window.storageManager?.getCurrentUser?.();
            entry.by = user?.fullName || user?.username || 'Người duyệt';
            const docs2 = storage.getDocuments();
            const arr = docs2.incoming || [];
            const dIdx = arr.findIndex(x => x.id === doc.id);
            if (dIdx !== -1) {
                const current = arr[dIdx];
                const approvals = Array.isArray(current.approvals) ? current.approvals : [];
                approvals.push(entry);
                storage.updateDocument('incoming', doc.id, { approvals });
                showNotification('Đã lưu tạm', 'success');
                this.loadDocumentsForTab(this.currentTab);
            }
        });
        // Legacy single attachment link
        overlay.querySelector('#drawerDownload')?.addEventListener('click', (e)=>{ e.preventDefault(); this.downloadAttachment(doc.id); });
        // New multi-attachment links
        overlay.querySelectorAll('.drawerAtt[data-att]')?.forEach(a=>{
            a.addEventListener('click',(ev)=>{ ev.preventDefault(); const idx = parseInt(a.getAttribute('data-att'),10); this.downloadAttachment(doc.id, idx); });
        });
    }
    overlay.querySelector('#drawerAssignSave')?.addEventListener('click', ()=>{
        const name = overlay.querySelector('#drawerAssignee')?.value || '';
        if (!name) { showNotification('Chọn người thực hiện', 'error'); return; }
        const typeForUpdate = type;
        const ok = storage.updateDocument(typeForUpdate, doc.id, { implementer: name, history: [...(doc.history||[]), { action:'edited', by:(window.storageManager?.getCurrentUser?.()?.fullName||'Hệ thống'), at:new Date().toISOString(), changes:[{field:'implementer', from: doc.implementer||'', to: name}] }] });
        if (ok) { showNotification('Đã lưu phân công', 'success'); this.loadDocumentsForTab(this.currentTab); }
    });
    overlay.querySelector('#drawerCreateReminder')?.addEventListener('click', ()=>{ this.closeDocumentDrawer(); this.openCreateReminderModal(doc.id); });

    // Show drawer
    setTimeout(()=> overlay.classList.add('open'));
};

DocumentsManager.prototype.closeDocumentDrawer = function() {
    const overlay = document.getElementById('docDrawerOverlay');
    if (!overlay) return;
    overlay.classList.remove('open');
    setTimeout(()=> overlay.remove(), 150);
};

// CRUD operations
DocumentsManager.prototype.viewDocument = function(id) {
    // Find document across incoming/outgoing
    const all = storage.getDocuments();
    const incoming = all.incoming || [];
    const outgoing = all.outgoing || [];
    let doc = incoming.find(d => d.id === id);
    let type = 'incoming';
    if (!doc) {
        doc = outgoing.find(d => d.id === id);
        type = 'outgoing';
    }
    if (!doc) {
        showNotification('Không tìm thấy văn bản', 'error');
        return;
    }

    // Build details modal
    const rowsHtml = type === 'incoming'
        ? `
            <div class="detail-row"><strong>Số đến:</strong><span>${doc.number || doc.incomingNumber || ''}</span></div>
            <div class="detail-row"><strong>Ngày đến:</strong><span>${doc.date ? new Date(doc.date).toLocaleDateString('vi-VN') : ''}</span></div>
            <div class="detail-row"><strong>Cơ quan ban hành:</strong><span>${doc.organization || doc.issuer || ''}</span></div>
            <div class="detail-row"><strong>Hạn xử lý:</strong><span>${doc.deadline ? new Date(doc.deadline).toLocaleDateString('vi-VN') : ''}</span></div>
            <div class="detail-row"><strong>Trạng thái:</strong><span>${this.getStatusText(doc.status || 'processing')}</span></div>
            <div class="detail-row"><strong>Người thực hiện:</strong><span>${doc.implementer || ''}</span></div>
            <div class="detail-row"><strong>Độ ưu tiên:</strong><span>${doc.priority || 'Bình thường'}</span></div>
            <div class="detail-row"><strong>Loại văn bản:</strong><span>${doc.docType || ''}</span></div>
            <div class="detail-row"><strong>Ý kiến chỉ đạo:</strong><span>${doc.direction || ''}</span></div>
            <div class="detail-row"><strong>Ghi chú:</strong><span>${doc.note || ''}</span></div>
            <div class="detail-row"><strong>Tệp đính kèm:</strong>
                <span>${doc.attachmentName ? `<a href="#" onclick="documentsManager.downloadAttachment('${doc.id}');return false;">${doc.attachmentName}</a>` : 'Không có'}</span>
            </div>
        `
        : `
            <div class="detail-row"><strong>Số hiệu:</strong><span>${doc.number || ''}</span></div>
            <div class="detail-row"><strong>Ngày ban hành:</strong><span>${doc.issueDate ? new Date(doc.issueDate).toLocaleDateString('vi-VN') : (doc.date ? new Date(doc.date).toLocaleDateString('vi-VN') : '')}</span></div>
            <div class="detail-row"><strong>Nơi nhận:</strong><span>${doc.recipient || doc.organization || ''}</span></div>
            <div class="detail-row"><strong>Trạng thái:</strong><span>${this.getStatusText(doc.status || 'draft')}</span></div>
            <div class="detail-row"><strong>Người ký:</strong><span>${doc.signer || ''}</span></div>
            <div class="detail-row"><strong>Ghi chú:</strong><span>${doc.note || ''}</span></div>
        `;

    // Build history block
    const history = Array.isArray(doc.history) ? doc.history.slice().reverse() : [];
    // Build versions block (from StorageManager snapshots on edit)
    const versions = window.storageManager?.getDocumentVersions?.(doc.id) || [];
    const historyHtml = history.length
      ? `<div class="history-section" style="margin-top:16px;">
            <div style="display:flex;align-items:center;justify-content:space-between;">
                <h4 style="margin:0">Lịch sử</h4>
                <button type="button" class="btn btn-secondary" id="toggleHistoryBtn" style="padding:.25rem .75rem;">Hiển thị/Ẩn</button>
            </div>
            <div id="historyList" style="margin-top:8px;max-height:220px;overflow:auto;">
                ${history.map(h => `
                    <div class="history-item" style="padding:8px 0;border-bottom:1px solid #eee;">
                        <div><strong>${h.action === 'created' ? 'Tạo' : 'Chỉnh sửa'}</strong> bởi ${h.by || 'N/A'} • ${new Date(h.at).toLocaleString('vi-VN')}</div>
                        ${h.changes && h.changes.length ? `<ul style="margin:6px 0 0 18px;">${h.changes.map(c => `<li><code>${c.field}</code>: "${c.from ?? ''}" → "${c.to ?? ''}"</li>`).join('')}</ul>` : ''}
                    </div>
                `).join('')}
            </div>
        </div>`
      : `<div class="history-section" style="margin-top:16px; color:#6c757d;">Chưa có lịch sử thay đổi</div>`;
    const versionsHtml = versions.length
      ? `<div class="versions-section" style="margin-top:16px;">
            <div style="display:flex;align-items:center;justify-content:space-between;">
                <h4 style="margin:0">Phiên bản</h4>
            </div>
            <div id="versionsList" style="margin-top:8px;max-height:220px;overflow:auto;">
                ${versions.map((v, i) => `
                    <div class="version-item" style="padding:8px 0;border-bottom:1px solid #eee;display:flex;align-items:center;justify-content:space-between;gap:8px;">
                        <div>
                            <div><strong>#${versions.length - i}</strong> • ${new Date(v._versionAt||v.updatedAt||Date.now()).toLocaleString('vi-VN')}</div>
                            <div style="font-size:12px;color:#64748b;">${(v._versionBy||'')}</div>
                        </div>
                        <button class="btn btn-sm" data-restore-version="${i}"><i class="fas fa-rotate-left"></i> Khôi phục</button>
                    </div>
                `).join('')}
            </div>
        </div>`
      : '';

    // Update breadcrumbs to detail context
    try {
        window.dashboardManager?.setBreadcrumbs?.([
            'Quản lý văn bản',
            type === 'incoming' ? 'Văn bản đến' : 'Văn bản đi',
            'Chi tiết văn bản'
        ]);
    } catch (_) {}

    const modalHtml = `
        <div class="modal show" id="documentDetailModal" role="dialog" aria-modal="true">
            <div class="modal-content" onclick="event.stopPropagation()">
                <div class="modal-header">
                    <h3>${type === 'incoming' ? 'Chi tiết văn bản đến' : 'Chi tiết văn bản đi'}</h3>
                    <button class="modal-close" onclick="documentsManager.closeDocumentDetail('${doc.id}')">&times;</button>
                </div>
        <div class="modal-body">
                    <div class="detail-block">
                        <div class="detail-row"><strong>Nội dung:</strong><span>${doc.summary || ''}</span></div>
                        ${rowsHtml}
            ${historyHtml}
            ${versionsHtml}
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" onclick="documentsManager.closeDocumentDetail('${doc.id}')">Đóng</button>
                    ${type === 'incoming' ? `<button type="button" class="btn btn-primary" onclick="documentsManager.closeDocumentDetail('${doc.id}', true); documentsManager.editDocument('${doc.id}');">Chỉnh sửa</button>` : ''}
                </div>
            </div>
        </div>`;

    let container = document.getElementById('modalContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'modalContainer';
        document.body.appendChild(container);
    }
    container.innerHTML = modalHtml;
    const overlay = document.getElementById('documentDetailModal');
    if (overlay) overlay.addEventListener('click', (e)=>{ if(e.target===overlay) documentsManager.closeDocumentDetail(doc.id); }, {once:true});
    document.body.classList.add('modal-open');

    // Toggle history visibility
    const btn = document.getElementById('toggleHistoryBtn');
    if (btn) {
        btn.addEventListener('click', ()=>{
            const list = document.getElementById('historyList');
            if (!list) return;
            const isHidden = list.style.display === 'none';
            list.style.display = isHidden ? 'block' : 'none';
        });
    }
    // Close on Escape
    const escHandler = (ev) => { if (ev.key === 'Escape') { try { documentsManager.closeDocumentDetail(doc.id); } finally { document.removeEventListener('keydown', escHandler); } } };
    document.addEventListener('keydown', escHandler);
    // Restore version events
    try {
        document.querySelectorAll('[data-restore-version]')?.forEach(btn => {
            btn.addEventListener('click', () => {
                const idx = Number(btn.getAttribute('data-restore-version'));
                const ok = window.storageManager?.restoreDocumentVersion?.(type, doc.id, idx);
                if (ok) {
                    showNotification('Đã khôi phục phiên bản', 'success');
                    documentsManager.closeDocumentDetail(doc.id, true);
                    documentsManager.loadDocumentsForTab(type);
                } else {
                    showNotification('Khôi phục thất bại', 'error');
                }
            });
        });
    } catch(_) {}
};

// Close detail modal, restore breadcrumbs, and briefly highlight the row
DocumentsManager.prototype.closeDocumentDetail = function(id, skipHighlight = false) {
    closeModal('documentDetailModal');
    try { window.dashboardManager?.setBreadcrumbs?.(null); } catch (_) {}
    if (!skipHighlight) {
        // Try highlight in current tab table row
        const row = document.querySelector(`.documents-table tbody tr[data-id="${id}"]`);
        if (row) {
            row.classList.add('row-highlight');
            setTimeout(() => row.classList.remove('row-highlight'), 1600);
            // Scroll into view if needed
            row.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }
};

DocumentsManager.prototype.editDocument = function(id) {
    // Locate document and its type
    const docsObj = storage.getDocuments();
    let type = 'incoming';
    let doc = (docsObj.incoming || []).find(d => d.id === id);
    if (!doc) { type = 'outgoing'; doc = (docsObj.outgoing || []).find(d => d.id === id); }
    if (!doc) { showNotification('Không tìm thấy văn bản', 'error'); return; }

    // Build edit modal with the same form as create
    const formHtml = type === 'incoming' ? getIncomingDocumentForm() : getOutgoingDocumentForm();
    const modalHtml = `
        <div class="modal show" id="documentEditModal" role="dialog" aria-modal="true">
            <div class="modal-content large" onclick="event.stopPropagation()">
                <div class="modal-header">
                    <h3>Chỉnh sửa văn bản ${type === 'incoming' ? 'đến' : 'đi'}</h3>
                    <button class="modal-close" onclick="closeModal('documentEditModal')">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="documentEditForm">${formHtml}</form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" onclick="closeModal('documentEditModal')">Hủy</button>
                    <button type="button" class="btn btn-primary" id="saveEditBtn">Lưu thay đổi</button>
                </div>
            </div>
        </div>`;

    let container = document.getElementById('modalContainer');
    if (!container) { container = document.createElement('div'); container.id = 'modalContainer'; document.body.appendChild(container); }
    container.innerHTML = modalHtml;
    const overlay = document.getElementById('documentEditModal');
    if (overlay) overlay.addEventListener('click', (e)=>{ if(e.target===overlay) closeModal('documentEditModal'); }, {once:true});
    document.body.classList.add('modal-open');

    // Prefill fields
    if (type === 'incoming') {
        const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
        set('incomingNumber', doc.number || doc.incomingNumber);
        set('receivedDate', doc.date ? new Date(doc.date).toISOString().substring(0,10) : (doc.receivedDate || ''));
        set('summary', doc.summary);
        set('type', doc.docType);
        set('priority', doc.priority || 'Bình thường');
        set('status', doc.status || 'processing');
        set('issuer', doc.organization || doc.issuer);
        set('implementer', doc.implementer);
        set('deadline', doc.deadline ? new Date(doc.deadline).toISOString().substring(0,10) : '');
        set('direction', doc.direction);
        set('note', doc.note);
    } else {
        const set = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
        set('number', doc.number);
        const d = doc.issueDate || doc.date; set('issueDate', d ? new Date(d).toISOString().substring(0,10) : '');
        set('type', doc.docType || doc.type);
        set('summary', doc.summary);
        set('signer', doc.signer);
        set('implementer', doc.implementer);
        set('recipient', doc.recipient || doc.organization);
        set('status', doc.status || 'draft');
        set('note', doc.note);
    }

    // Save handler (async to handle file)
    const saveBtn = document.getElementById('saveEditBtn');
    if (saveBtn) {
        saveBtn.addEventListener('click', async () => {
            const form = document.getElementById('documentEditForm');
            const fd = new FormData(form);
            const data = {}; for (let [k,v] of fd.entries()) data[k]=v;

            // Basic validation
            if (type === 'incoming') {
                if (!data.incomingNumber || !data.receivedDate || !data.summary || !data.issuer) { showNotification('Vui lòng nhập đủ thông tin bắt buộc', 'error'); return; }
            } else {
                if (!data.number || !data.issueDate || !data.type || !data.summary) { showNotification('Vui lòng nhập đủ thông tin bắt buộc', 'error'); return; }
            }

            // Handle attachment replacement (incoming only)
            const fileInput = form.querySelector('#attachment');
            const newFile = fileInput && fileInput.files && fileInput.files[0] ? fileInput.files[0] : null;
            const updates = {};
            if (type === 'incoming') {
                updates.number = data.incomingNumber;
                updates.date = data.receivedDate;
                updates.summary = data.summary;
                updates.organization = data.issuer || '';
                updates.issuer = data.issuer || '';
                updates.direction = data.direction || '';
                updates.implementer = data.implementer || '';
                updates.deadline = data.deadline || '';
                updates.docType = data.type || '';
                updates.priority = data.priority || 'Bình thường';
                updates.status = data.status || 'processing';
                updates.note = data.note || '';
            } else {
                updates.number = data.number;
                updates.issueDate = data.issueDate;
                updates.date = data.issueDate;
                updates.summary = data.summary;
                updates.docType = data.type;
                updates.organization = data.recipient || '';
                updates.recipient = data.recipient || '';
                updates.signer = data.signer || '';
                updates.implementer = data.implementer || '';
                updates.status = data.status || 'draft';
                updates.note = data.note || '';
            }

            if (type === 'incoming' && newFile) {
                const allowedExt = ['pdf','doc','docx','xls','xlsx','rar'];
                const ext = newFile.name.split('.').pop().toLowerCase();
                if (!allowedExt.includes(ext)) { showNotification('Định dạng tệp không được hỗ trợ.', 'error'); return; }
                const MAX_SIZE = 3 * 1024 * 1024;
                updates.attachmentName = newFile.name;
                updates.attachmentType = newFile.type;
                updates.attachmentSize = newFile.size;
                if (newFile.size <= MAX_SIZE) {
                    try {
                        updates.attachmentDataUrl = await readFileAsDataURL(newFile);
                    } catch (e) {
                        console.error('Read file error:', e);
                        showNotification('Không đọc được nội dung tệp đính kèm.', 'error');
                    }
                } else {
                    showNotification('Tệp lớn, chỉ lưu tên tệp.', 'info');
                    updates.attachmentDataUrl = '';
                }
            }

            // Compute changes for history
            const changes = [];
            const fieldsToTrack = type === 'incoming'
                ? ['number','date','summary','organization','issuer','direction','implementer','deadline','docType','priority','status','note','attachmentName']
                : ['number','issueDate','date','summary','docType','organization','recipient','signer','implementer','status','note'];
            fieldsToTrack.forEach(f => {
                const before = doc[f];
                const after = updates.hasOwnProperty(f) ? updates[f] : before;
                if (String(before ?? '') !== String(after ?? '')) {
                    changes.push({ field: f, from: before, to: after });
                }
            });
            // Append history
            const user = window.storageManager?.getCurrentUser?.();
            const by = user?.fullName || user?.username || 'Hệ thống';
            updates.history = Array.isArray(doc.history) ? [...doc.history, { action: 'edited', by, at: new Date().toISOString(), changes }] : [{ action: 'edited', by, at: new Date().toISOString(), changes }];

            const ok = storage.updateDocument(type, doc.id, updates);
            if (ok) {
                showNotification('Đã cập nhật văn bản', 'success');
                closeModal('documentEditModal');
                this.loadDocumentsForTab(this.currentTab);
                this.updateDocumentStats();
            } else {
                showNotification('Cập nhật thất bại', 'error');
            }
        });
    }
};

DocumentsManager.prototype.deleteDocument = function(id) {
    if (!window.storageManager?.can?.('delete','document')) { showNotification('Bạn không có quyền xóa văn bản', 'error'); return; }
    if (!confirm('Bạn có chắc chắn muốn xóa văn bản này?')) return;
    const type = this.currentTab === 'outgoing' ? 'outgoing' : 'incoming';
    const ok = storage.deleteDocument(type, id);
    if (ok) {
        showNotification('Đã xóa văn bản', 'success');
        this.loadDocumentsForTab(this.currentTab);
        this.updateDocumentStats();
    } else {
        showNotification('Không thể xóa văn bản', 'error');
    }
};

// Export functions
DocumentsManager.prototype.exportToExcel = function() {
    // Export current view (filtered + sorted, all pages) to CSV (offline-safe)
    try {
        const docs = storage.getDocuments();
        const arrRaw = this.currentTab === 'incoming' ? (docs.incoming||[]) : (docs.outgoing||[]);
        const arr = this.applySorting(this.applyFilters([...arrRaw]));
        const headers = this.currentTab === 'incoming'
            ? ['Số đến','Ngày đến','Nội dung','Cơ quan ban hành','Chỉ đạo','Thực hiện','Hạn xử lý']
            : ['Số hiệu','Nội dung','Nơi nhận','Người ký','Thực hiện','Ngày ban hành','Trạng thái'];
        const rows = arr.map(d => this.currentTab === 'incoming'
            ? [d.number||d.incomingNumber||'', d.date?new Date(d.date).toLocaleDateString('vi-VN'):'', (d.summary||'').replace(/\s+/g,' ').trim(), d.organization||d.issuer||'', (this.getLatestApproval(d)?.comment||d.direction||'').replace(/\s+/g,' ').trim(), d.implementer||'', d.deadline?new Date(d.deadline).toLocaleDateString('vi-VN'):'' ]
            : [d.number||'', (d.summary||'').replace(/\s+/g,' ').trim(), d.organization||d.recipient||'', d.signer||'', d.implementer||'', d.date?new Date(d.date).toLocaleDateString('vi-VN'):(d.issueDate?new Date(d.issueDate).toLocaleDateString('vi-VN'):''), d.status||'']
        );
        const csv = [headers, ...rows].map(r => r.map(v => '"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');
        const blob = new Blob(["\ufeff"+csv], {type:'text/csv;charset=utf-8;'});
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = this.currentTab === 'incoming' ? 'van-ban-den.csv' : 'van-ban-di.csv';
        document.body.appendChild(a);
        a.click();
        setTimeout(()=>{ URL.revokeObjectURL(a.href); a.remove(); }, 200);
        showNotification('Đã xuất CSV khung nhìn hiện tại', 'success');
    } catch(e) {
        console.error(e);
        showNotification('Xuất CSV không thành công', 'error');
    }
    this.toggleExportDropdown();
};

DocumentsManager.prototype.exportToPDF = function() {
    console.log('Export to PDF');
    this.toggleExportDropdown();
};

DocumentsManager.prototype.printDocuments = function() {
    console.log('Print documents');
    this.toggleExportDropdown();
};

// ===== Approval Workflow =====
DocumentsManager.prototype.openApprovalModal = function(id) {
    const docs = storage.getDocuments();
    const doc = (docs.incoming || []).find(d => d.id === id);
    if (!doc) { showNotification('Không tìm thấy văn bản', 'error'); return; }

    const createdAt = doc.createdAt ? new Date(doc.createdAt).toLocaleString('vi-VN') : '';
    const creator = (window.storageManager?.getUsers?.() || []).find(u => u.id === doc.createdBy);
    const creatorName = creator?.fullName || creator?.username || 'N/A';

    const modalHtml = `
        <div class="modal show" id="approvalModal" role="dialog" aria-modal="true">
            <div class="modal-content large" onclick="event.stopPropagation()">
                <div class="modal-header">
                    <h3>Duyệt ý kiến chỉ đạo</h3>
                    <button class="modal-close" onclick="closeModal('approvalModal')">&times;</button>
                </div>
                <div class="modal-body">
                    <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:start;">
                        <div style="border-right:1px solid #eee;padding-right:12px;">
                            <h4 style="margin:0 0 8px 0;">Thông tin hiện có</h4>
                            <div class="detail-row"><strong>Ngày tạo:</strong><span>${createdAt}</span></div>
                            <div class="detail-row"><strong>Người nhập:</strong><span>${creatorName}</span></div>
                            <div class="detail-row"><strong>Ý kiến chỉ đạo:</strong><span>${doc.direction || '(chưa có)'}</span></div>
                        </div>
                        <div>
                            <h4 style="margin:0 0 8px 0;">Hành động duyệt</h4>
                            <div class="form-group">
                                <label for="approvalComment">Ý kiến phản hồi</label>
                                <textarea id="approvalComment" rows="4" placeholder="Nhập nhận xét..." style="width:100%;"></textarea>
                            </div>
                            <div class="form-group">
                                <label for="approvalStatus">Trạng thái</label>
                                <select id="approvalStatus" style="width:100%;padding:.5rem;border:1px solid #e5e7eb;border-radius:6px;">
                                    <option value="approved">Chấp thuận</option>
                                    <option value="needs_changes">Yêu cầu chỉnh sửa</option>
                                    <option value="rejected">Từ chối</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="approvalFile">Tệp đính kèm (tuỳ chọn)</label>
                                <input type="file" id="approvalFile" accept=".pdf,.doc,.docx,.xls,.xlsx,.rar" />
                            </div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer" style="gap:.5rem;flex-wrap:wrap;">
                    <button type="button" class="btn btn-secondary" onclick="closeModal('approvalModal')">Hủy</button>
                    <button type="button" class="btn" id="btnReturnApproval">Trả lại</button>
                    <button type="button" class="btn btn-primary" id="btnApprove">Duyệt</button>
                    <button type="button" class="btn" id="btnSaveDraft">Lưu tạm</button>
                </div>
            </div>
        </div>`;

    let container = document.getElementById('modalContainer');
    if (!container) { container = document.createElement('div'); container.id = 'modalContainer'; document.body.appendChild(container); }
    container.innerHTML = modalHtml;
    const overlay = document.getElementById('approvalModal');
    if (overlay) overlay.addEventListener('click', (e)=>{ if(e.target===overlay) closeModal('approvalModal'); }, {once:true});
    document.body.classList.add('modal-open');

    const getPayload = async (explicitStatus) => {
        const status = explicitStatus || document.getElementById('approvalStatus').value;
        const comment = document.getElementById('approvalComment').value || '';
        const fileEl = document.getElementById('approvalFile');
        const file = fileEl?.files && fileEl.files[0] ? fileEl.files[0] : null;
        const entry = { status, comment, at: new Date().toISOString() };
        const user = window.storageManager?.getCurrentUser?.();
        entry.by = user?.fullName || user?.username || 'Người duyệt';
        if (file) {
            const allowed = ['pdf','doc','docx','xls','xlsx','rar'];
            const ext = file.name.split('.').pop().toLowerCase();
            if (!allowed.includes(ext)) { showNotification('Định dạng tệp không hỗ trợ', 'error'); return null; }
            const MAX = 3*1024*1024;
            entry.fileName = file.name; entry.fileType = file.type; entry.fileSize = file.size;
            if (file.size <= MAX) {
                try { entry.fileDataUrl = await readFileAsDataURL(file); } catch(e) { console.error(e); }
            }
        }
        return entry;
    };

    const updateAndNotify = (docId, entry, isDraft=false) => {
        const docs2 = storage.getDocuments();
        const arr = docs2.incoming || [];
        const dIdx = arr.findIndex(x => x.id === docId);
        if (dIdx === -1) return;
        const current = arr[dIdx];
        const approvals = Array.isArray(current.approvals) ? current.approvals : [];
        approvals.push({ ...entry, draft: isDraft });
        // status mapping: only set a final status if not draft
        const statusMap = { approved: 'completed', needs_changes: 'processing', rejected: 'overdue' };
        // Overwrite displayed directive with reviewer comment if provided (per requirement)
        const updates = { approvals, direction: entry.comment || current.direction || '' };
        if (!isDraft) updates.status = statusMap[entry.status] || current.status;
        storage.updateDocument('incoming', docId, updates);

        // notify creator (simplified toast)
        const who = (window.storageManager?.getUsers?.() || []).find(u => u.id === current.createdBy);
        const toName = who?.fullName || who?.username || 'người nhập';
        const msg = entry.status === 'approved' ? 'Đã chấp thuận' : entry.status === 'rejected' ? 'Đã từ chối' : 'Yêu cầu chỉnh sửa';
        showNotification(`Thông báo đến ${toName}: ${msg}.`, 'info');
    };

    const refreshView = () => {
        // Reload only current tab view
        this.loadDocumentsForTab(this.currentTab);
        this.updateDocumentStats();
    };
    document.getElementById('btnApprove')?.addEventListener('click', async () => {
        const entry = await getPayload('approved'); if (!entry) return; updateAndNotify(id, entry, false); closeModal('approvalModal'); refreshView(); });
    document.getElementById('btnReturnApproval')?.addEventListener('click', async () => {
        const entry = await getPayload('needs_changes'); if (!entry) return; updateAndNotify(id, entry, false); closeModal('approvalModal'); refreshView(); });
    document.getElementById('btnSaveDraft')?.addEventListener('click', async () => {
        const entry = await getPayload(document.getElementById('approvalStatus').value); if (!entry) return; updateAndNotify(id, entry, true); closeModal('approvalModal'); refreshView(); });
};

DocumentsManager.prototype.showPendingNotifications = function() {
    // Optional: surface info about items awaiting approval
    const all = storage.getDocuments();
    const pending = (all.incoming||[]).filter(d => (d.approvals||[]).some(a => a.draft));
    if (pending.length > 0) {
        showNotification(`Có ${pending.length} phiếu duyệt đang lưu tạm.`, 'info');
    }
};

// Pagination methods
DocumentsManager.prototype.renderPagination = function(totalItems, tabName) {
    const totalPages = Math.ceil(totalItems / this.itemsPerPage);
    const paginationContainer = document.getElementById(`${tabName}-pagination`);
    
    if (!paginationContainer || totalPages <= 1) return;
    
    let paginationHtml = '';
    
    // Previous button
    paginationHtml += `
        <button class="pagination-btn ${this.currentPage === 1 ? 'disabled' : ''}" 
                onclick="documentsManager.goToPage(${this.currentPage - 1}, '${tabName}')"
                ${this.currentPage === 1 ? 'disabled' : ''}>
            <i class="fas fa-chevron-left"></i>
        </button>
    `;
    
    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
        if (i === 1 || i === totalPages || (i >= this.currentPage - 1 && i <= this.currentPage + 1)) {
            paginationHtml += `
                <button class="pagination-btn ${i === this.currentPage ? 'active' : ''}" 
                        onclick="documentsManager.goToPage(${i}, '${tabName}')">
                    ${i}
                </button>
            `;
        } else if (i === this.currentPage - 2 || i === this.currentPage + 2) {
            paginationHtml += '<span class="pagination-ellipsis">...</span>';
        }
    }
    
    // Next button
    paginationHtml += `
        <button class="pagination-btn ${this.currentPage === totalPages ? 'disabled' : ''}" 
                onclick="documentsManager.goToPage(${this.currentPage + 1}, '${tabName}')"
                ${this.currentPage === totalPages ? 'disabled' : ''}>
            <i class="fas fa-chevron-right"></i>
        </button>
    `;
    
    paginationContainer.innerHTML = paginationHtml;
};

DocumentsManager.prototype.goToPage = function(page, tabName) {
    this.currentPage = page;
    this.loadDocumentsForTab(tabName);
};

DocumentsManager.prototype.previousPageIn = function() {
    if (this.currentPage > 1) {
        this.currentPage--;
        this.loadDocumentsForTab('incoming');
    }
};

DocumentsManager.prototype.nextPageIn = function() {
    const incomingDocs = this.applyFilters(storage.getDocuments().incoming || []);
    const totalPages = Math.ceil(incomingDocs.length / this.itemsPerPage);
    if (this.currentPage < totalPages) {
        this.currentPage++;
        this.loadDocumentsForTab('incoming');
    }
};

DocumentsManager.prototype.previousPageOut = function() {
    if (this.currentPage > 1) {
        this.currentPage--;
        this.loadDocumentsForTab('outgoing');
    }
};

DocumentsManager.prototype.nextPageOut = function() {
    const outgoingDocs = this.applyFilters(storage.getDocuments().outgoing || []);
    const totalPages = Math.ceil(outgoingDocs.length / this.itemsPerPage);
    if (this.currentPage < totalPages) {
        this.currentPage++;
        this.loadDocumentsForTab('outgoing');
    }
};

// Initialize documents manager
let documentsManager;

// Make DocumentsManager available globally
window.DocumentsManager = DocumentsManager;

// Global functions for backwards compatibility
function toggleExportDropdown() {
    if (documentsManager) {
        documentsManager.toggleExportDropdown();
    }
}

function exportToExcel() {
    if (documentsManager) {
        documentsManager.exportToExcel();
    }
}

function exportToPDF() {
    if (documentsManager) {
        documentsManager.exportToPDF();
    }
}

function printDocuments() {
    if (documentsManager) {
        documentsManager.printDocuments();
    }
}

function clearFilters() {
    if (documentsManager) {
        documentsManager.clearFilters();
    }
}

function previousPage() {
    if (documentsManager) {
        documentsManager.previousPage();
    }
}

function nextPage() {
    if (documentsManager) {
        documentsManager.nextPage();
    }
}

function previousPageOut() {
    if (documentsManager) {
        documentsManager.previousPageOut();
    }
}

function nextPageOut() {
    if (documentsManager) {
        documentsManager.nextPageOut();
    }
}

// Removed duplicate stub of showAddDocumentModal at bottom to avoid overriding the real function above.

// Initialize when DOM is loaded - only if not managed by dashboard
document.addEventListener('DOMContentLoaded', function() {
    if (typeof storage !== 'undefined') {
        // Nếu có dashboard.js thì chờ dashboard load module, không tự khởi tạo
        if(document.querySelector('.dashboard-sidebar')){
            console.log('[Documents] Dashboard detected – skip auto init, wait for module load');
            return;
        }
        if(!window.documentsManager){
            documentsManager = new DocumentsManager();
            documentsManager.initialize();
        } else {
            console.log('[Documents] Skip second initialization');
        }
    }
});

// Close action menus when clicking outside
document.addEventListener('click', function(e) {
    if (!e.target.closest('.action-dropdown')) {
        document.querySelectorAll('.action-menu').forEach(menu => {
            menu.classList.remove('show');
        });
    }
});

// ========== Reminder creation from Documents ==========
DocumentsManager.prototype.openCreateReminderModal = function(documentId) {
    const docs = storage.getDocuments();
    const allDocs = [...(docs.incoming || []), ...(docs.outgoing || [])];
    const doc = allDocs.find(d => d.id === documentId);
    if (!doc) { showNotification('Không tìm thấy văn bản', 'error'); return; }

    const defaultTitle = `Xử lý văn bản: ${doc.summary || doc.number || ''}`.trim();
    const staff = (window.storageManager?.getStaff?.() || []).map(s => s.fullName || s.name || s.email).filter(Boolean);

    const modalHtml = `
        <div class="modal show" id="createReminderModal" role="dialog" aria-modal="true">
            <div class="modal-content" onclick="event.stopPropagation()">
                <div class="modal-header">
                    <h3>Tạo nhắc việc</h3>
                    <button class="modal-close" onclick="closeModal('createReminderModal')">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="createReminderForm">
                        <div class="form-group">
                            <label for="remTitle">Tiêu đề</label>
                            <input type="text" id="remTitle" value="${sanitizeInput(defaultTitle)}" required />
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="remDeadline">Hạn xử lý</label>
                                <input type="datetime-local" id="remDeadline" />
                            </div>
                            <div class="form-group">
                                <label for="remAssignee">Người thực hiện</label>
                                <select id="remAssignee">
                                    <option value="">-- Chọn --</option>
                                    ${staff.map(n => `<option value="${sanitizeInput(n)}">${sanitizeInput(n)}</option>`).join('')}
                                </select>
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="remDesc">Mô tả</label>
                            <textarea id="remDesc" rows="3" placeholder="Mô tả chi tiết công việc liên quan..."></textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" onclick="closeModal('createReminderModal')">Hủy</button>
                    <button type="button" class="btn btn-primary" id="saveReminderBtn">Lưu</button>
                </div>
            </div>
        </div>`;

    let container = document.getElementById('modalContainer');
    if (!container) { container = document.createElement('div'); container.id = 'modalContainer'; document.body.appendChild(container); }
    container.innerHTML = modalHtml;
    const overlay = document.getElementById('createReminderModal');
    if (overlay) overlay.addEventListener('click', (e)=>{ if(e.target===overlay) closeModal('createReminderModal'); }, {once:true});
    document.body.classList.add('modal-open');

    document.getElementById('saveReminderBtn')?.addEventListener('click', () => {
        const title = document.getElementById('remTitle').value.trim();
        const deadlineVal = document.getElementById('remDeadline').value;
        const assignee = document.getElementById('remAssignee').value;
        const desc = document.getElementById('remDesc').value.trim();
        if (!title) { showNotification('Vui lòng nhập tiêu đề nhắc việc', 'error'); return; }
        const isIncoming = (docs.incoming || []).some(d => d.id === doc.id);
        const payload = {
            title,
            description: desc || `Nhắc việc cho văn bản: ${doc.summary || doc.number || ''}`,
            deadline: deadlineVal ? new Date(deadlineVal).toISOString() : null,
            assignees: assignee ? [assignee] : [],
            priority: 'medium',
            status: 'upcoming',
            progress: 0,
            documentId: doc.id,
            documentType: isIncoming ? 'incoming' : 'outgoing'
        };
        const id = window.storageManager?.addReminder?.(payload);
        if (id) {
            showNotification('Đã tạo nhắc việc', 'success');
            closeModal('createReminderModal');
            try { window.dashboardManager?.renderReminders?.(); } catch (_) {}
        } else {
            showNotification('Lỗi khi lưu nhắc việc', 'error');
        }
    });
};

// Force load documents module if not loaded
window.forceLoadDocuments = function() {
    console.log('[Documents] Force loading documents module');
    
    // Check if dashboard has documents module
    if(window.dashboardManager && typeof window.dashboardManager.loadDocumentsModule === 'function') {
        console.log('[Documents] Using dashboard manager to load documents');
        window.dashboardManager.loadDocumentsModule();
        return;
    }
    
    // Manual initialization
    if(!window.documentsManager) {
        console.log('[Documents] Creating DocumentsManager manually');
        window.documentsManager = new DocumentsManager();
        window.documentsManager.initialize();
    } else {
        console.log('[Documents] DocumentsManager exists, reinitializing');
        window.documentsManager.initialize();
    }
};

window.forceShowDocumentsTable = function() {
    if(window.documentsManager) {
        window.documentsManager.forceDisplayTable();
    } else {
        console.log('DocumentsManager not found');
    }
};

// Add debug button to page
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(() => {
        if(!document.getElementById('debug-docs-btn')) {
            const btn = document.createElement('button');
            btn.id = 'debug-docs-btn';
            btn.textContent = '🐛 Debug Documents';
            btn.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:10000;padding:8px 12px;background:#f59e0b;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:12px;';
            btn.onclick = () => {
                console.log('=== MANUAL DEBUG ===');
                window.forceLoadDocuments();
                setTimeout(() => {
                    window.debugDocuments();
                    setTimeout(() => window.forceShowDocumentsTable(), 1000);
                }, 500);
            };
            document.body.appendChild(btn);
        }
    }, 2000);
}

// Make available globally
window.DocumentsManager = DocumentsManager;
console.log('[Documents] DocumentsManager class defined globally');

// Auto-initialize if in dashboard
document.addEventListener('DOMContentLoaded', function() {
    console.log('[Documents] DOM loaded, checking for dashboard environment');

    // Check for legacy containers
    const hasLegacy = document.getElementById('incoming-table-body') || document.getElementById('outgoing-table-body');
    console.log('[Documents] Legacy containers found:', !!hasLegacy);

    if(hasLegacy) {
        console.log('[Documents] Dashboard environment detected, initializing DocumentsManager');
        if(!window.documentsManager) {
            window.documentsManager = new DocumentsManager();
        }
        window.documentsManager.initialize();
    }
});
