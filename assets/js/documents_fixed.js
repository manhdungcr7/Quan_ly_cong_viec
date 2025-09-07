// Documents Management Module - Fixed Version
console.log('[Documents] Loading fixed version');

class DocumentsManager {
    constructor() {
        console.log('[Documents] DocumentsManager constructor called');
        this.currentTab = 'incoming';
        this.documents = [];
        this.isLoading = false;
        this.apiBase = '/project/modules/documents';
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.sortField = 'date';
        this.sortDirection = 'desc';
        this.filters = {
            search: '',
            status: '',
            organization: '',
            fromDate: '',
            toDate: '',
            overdueOnly: false,
            hasAttachment: false
        };
    }

    async initialize() {
        console.log('[Documents] DocumentsManager initialize called');
        this.createSimpleTable();
        await this.loadDocuments();
        this.initializeEventListeners();
    }

    createSimpleTable() {
        console.log('[Documents] Creating simple table');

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
                            <th>Tiêu đề</th>
                            <th>Ngày</th>
                            <th>Trạng thái</th>
                            <th>Thao tác</th>
                        </tr>
                    </thead>
                    <tbody id="docTableBody">
                        <tr>
                            <td colspan="6" style="text-align:center;padding:20px;color:#6b7280;">Đang tải dữ liệu...</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        `;

        document.body.appendChild(shell);
    }

    initializeEventListeners() {
        // Tab switching
        document.querySelectorAll('.ds-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                const tabName = e.target.dataset.dstab;
                this.switchTab(tabName);
            });
        });

        // Search
        const searchInput = document.getElementById('docSearch');
        if(searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.filterDocuments(e.target.value);
            });
        }

        // Add button
        const addBtn = document.getElementById('docAddBtn');
        if(addBtn) {
            addBtn.addEventListener('click', () => {
                this.showAddForm();
            });
        }

        // Refresh button
        const refreshBtn = document.getElementById('docRefreshBtn');
        if(refreshBtn) {
            refreshBtn.addEventListener('click', () => {
                this.loadDocuments();
            });
        }
    }

    switchTab(tabName) {
        this.currentTab = tabName;

        // Update tab UI
        document.querySelectorAll('.ds-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-dstab="${tabName}"]`).classList.add('active');

        // Load documents for tab
        this.loadDocuments();
    }

    async loadDocuments() {
        const loadingDiv = document.getElementById('docLoading');
        const tableBody = document.getElementById('docTableBody');

        if(loadingDiv) loadingDiv.style.display = 'block';
        if(tableBody) tableBody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:20px;">Đang tải...</td></tr>';

        try {
            const response = await fetch(`${this.apiBase}/get.php?direction=${this.currentTab}`);
            const result = await response.json();

            if(result.success) {
                this.documents = result.data || [];
                this.renderDocuments();
            } else {
                throw new Error(result.error || 'Failed to load documents');
            }
        } catch(error) {
            console.error('[Documents] Error loading documents:', error);
            if(tableBody) {
                tableBody.innerHTML = `<tr><td colspan="6" style="text-align:center;padding:20px;color:#ef4444;">Lỗi: ${error.message}</td></tr>`;
            }
        } finally {
            if(loadingDiv) loadingDiv.style.display = 'none';
        }
    }

    renderDocuments() {
        const tableBody = document.getElementById('docTableBody');
        if(!tableBody) return;

        if(this.documents.length === 0) {
            tableBody.innerHTML = '<tr><td colspan="6" style="text-align:center;padding:20px;color:#6b7280;">Không có văn bản nào</td></tr>';
            return;
        }

        let html = '';
        this.documents.forEach((doc, index) => {
            const statusClass = doc.status === 'completed' ? 'success' : doc.status === 'pending' ? 'warning' : 'default';
            html += `
                <tr>
                    <td>${index + 1}</td>
                    <td>${this.escapeHtml(doc.document_number || '')}</td>
                    <td>${this.escapeHtml(doc.title || '')}</td>
                    <td>${doc.document_date || ''}</td>
                    <td><span class="status-${statusClass}">${doc.status || 'unknown'}</span></td>
                    <td>
                        <button onclick="documentsManager.editDocument(${doc.id})">Sửa</button>
                        <button onclick="documentsManager.deleteDocument(${doc.id})">Xóa</button>
                    </td>
                </tr>
            `;
        });

        tableBody.innerHTML = html;
    }

    filterDocuments(searchTerm) {
        const filtered = this.documents.filter(doc =>
            (doc.title || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (doc.document_number || '').toLowerCase().includes(searchTerm.toLowerCase())
        );
        // For now, just log. In a real implementation, you'd re-render with filtered data
        console.log('[Documents] Filtered documents:', filtered.length);
    }

    showAddForm() {
        alert('Tính năng thêm văn bản mới đang được phát triển');
    }

    editDocument(id) {
        alert(`Tính năng sửa văn bản ${id} đang được phát triển`);
    }

    deleteDocument(id) {
        if(confirm('Bạn có chắc muốn xóa văn bản này?')) {
            alert(`Tính năng xóa văn bản ${id} đang được phát triển`);
        }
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
