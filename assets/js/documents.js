// Documents Management Module - Simple Version
console.log('[Documents] Loading simple version');

if (typeof DocumentsManager === 'undefined') {
class DocumentsManager {
    constructor() {
        console.log('[Documents] DocumentsManager constructor called');
        this.currentTab = 'incoming';
        this.documents = [];
        this.apiBase = '/project/modules/documents';
    }

    async initialize() {
        console.log('[Documents] DocumentsManager initialize called');
        this.createSimpleModal();
        await this.loadDocuments();
    }

    createSimpleModal() {
        console.log('[Documents] Creating simple modal');

        // Remove existing
        const existing = document.getElementById('documentsModal');
        if(existing) existing.remove();

        // Create modal
        const modal = document.createElement('div');
        modal.id = 'documentsModal';
        modal.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:10000;display:flex;align-items:center;justify-content:center;';

        modal.innerHTML = `
            <div style="background:#fff;padding:20px;border-radius:8px;max-width:800px;width:90%;max-height:80vh;overflow-y:auto;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
                    <h2 style="margin:0;color:#1d4ed8;">📄 Quản lý Văn bản</h2>
                    <button onclick="this.closest('#documentsModal').remove()" style="border:none;background:none;font-size:24px;cursor:pointer;">×</button>
                </div>
                <div style="margin-bottom:16px;">
                    <button onclick="window.documentsManager.switchTab('incoming')" style="padding:8px 16px;margin-right:8px;border:1px solid #d1d5db;border-radius:4px;background:#fff;">Văn bản đến</button>
                    <button onclick="window.documentsManager.switchTab('outgoing')" style="padding:8px 16px;border:1px solid #d1d5db;border-radius:4px;background:#fff;">Văn bản đi</button>
                    <button onclick="window.documentsManager.showAddForm()" style="padding:8px 16px;background:#10b981;color:#fff;border:none;border-radius:4px;">+ Thêm mới</button>
                </div>
                <div id="documentsContent" style="min-height:200px;">
                    <div style="text-align:center;padding:40px;color:#6b7280;">Đang tải dữ liệu...</div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);
    }

    switchTab(tabName) {
        this.currentTab = tabName;
        this.loadDocuments();
    }

    async loadDocuments() {
        const content = document.getElementById('documentsContent');
        if(!content) return;

        content.innerHTML = '<div style="text-align:center;padding:40px;">Đang tải...</div>';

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
            console.error('[Documents] Error:', error);
            content.innerHTML = `<div style="text-align:center;padding:40px;color:#ef4444;">Lỗi: ${error.message}</div>`;
        }
    }

    renderDocuments() {
        const content = document.getElementById('documentsContent');
        if(!content) return;

        if(this.documents.length === 0) {
            content.innerHTML = '<div style="text-align:center;padding:40px;color:#6b7280;">Không có văn bản nào</div>';
            return;
        }

        let html = '<table style="width:100%;border-collapse:collapse;"><thead><tr style="background:#f9fafb;"><th style="padding:12px;border:1px solid #e2e8f0;">STT</th><th style="padding:12px;border:1px solid #e2e8f0;">Số hiệu</th><th style="padding:12px;border:1px solid #e2e8f0;">Tiêu đề</th><th style="padding:12px;border:1px solid #e2e8f0;">Ngày</th><th style="padding:12px;border:1px solid #e2e8f0;">Thao tác</th></tr></thead><tbody>';

        this.documents.forEach((doc, index) => {
            html += `<tr>
                <td style="padding:12px;border:1px solid #e2e8f0;text-align:center;">${index + 1}</td>
                <td style="padding:12px;border:1px solid #e2e8f0;">${this.escapeHtml(doc.document_number || '')}</td>
                <td style="padding:12px;border:1px solid #e2e8f0;">${this.escapeHtml(doc.title || '')}</td>
                <td style="padding:12px;border:1px solid #e2e8f0;">${doc.document_date || ''}</td>
                <td style="padding:12px;border:1px solid #e2e8f0;text-align:center;">
                    <button onclick="window.documentsManager.editDocument(${doc.id})" style="padding:4px 8px;margin-right:4px;border:1px solid #d1d5db;border-radius:4px;background:#fff;">Sửa</button>
                    <button onclick="window.documentsManager.deleteDocument(${doc.id})" style="padding:4px 8px;border:1px solid #dc2626;border-radius:4px;background:#fff;color:#dc2626;">Xóa</button>
                </td>
            </tr>`;
        });

        html += '</tbody></table>';
        content.innerHTML = html;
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

// Auto-initialize if called directly
if(typeof window !== 'undefined' && window.location) {
    console.log('[Documents] Module loaded');
}
} else {
    console.log('[Documents] DocumentsManager already defined, skipping redefinition');
}
