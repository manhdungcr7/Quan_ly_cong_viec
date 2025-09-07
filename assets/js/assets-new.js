// Asset Management System
class AssetManager {
    constructor() {
        this.storage = new Storage();
        this.currentFilters = {
            search: '',
            category: '',
            status: '',
            department: '',
            dateRange: { start: '', end: '' }
        };
        this.currentSort = { column: 'name', direction: 'asc' };
        this.currentPage = 1;
        this.itemsPerPage = 10;
        this.assets = [];
        
        this.init();
    }

    init() {
        this.loadAssets();
        this.bindEvents();
        this.render();
    }

    loadAssets() {
        this.assets = this.storage.get('assets') || this.storage.getSampleAssets();
        if (!this.storage.get('assets')) {
            this.storage.set('assets', this.assets);
        }
    }

    bindEvents() {
        // Search input
        const searchInput = document.querySelector('#search-assets');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.currentFilters.search = e.target.value;
                this.currentPage = 1;
                this.render();
            });
        }

        // Filter dropdowns
        document.addEventListener('change', (e) => {
            if (e.target.matches('.filter-select')) {
                const filterType = e.target.dataset.filter;
                this.currentFilters[filterType] = e.target.value;
                this.currentPage = 1;
                this.render();
            }
        });

        // Quick filter tags
        document.addEventListener('click', (e) => {
            if (e.target.matches('.filter-tag')) {
                const filterType = e.target.dataset.filter;
                const filterValue = e.target.dataset.value;
                this.currentFilters[filterType] = filterValue;
                this.currentPage = 1;
                this.render();
            }
        });

        // Clear filters
        document.addEventListener('click', (e) => {
            if (e.target.matches('.clear-filters')) {
                this.clearFilters();
            }
        });

        // Table sorting
        document.addEventListener('click', (e) => {
            if (e.target.matches('.sortable')) {
                const column = e.target.dataset.sort;
                this.handleSort(column);
            }
        });

        // Pagination
        document.addEventListener('click', (e) => {
            if (e.target.matches('.pagination-btn')) {
                const action = e.target.dataset.action;
                this.handlePagination(action);
            }
        });

        // Action buttons
        document.addEventListener('click', (e) => {
            if (e.target.matches('.btn-view')) {
                const assetId = e.target.dataset.id;
                this.viewAsset(assetId);
            } else if (e.target.matches('.btn-edit')) {
                const assetId = e.target.dataset.id;
                this.editAsset(assetId);
            } else if (e.target.matches('.btn-delete')) {
                const assetId = e.target.dataset.id;
                this.deleteAsset(assetId);
            }
        });

        // Add new asset button
        const addBtn = document.querySelector('#add-asset-btn');
        if (addBtn) {
            addBtn.addEventListener('click', () => this.showAddForm());
        }
    }

    getFilteredAssets() {
        let filtered = [...this.assets];

        // Search filter
        if (this.currentFilters.search) {
            const searchTerm = this.currentFilters.search.toLowerCase();
            filtered = filtered.filter(asset => 
                asset.name.toLowerCase().includes(searchTerm) ||
                asset.code.toLowerCase().includes(searchTerm) ||
                asset.serial?.toLowerCase().includes(searchTerm) ||
                asset.user?.toLowerCase().includes(searchTerm)
            );
        }

        // Category filter
        if (this.currentFilters.category) {
            filtered = filtered.filter(asset => asset.category === this.currentFilters.category);
        }

        // Status filter
        if (this.currentFilters.status) {
            filtered = filtered.filter(asset => asset.status === this.currentFilters.status);
        }

        // Department filter
        if (this.currentFilters.department) {
            filtered = filtered.filter(asset => asset.department === this.currentFilters.department);
        }

        // Date range filter
        if (this.currentFilters.dateRange.start) {
            filtered = filtered.filter(asset => 
                new Date(asset.purchaseDate) >= new Date(this.currentFilters.dateRange.start)
            );
        }
        if (this.currentFilters.dateRange.end) {
            filtered = filtered.filter(asset => 
                new Date(asset.purchaseDate) <= new Date(this.currentFilters.dateRange.end)
            );
        }

        return filtered;
    }

    getSortedAssets(assets) {
        return assets.sort((a, b) => {
            let aValue = a[this.currentSort.column];
            let bValue = b[this.currentSort.column];

            // Handle numeric values
            if (this.currentSort.column === 'value' || this.currentSort.column === 'currentValue') {
                aValue = Number(aValue) || 0;
                bValue = Number(bValue) || 0;
            }

            // Handle dates
            if (this.currentSort.column === 'purchaseDate' || this.currentSort.column === 'warrantyEnd') {
                aValue = new Date(aValue);
                bValue = new Date(bValue);
            }

            // Handle strings
            if (typeof aValue === 'string') {
                aValue = aValue.toLowerCase();
                bValue = bValue.toLowerCase();
            }

            if (aValue < bValue) {
                return this.currentSort.direction === 'asc' ? -1 : 1;
            }
            if (aValue > bValue) {
                return this.currentSort.direction === 'asc' ? 1 : -1;
            }
            return 0;
        });
    }

    getPaginatedAssets(assets) {
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        const endIndex = startIndex + this.itemsPerPage;
        return assets.slice(startIndex, endIndex);
    }

    handleSort(column) {
        if (this.currentSort.column === column) {
            this.currentSort.direction = this.currentSort.direction === 'asc' ? 'desc' : 'asc';
        } else {
            this.currentSort.column = column;
            this.currentSort.direction = 'asc';
        }
        this.render();
    }

    handlePagination(action) {
        const filteredAssets = this.getFilteredAssets();
        const totalPages = Math.ceil(filteredAssets.length / this.itemsPerPage);

        switch (action) {
            case 'first':
                this.currentPage = 1;
                break;
            case 'prev':
                this.currentPage = Math.max(1, this.currentPage - 1);
                break;
            case 'next':
                this.currentPage = Math.min(totalPages, this.currentPage + 1);
                break;
            case 'last':
                this.currentPage = totalPages;
                break;
            default:
                const pageNum = parseInt(action);
                if (pageNum >= 1 && pageNum <= totalPages) {
                    this.currentPage = pageNum;
                }
        }
        this.render();
    }

    clearFilters() {
        this.currentFilters = {
            search: '',
            category: '',
            status: '',
            department: '',
            dateRange: { start: '', end: '' }
        };
        this.currentPage = 1;

        // Reset form inputs
        const searchInput = document.querySelector('#search-assets');
        if (searchInput) searchInput.value = '';

        document.querySelectorAll('.filter-select').forEach(select => {
            select.value = '';
        });

        this.render();
    }

    getStatusBadge(status) {
        const statusMap = {
            'good': { text: 'Tốt', class: 'status-good' },
            'fair': { text: 'Khá', class: 'status-fair' },
            'repair': { text: 'Sửa chữa', class: 'status-repair' },
            'broken': { text: 'Hỏng', class: 'status-broken' }
        };
        const statusInfo = statusMap[status] || { text: status, class: 'status-unknown' };
        return `<span class="status-badge ${statusInfo.class}">${statusInfo.text}</span>`;
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(amount);
    }

    formatDate(dateString) {
        if (!dateString) return '';
        return new Date(dateString).toLocaleDateString('vi-VN');
    }

    getWarrantyStatus(warrantyEnd) {
        if (!warrantyEnd) return '';
        
        const today = new Date();
        const warranty = new Date(warrantyEnd);
        const daysLeft = Math.ceil((warranty - today) / (1000 * 60 * 60 * 24));

        if (daysLeft < 0) {
            return '<span class="warranty-expired">Hết hạn</span>';
        } else if (daysLeft <= 30) {
            return `<span class="warranty-expiring">${daysLeft} ngày</span>`;
        } else {
            return `<span class="warranty-valid">${daysLeft} ngày</span>`;
        }
    }

    render() {
        const filteredAssets = this.getFilteredAssets();
        const sortedAssets = this.getSortedAssets(filteredAssets);
        const paginatedAssets = this.getPaginatedAssets(sortedAssets);

        this.renderFilters();
        this.renderTable(paginatedAssets);
        this.renderPagination(filteredAssets.length);
        this.renderStats(filteredAssets);
    }

    renderFilters() {
        // Update active filter tags
        const activeFilters = document.querySelector('.active-filters');
        if (!activeFilters) return;

        const filters = [];
        if (this.currentFilters.search) {
            filters.push(`Tìm kiếm: "${this.currentFilters.search}"`);
        }
        if (this.currentFilters.category) {
            filters.push(`Loại: ${this.currentFilters.category}`);
        }
        if (this.currentFilters.status) {
            filters.push(`Trạng thái: ${this.currentFilters.status}`);
        }
        if (this.currentFilters.department) {
            filters.push(`Phòng ban: ${this.currentFilters.department}`);
        }

        if (filters.length > 0) {
            activeFilters.innerHTML = `
                <div class="filter-summary">
                    <span>Bộ lọc đang áp dụng: ${filters.join(', ')}</span>
                    <button class="clear-filters">Xóa tất cả</button>
                </div>
            `;
            activeFilters.style.display = 'block';
        } else {
            activeFilters.style.display = 'none';
        }
    }

    renderTable(assets) {
        const tbody = document.querySelector('#assets-table tbody');
        if (!tbody) return;

        if (assets.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="10" class="no-data">
                        <i class="fas fa-inbox"></i>
                        <p>Không tìm thấy tài sản nào</p>
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = assets.map(asset => `
            <tr>
                <td>
                    <div class="asset-info">
                        <strong>${asset.name}</strong>
                        <small>${asset.code}</small>
                    </div>
                </td>
                <td>${asset.category}</td>
                <td>${this.getStatusBadge(asset.status)}</td>
                <td>${this.formatCurrency(asset.value)}</td>
                <td>${this.formatDate(asset.purchaseDate)}</td>
                <td>${this.getWarrantyStatus(asset.warrantyEnd)}</td>
                <td>${asset.departmentName || ''}</td>
                <td>${asset.user || ''}</td>
                <td>${asset.location}</td>
                <td>
                    <div class="table-actions">
                        <button class="btn-icon btn-view" data-id="${asset.id}" title="Xem chi tiết">
                            <i class="fas fa-eye"></i>
                        </button>
                        <button class="btn-icon btn-edit" data-id="${asset.id}" title="Chỉnh sửa">
                            <i class="fas fa-edit"></i>
                        </button>
                        <button class="btn-icon btn-delete" data-id="${asset.id}" title="Xóa">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');

        // Update sort indicators
        document.querySelectorAll('.sortable').forEach(header => {
            header.classList.remove('sort-asc', 'sort-desc');
            if (header.dataset.sort === this.currentSort.column) {
                header.classList.add(`sort-${this.currentSort.direction}`);
            }
        });
    }

    renderPagination(totalItems) {
        const pagination = document.querySelector('.pagination');
        if (!pagination) return;

        const totalPages = Math.ceil(totalItems / this.itemsPerPage);
        const currentPage = this.currentPage;

        if (totalPages <= 1) {
            pagination.style.display = 'none';
            return;
        }

        pagination.style.display = 'flex';

        let paginationHTML = `
            <button class="pagination-btn" data-action="first" ${currentPage === 1 ? 'disabled' : ''}>
                <i class="fas fa-angle-double-left"></i>
            </button>
            <button class="pagination-btn" data-action="prev" ${currentPage === 1 ? 'disabled' : ''}>
                <i class="fas fa-angle-left"></i>
            </button>
        `;

        // Page numbers
        const maxVisiblePages = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
        let endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);

        if (endPage - startPage < maxVisiblePages - 1) {
            startPage = Math.max(1, endPage - maxVisiblePages + 1);
        }

        for (let i = startPage; i <= endPage; i++) {
            paginationHTML += `
                <button class="pagination-btn ${i === currentPage ? 'active' : ''}" data-action="${i}">
                    ${i}
                </button>
            `;
        }

        paginationHTML += `
            <button class="pagination-btn" data-action="next" ${currentPage === totalPages ? 'disabled' : ''}>
                <i class="fas fa-angle-right"></i>
            </button>
            <button class="pagination-btn" data-action="last" ${currentPage === totalPages ? 'disabled' : ''}>
                <i class="fas fa-angle-double-right"></i>
            </button>
        `;

        pagination.innerHTML = paginationHTML;

        // Update pagination info
        const paginationInfo = document.querySelector('.pagination-info');
        if (paginationInfo) {
            const startItem = (currentPage - 1) * this.itemsPerPage + 1;
            const endItem = Math.min(currentPage * this.itemsPerPage, totalItems);
            paginationInfo.textContent = `Hiển thị ${startItem}-${endItem} của ${totalItems} tài sản`;
        }
    }

    renderStats(assets) {
        const stats = document.querySelector('.assets-stats');
        if (!stats) return;

        const totalValue = assets.reduce((sum, asset) => sum + (asset.currentValue || asset.value), 0);
        const statusCounts = assets.reduce((counts, asset) => {
            counts[asset.status] = (counts[asset.status] || 0) + 1;
            return counts;
        }, {});

        stats.innerHTML = `
            <div class="stat-card">
                <div class="stat-value">${assets.length}</div>
                <div class="stat-label">Tổng tài sản</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${this.formatCurrency(totalValue)}</div>
                <div class="stat-label">Tổng giá trị</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${statusCounts.good || 0}</div>
                <div class="stat-label">Tình trạng tốt</div>
            </div>
            <div class="stat-card">
                <div class="stat-value">${(statusCounts.repair || 0) + (statusCounts.broken || 0)}</div>
                <div class="stat-label">Cần bảo trì</div>
            </div>
        `;
    }

    viewAsset(assetId) {
        const asset = this.assets.find(a => a.id === assetId);
        if (!asset) return;

        // Create and show asset detail modal
        this.showAssetDetailModal(asset);
    }

    showAssetDetailModal(asset) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content asset-detail-modal">
                <div class="modal-header">
                    <h3><i class="fas fa-info-circle"></i> Chi tiết tài sản</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="asset-detail-grid">
                        <div class="detail-section">
                            <h4>Thông tin cơ bản</h4>
                            <div class="detail-row">
                                <label>Tên tài sản:</label>
                                <span>${asset.name}</span>
                            </div>
                            <div class="detail-row">
                                <label>Mã tài sản:</label>
                                <span>${asset.code}</span>
                            </div>
                            <div class="detail-row">
                                <label>Số serial:</label>
                                <span>${asset.serial || 'N/A'}</span>
                            </div>
                            <div class="detail-row">
                                <label>Loại:</label>
                                <span>${asset.category}</span>
                            </div>
                            <div class="detail-row">
                                <label>Trạng thái:</label>
                                <span>${this.getStatusBadge(asset.status)}</span>
                            </div>
                        </div>
                        
                        <div class="detail-section">
                            <h4>Thông tin tài chính</h4>
                            <div class="detail-row">
                                <label>Giá mua:</label>
                                <span>${this.formatCurrency(asset.value)}</span>
                            </div>
                            <div class="detail-row">
                                <label>Giá trị hiện tại:</label>
                                <span>${this.formatCurrency(asset.currentValue || asset.value)}</span>
                            </div>
                            <div class="detail-row">
                                <label>Ngày mua:</label>
                                <span>${this.formatDate(asset.purchaseDate)}</span>
                            </div>
                            <div class="detail-row">
                                <label>Bảo hành đến:</label>
                                <span>${this.formatDate(asset.warrantyEnd)}</span>
                            </div>
                        </div>
                        
                        <div class="detail-section">
                            <h4>Vị trí & Người sử dụng</h4>
                            <div class="detail-row">
                                <label>Phòng ban:</label>
                                <span>${asset.departmentName || 'N/A'}</span>
                            </div>
                            <div class="detail-row">
                                <label>Vị trí:</label>
                                <span>${asset.location}</span>
                            </div>
                            <div class="detail-row">
                                <label>Người sử dụng:</label>
                                <span>${asset.user || 'N/A'}</span>
                            </div>
                            <div class="detail-row">
                                <label>Nhà cung cấp:</label>
                                <span>${asset.supplier || 'N/A'}</span>
                            </div>
                        </div>
                        
                        ${asset.specifications ? `
                        <div class="detail-section">
                            <h4>Thông số kỹ thuật</h4>
                            ${Object.entries(asset.specifications).map(([key, value]) => `
                                <div class="detail-row">
                                    <label>${key}:</label>
                                    <span>${value}</span>
                                </div>
                            `).join('')}
                        </div>
                        ` : ''}
                        
                        ${asset.maintenanceHistory && asset.maintenanceHistory.length > 0 ? `
                        <div class="detail-section full-width">
                            <h4>Lịch sử bảo trì</h4>
                            <div class="maintenance-history">
                                ${asset.maintenanceHistory.map(maintenance => `
                                    <div class="maintenance-item">
                                        <div class="maintenance-date">${this.formatDate(maintenance.date)}</div>
                                        <div class="maintenance-type">${maintenance.type}</div>
                                        <div class="maintenance-desc">${maintenance.description}</div>
                                        <div class="maintenance-cost">${maintenance.cost ? this.formatCurrency(maintenance.cost) : 'Miễn phí'}</div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                        ` : ''}
                        
                        ${asset.notes ? `
                        <div class="detail-section full-width">
                            <h4>Ghi chú</h4>
                            <p>${asset.notes}</p>
                        </div>
                        ` : ''}
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary modal-close">Đóng</button>
                    <button class="btn btn-primary" onclick="assetManager.editAsset('${asset.id}')">Chỉnh sửa</button>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Close modal events
        modal.addEventListener('click', (e) => {
            if (e.target === modal || e.target.classList.contains('modal-close')) {
                document.body.removeChild(modal);
            }
        });
    }

    editAsset(assetId) {
        // Close any existing modals
        document.querySelectorAll('.modal-overlay').forEach(modal => {
            document.body.removeChild(modal);
        });

        const asset = this.assets.find(a => a.id === assetId);
        if (!asset) return;

        // Show edit form (implementation can be expanded)
        console.log('Edit asset:', asset);
        alert('Chức năng chỉnh sửa sẽ được phát triển trong phiên bản tiếp theo');
    }

    deleteAsset(assetId) {
        const asset = this.assets.find(a => a.id === assetId);
        if (!asset) return;

        if (confirm(`Bạn có chắc chắn muốn xóa tài sản "${asset.name}"?`)) {
            this.assets = this.assets.filter(a => a.id !== assetId);
            this.storage.set('assets', this.assets);
            this.render();
            
            // Show success message
            this.showToast('Đã xóa tài sản thành công', 'success');
        }
    }

    showAddForm() {
        // Show add asset form (implementation can be expanded)
        console.log('Add new asset');
        alert('Chức năng thêm tài sản sẽ được phát triển trong phiên bản tiếp theo');
    }

    showToast(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        `;

        document.body.appendChild(toast);

        setTimeout(() => {
            toast.classList.add('show');
        }, 100);

        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => {
                if (document.body.contains(toast)) {
                    document.body.removeChild(toast);
                }
            }, 300);
        }, 3000);
    }
}

// Initialize Asset Manager when page loads
let assetManager;
document.addEventListener('DOMContentLoaded', () => {
    assetManager = new AssetManager();
});
