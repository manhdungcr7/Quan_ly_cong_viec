/**
 * Asset Management Module
 * Khoa An ninh điều tra - Quản lý công việc
 */

if (typeof AssetManager === 'undefined') {
class AssetManager {
    constructor() {
        this.assets = [];
        this.categories = ['Máy tính', 'Thiết bị mạng', 'Máy in', 'Thiết bị văn phòng', 'Khác'];
        this.conditions = ['Mới', 'Tốt', 'Khá', 'Cần sửa chữa', 'Hỏng'];
        this.storageKey = 'assets';
        this.currentFilter = 'all';
        this.searchQuery = '';
        
        this.init();
    }

    init() {
        this.loadAssets();
        this.render();
        this.setupEventListeners();
    }

    loadAssets() {
        try {
            if (window.storageManager) {
                this.assets = window.storageManager.getAssets() || [];
            } else {
                const stored = localStorage.getItem(this.storageKey);
                this.assets = stored ? JSON.parse(stored) : [];
            }

            // Nếu chưa có dữ liệu, tạo dữ liệu mẫu
            if (this.assets.length === 0) {
                this.assets = this.getSampleAssets();
                this.saveAssets();
            }
        } catch (error) {
            console.error('Error loading assets:', error);
            this.assets = this.getSampleAssets();
        }
    }

    getSampleAssets() {
        return [
            {
                id: 'asset_001',
                name: 'Dell OptiPlex 7090',
                category: 'Máy tính',
                assetCode: 'PC001',
                serialNumber: 'DL7090001',
                condition: 'Tốt',
                location: 'Phòng 101',
                assignedTo: 'Nguyễn Văn A',
                purchaseDate: '2023-01-15',
                warrantyExpiry: '2026-01-15',
                value: 25000000,
                description: 'Máy tính để bàn Dell OptiPlex 7090, Intel Core i7, 16GB RAM, 512GB SSD',
                status: 'Đang sử dụng',
                createdAt: '2023-01-15T08:00:00Z',
                lastMaintenance: '2024-06-15'
            },
            {
                id: 'asset_002',
                name: 'HP LaserJet Pro M404dn',
                category: 'Máy in',
                assetCode: 'PR001',
                serialNumber: 'HP404001',
                condition: 'Tốt',
                location: 'Phòng 102',
                assignedTo: 'Trần Thị B',
                purchaseDate: '2023-03-20',
                warrantyExpiry: '2025-03-20',
                value: 8500000,
                description: 'Máy in laser đen trắng HP LaserJet Pro M404dn',
                status: 'Đang sử dụng',
                createdAt: '2023-03-20T09:00:00Z',
                lastMaintenance: '2024-07-20'
            },
            {
                id: 'asset_003',
                name: 'Switch TP-Link TL-SG1024D',
                category: 'Thiết bị mạng',
                assetCode: 'SW001',
                serialNumber: 'TP1024001',
                condition: 'Mới',
                location: 'Phòng server',
                assignedTo: 'Lê Văn C',
                purchaseDate: '2024-01-10',
                warrantyExpiry: '2027-01-10',
                value: 3200000,
                description: 'Switch 24 port Gigabit TP-Link TL-SG1024D',
                status: 'Đang sử dụng',
                createdAt: '2024-01-10T10:00:00Z',
                lastMaintenance: null
            },
            {
                id: 'asset_004',
                name: 'Máy chiếu Epson EB-X41',
                category: 'Thiết bị văn phòng',
                assetCode: 'PJ001',
                serialNumber: 'EP41001',
                condition: 'Khá',
                location: 'Phòng họp',
                assignedTo: 'Phạm Thị D',
                purchaseDate: '2022-05-15',
                warrantyExpiry: '2024-05-15',
                value: 12000000,
                description: 'Máy chiếu Epson EB-X41, độ phân giải XGA',
                status: 'Cần bảo trì',
                createdAt: '2022-05-15T11:00:00Z',
                lastMaintenance: '2024-01-15'
            }
        ];
    }

    saveAssets() {
        try {
            if (window.storageManager) {
                // Clear existing assets first
                const allAssets = window.storageManager.getAssets() || [];
                allAssets.forEach(asset => {
                    window.storageManager.deleteAsset?.(asset.id);
                });
                
                // Add current assets
                this.assets.forEach(asset => {
                    window.storageManager.addAsset(asset);
                });
            } else {
                localStorage.setItem(this.storageKey, JSON.stringify(this.assets));
            }
        } catch (error) {
            console.error('Error saving assets:', error);
        }
    }

    render() {
        const container = document.getElementById('assets') || document.querySelector('#dashboard-overview');
        if (!container) return;

        container.innerHTML = `
            <div class="assets-container">
                <!-- Assets Header -->
                <div class="assets-header">
                    <div class="header-left">
                        <h2><i class="fas fa-laptop"></i> Quản lý Tài sản</h2>
                        <div class="assets-stats">
                            <span class="stat-item">
                                <strong>${this.assets.length}</strong> tài sản
                            </span>
                            <span class="stat-item">
                                <strong>${this.assets.filter(a => a.status === 'Đang sử dụng').length}</strong> đang sử dụng
                            </span>
                            <span class="stat-item">
                                <strong>${this.assets.filter(a => a.status === 'Cần bảo trì').length}</strong> cần bảo trì
                            </span>
                        </div>
                    </div>
                    <div class="header-right">
                        <button class="btn btn-secondary" onclick="assetManager.exportAssets()">
                            <i class="fas fa-download"></i> Xuất Excel
                        </button>
                        ${window.storageManager?.can?.('create','asset')?`<button id=\"addAssetBtn\" data-action=\"add-asset\" class=\"btn btn-primary\">`:`<button id=\"addAssetBtn\" data-action=\"add-asset\" class=\"btn btn-primary no-perm\" title=\"Bạn không có quyền thêm tài sản\">`}
                            <i class="fas fa-plus"></i> Thêm tài sản
                        </button>
                    </div>
                </div>

                <!-- Search and Filters -->
                <div class="assets-filters">
                    <div class="search-box">
                        <i class="fas fa-search"></i>
                        <input type="text" id="assetSearch" placeholder="Tìm kiếm tài sản..." 
                               value="${this.searchQuery}" onkeyup="assetManager.handleSearch(event)">
                    </div>
                    <div class="filter-buttons">
                        <button class="filter-btn ${this.currentFilter === 'all' ? 'active' : ''}" 
                                onclick="assetManager.setFilter('all')">Tất cả</button>
                        <button class="filter-btn ${this.currentFilter === 'Đang sử dụng' ? 'active' : ''}" 
                                onclick="assetManager.setFilter('Đang sử dụng')">Đang sử dụng</button>
                        <button class="filter-btn ${this.currentFilter === 'Cần bảo trì' ? 'active' : ''}" 
                                onclick="assetManager.setFilter('Cần bảo trì')">Cần bảo trì</button>
                        <button class="filter-btn ${this.currentFilter === 'Không sử dụng' ? 'active' : ''}" 
                                onclick="assetManager.setFilter('Không sử dụng')">Không sử dụng</button>
                    </div>
                </div>

                <!-- Assets Grid -->
                <div class="assets-grid">
                    ${this.renderAssetCards()}
                </div>
            </div>

            <!-- Add Asset Modal -->
            <div id="addAssetModal" class="modal">
                <div class="modal-content large">
                    <div class="modal-header">
                        <h3>Thêm tài sản mới</h3>
                        <button class="modal-close" onclick="assetManager.closeModal()">&times;</button>
                    </div>
                    <form id="addAssetForm" class="modal-body">
                        <div class="form-section">
                            <h4>Thông tin cơ bản</h4>
                            <div class="form-row">
                                <div class="form-group">
                                    <label for="assetName">Tên tài sản:</label>
                                    <input type="text" id="assetName" name="name" required>
                                </div>
                                <div class="form-group">
                                    <label for="assetCode">Mã tài sản:</label>
                                    <input type="text" id="assetCode" name="assetCode" required>
                                </div>
                            </div>
                            <div class="form-row">
                                <div class="form-group">
                                    <label for="assetCategory">Danh mục:</label>
                                    <select id="assetCategory" name="category" required>
                                        ${this.categories.map(cat => `<option value="${cat}">${cat}</option>`).join('')}
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="assetSerial">Số serial:</label>
                                    <input type="text" id="assetSerial" name="serialNumber">
                                </div>
                            </div>
                            <div class="form-group">
                                <label for="assetDescription">Mô tả:</label>
                                <textarea id="assetDescription" name="description" rows="3"></textarea>
                            </div>
                        </div>

                        <div class="form-section">
                            <h4>Thông tin vị trí và sử dụng</h4>
                            <div class="form-row">
                                <div class="form-group">
                                    <label for="assetLocation">Vị trí:</label>
                                    <input type="text" id="assetLocation" name="location" required>
                                </div>
                                <div class="form-group">
                                    <label for="assetAssigned">Người sử dụng:</label>
                                    <input type="text" id="assetAssigned" name="assignedTo">
                                </div>
                            </div>
                            <div class="form-row">
                                <div class="form-group">
                                    <label for="assetCondition">Tình trạng:</label>
                                    <select id="assetCondition" name="condition" required>
                                        ${this.conditions.map(cond => `<option value="${cond}">${cond}</option>`).join('')}
                                    </select>
                                </div>
                                <div class="form-group">
                                    <label for="assetStatus">Trạng thái:</label>
                                    <select id="assetStatus" name="status" required>
                                        <option value="Đang sử dụng">Đang sử dụng</option>
                                        <option value="Không sử dụng">Không sử dụng</option>
                                        <option value="Cần bảo trì">Cần bảo trì</option>
                                        <option value="Hỏng">Hỏng</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        <div class="form-section">
                            <h4>Thông tin tài chính</h4>
                            <div class="form-row">
                                <div class="form-group">
                                    <label for="assetValue">Giá trị (VNĐ):</label>
                                    <input type="number" id="assetValue" name="value" min="0">
                                </div>
                                <div class="form-group">
                                    <label for="assetPurchaseDate">Ngày mua:</label>
                                    <input type="date" id="assetPurchaseDate" name="purchaseDate">
                                </div>
                            </div>
                            <div class="form-group">
                                <label for="assetWarranty">Hết hạn bảo hành:</label>
                                <input type="date" id="assetWarranty" name="warrantyExpiry">
                            </div>
                        </div>

                        <div class="modal-footer">
                            <button type="button" class="btn btn-secondary" onclick="assetManager.closeModal()">Hủy</button>
                            <button type="submit" class="btn btn-primary">Thêm tài sản</button>
                        </div>
                    </form>
                </div>
            </div>
        `;

        this.setupFormHandlers();
        // Ensure reliable click handler for Add button
        const addBtn = document.getElementById('addAssetBtn') || container.querySelector('.header-right .btn.btn-primary');
        if (addBtn) {
            try { addBtn.onclick = null; } catch(e){}
            const cloned = addBtn.cloneNode(true);
            cloned.addEventListener('click', (e)=>{ e.preventDefault(); this.showAddForm(); });
            addBtn.parentNode.replaceChild(cloned, addBtn);
        } else {
            console.warn('[AssetManager] Add button not found after render');
        }
    }

    renderAssetCards() {
        const filteredAssets = this.getFilteredAssets();
        
        if (filteredAssets.length === 0) {
            return `
                <div class="no-assets">
                    <i class="fas fa-box-open"></i>
                    <h3>Không tìm thấy tài sản</h3>
                    <p>Không có tài sản nào phù hợp với bộ lọc hiện tại</p>
                </div>
            `;
        }

        return filteredAssets.map(asset => `
            <div class="asset-card ${asset.status.toLowerCase().replace(/\s+/g, '-')}">
                <div class="asset-header">
                    <div class="asset-icon">
                        <i class="fas fa-${this.getAssetIcon(asset.category)}"></i>
                    </div>
                    <div class="asset-status ${asset.status.toLowerCase().replace(/\s+/g, '-')}">
                        ${asset.status}
                    </div>
                </div>
                
                <div class="asset-info">
                    <h3>${asset.name}</h3>
                    <div class="asset-meta">
                        <div class="meta-item">
                            <span class="label">Mã:</span>
                            <span class="value">${asset.assetCode}</span>
                        </div>
                        <div class="meta-item">
                            <span class="label">Danh mục:</span>
                            <span class="value">${asset.category}</span>
                        </div>
                        <div class="meta-item">
                            <span class="label">Vị trí:</span>
                            <span class="value">${asset.location}</span>
                        </div>
                        <div class="meta-item">
                            <span class="label">Người dùng:</span>
                            <span class="value">${asset.assignedTo || 'Chưa phân công'}</span>
                        </div>
                        <div class="meta-item">
                            <span class="label">Tình trạng:</span>
                            <span class="value condition-${asset.condition.toLowerCase().replace(/\s+/g, '-')}">${asset.condition}</span>
                        </div>
                        <div class="meta-item">
                            <span class="label">Giá trị:</span>
                            <span class="value">${this.formatCurrency(asset.value)}</span>
                        </div>
                    </div>
                </div>

                <div class="asset-actions">
                    <button class="btn-icon" onclick="assetManager.viewAsset('${asset.id}')" title="Xem chi tiết">
                        <i class="fas fa-eye"></i>
                    </button>
                    ${window.storageManager?.can?.('edit','asset')?`<button class=\"btn-icon\" onclick=\"assetManager.editAsset('${asset.id}')\" title=\"Chỉnh sửa\"><i class=\"fas fa-edit\"></i></button>`:''}
                    ${window.storageManager?.can?.('delete','asset')?`<button class=\"btn-icon danger\" onclick=\"assetManager.deleteAsset('${asset.id}')\" title=\"Xóa\"><i class=\"fas fa-trash\"></i></button>`:''}
                </div>
            </div>
        `).join('');
    }

    getAssetIcon(category) {
        const icons = {
            'Máy tính': 'desktop',
            'Thiết bị mạng': 'network-wired',
            'Máy in': 'print',
            'Thiết bị văn phòng': 'briefcase',
            'Khác': 'box'
        };
        return icons[category] || 'box';
    }

    formatCurrency(amount) {
        return new Intl.NumberFormat('vi-VN', {
            style: 'currency',
            currency: 'VND'
        }).format(amount || 0);
    }

    getFilteredAssets() {
        let filtered = this.assets;

        // Apply status filter
        if (this.currentFilter !== 'all') {
            filtered = filtered.filter(asset => asset.status === this.currentFilter);
        }

        // Apply search filter
        if (this.searchQuery) {
            const query = this.searchQuery.toLowerCase();
            filtered = filtered.filter(asset => 
                asset.name.toLowerCase().includes(query) ||
                asset.assetCode.toLowerCase().includes(query) ||
                asset.category.toLowerCase().includes(query) ||
                asset.location.toLowerCase().includes(query) ||
                asset.assignedTo?.toLowerCase().includes(query)
            );
        }

        return filtered;
    }

    setFilter(filter) {
        this.currentFilter = filter;
        this.render();
    }

    handleSearch(event) {
        this.searchQuery = event.target.value;
        clearTimeout(this.searchTimeout);
        this.searchTimeout = setTimeout(() => {
            this.render();
        }, 300);
    }

    showAddForm() {
        console.debug('[AssetManager] showAddForm triggered');
        const permitted = !!window.storageManager?.can?.('create','asset');
        // Ensure modern modal exists (lazy build)
        try { this._ensureModernAddAssetModal(); } catch(e){ console.warn('[AssetManager] Failed building modern modal', e); }
        const modern = document.getElementById('modernAddAssetModal');
        if (modern) {
            // Reset & pre-fill
            const form = modern.querySelector('#modernAddAssetForm');
            if (form) { form.reset(); }
            const codeInput = modern.querySelector('input[name="assetCode"]');
            if (codeInput) { codeInput.value = this.generateAssetCode(); }
            modern.style.display = 'flex';
            document.body.style.overflow='hidden';
            // Focus first text input (name)
            const first = modern.querySelector('input[name="name"]');
            if (first) setTimeout(()=> first.focus(), 30);
            // Permission handling inside modal
            if (!permitted) {
                const submitBtn = modern.querySelector('#modernAddAssetForm button[type="submit"]');
                if (submitBtn) { submitBtn.disabled = true; submitBtn.style.opacity='0.6'; submitBtn.title='Bạn không có quyền thêm tài sản'; }
                if (!modern.querySelector('.permission-warning')) {
                    const warn = document.createElement('div');
                    warn.className='permission-warning';
                    warn.style.cssText='background:#fef2f2;color:#b91c1c;padding:8px 12px;border:1px solid #fecaca;border-radius:6px;font-size:13px;';
                    warn.textContent='Bạn không có quyền thêm tài sản. Chỉ xem biểu mẫu.';
                    form?.insertBefore(warn, form.firstChild);
                }
            }
            return;
        }
        // Legacy fallback if modern failed
        const legacy = document.getElementById('addAssetModal');
        if (legacy) {
            legacy.classList.add('show');
            legacy.style.display='flex';
            const code = document.getElementById('assetCode');
            if(code) code.value=this.generateAssetCode();
            const name = document.getElementById('assetName');
            if(name) setTimeout(()=>name.focus(),50);
            document.body.classList.add('modal-open');
            if (!permitted) {
                const submit = legacy.querySelector('button[type="submit"], .modal-footer .btn.btn-primary');
                if (submit) { submit.disabled=true; submit.title='Bạn không có quyền thêm tài sản'; submit.style.opacity='0.6'; }
            }
            return;
        }
        // Emergency minimal fallback
        const fallback = document.createElement('div');
        fallback.id='addAssetModal';
        fallback.className='modal show';
        fallback.innerHTML=`<div class="modal-content" style="padding:16px;background:#fff;border-radius:10px;max-width:480px;width:95%"><h3 style="margin-top:0">Thêm tài sản nhanh</h3><form id="quickAddAssetForm" style="display:flex;flex-direction:column;gap:10px"><input name="name" placeholder="Tên tài sản" required><input name="assetCode" placeholder="Mã" required value="${this.generateAssetCode()}"><input name="category" placeholder="Danh mục" required><div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px"><button type="button" id="qaCancel" class="btn btn-secondary">Hủy</button><button class="btn btn-primary">Lưu</button></div></form></div>`;
        document.body.appendChild(fallback);
        const quickForm = document.getElementById('quickAddAssetForm');
        if (quickForm) {
            quickForm.addEventListener('submit', e=>{e.preventDefault(); if(!permitted){ this.showNotification('Không có quyền', 'error'); return;} const fd=new FormData(e.target); this.addAsset(fd); this.closeModal();});
            if(!permitted){
                const submit = quickForm.querySelector('button.btn.btn-primary');
                if(submit){ submit.disabled=true; submit.style.opacity='0.6'; submit.title='Bạn không có quyền thêm tài sản'; }
                const warn=document.createElement('div');
                warn.style.cssText='background:#fef2f2;color:#b91c1c;padding:6px 10px;border:1px solid #fecaca;border-radius:6px;font-size:13px;margin-top:4px;';
                warn.textContent='Bạn không có quyền thêm tài sản.';
                quickForm.insertBefore(warn, quickForm.firstChild);
            }
        }
        document.getElementById('qaCancel').onclick=()=>this.closeModal();
    }

        _ensureModernAddAssetModal(){
                if(document.getElementById('modernAddAssetModal')) return;
                const wrap = document.createElement('div');
                wrap.id='modernAddAssetModal';
                wrap.className='modal';
                wrap.style.cssText = 'display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:5000;align-items:center;justify-content:center;';
                // Build options
                const categoryOpts = this.categories.map(c=>`<option value="${c}">${c}</option>`).join('');
                const conditionOpts = this.conditions.map(c=>`<option value="${c}">${c}</option>`).join('');
                wrap.innerHTML = `
                    <div class="modal-content modern-modal" style="max-width:860px;width:90%;padding:0;display:flex;flex-direction:column;background:#fff;border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,0.2);">
                        <div style="display:flex;align-items:center;gap:12px;padding:20px 26px 12px;border-bottom:1px solid #e2e8f0;">
                            <h2 style="margin:0;font-size:20px;font-weight:600;flex:1;display:flex;align-items:center;gap:10px;color:#0f172a;">
                                <i class="fas fa-box" style="color:#2563eb"></i> Thêm tài sản
                            </h2>
                            <button type="button" id="modernAssetClose" style="background:none;border:0;font-size:26px;line-height:1;cursor:pointer;color:#64748b;padding:4px;">×</button>
                        </div>
                        <form id="modernAddAssetForm" style="padding:20px 28px 16px;display:flex;flex-direction:column;gap:28px;max-height:70vh;overflow:auto;">
                            <section>
                                <div class="section-title">Thông tin cơ bản</div>
                                <div class="grid-fields">
                                    <div class="field"><label>Tên tài sản <span class="req">*</span></label><input name="name" required placeholder="Ví dụ: Dell OptiPlex 7090" /></div>
                                    <div class="field"><label>Mã tài sản <span class="req">*</span></label><input name="assetCode" required placeholder="Tự sinh" readonly /></div>
                                    <div class="field"><label>Danh mục <span class="req">*</span></label><select name="category" required>${categoryOpts}</select></div>
                                    <div class="field"><label>Số serial</label><input name="serialNumber" placeholder="Serial number" /></div>
                                    <div class="field" style="grid-column:1/-1"><label>Mô tả</label><textarea name="description" rows="2" placeholder="Ghi chú cấu hình, thông tin..." ></textarea></div>
                                </div>
                            </section>
                            <section>
                                <div class="section-title">Vị trí & sử dụng</div>
                                <div class="grid-fields">
                                    <div class="field"><label>Vị trí <span class="req">*</span></label><input name="location" required placeholder="Phòng 101" /></div>
                                    <div class="field"><label>Người sử dụng</label><input name="assignedTo" placeholder="Nguyễn Văn A" /></div>
                                    <div class="field"><label>Tình trạng <span class="req">*</span></label><select name="condition" required>${conditionOpts}</select></div>
                                    <div class="field"><label>Trạng thái <span class="req">*</span></label><select name="status" required><option value="Đang sử dụng">Đang sử dụng</option><option value="Không sử dụng">Không sử dụng</option><option value="Cần bảo trì">Cần bảo trì</option><option value="Hỏng">Hỏng</option></select></div>
                                </div>
                            </section>
                            <section>
                                <div class="section-title">Tài chính & bảo hành</div>
                                <div class="grid-fields">
                                    <div class="field"><label>Giá trị (VNĐ)</label><input type="number" min="0" name="value" placeholder="25000000" /></div>
                                    <div class="field"><label>Ngày mua</label><input type="date" name="purchaseDate" /></div>
                                    <div class="field"><label>Hết hạn bảo hành</label><input type="date" name="warrantyExpiry" /></div>
                                </div>
                            </section>
                            <div style="display:flex;justify-content:flex-end;gap:12px;padding-top:16px;border-top:1px solid #e2e8f0;">
                                <button type="button" class="btn btn-secondary" id="modernAssetCancel">Hủy</button>
                                <button type="submit" class="btn btn-primary" style="display:inline-flex;align-items:center;gap:6px;"> <i class="fas fa-save"></i> Lưu</button>
                            </div>
                        </form>
                    </div>`;
                document.body.appendChild(wrap);
                
                // Enhanced styling for the modal
                const styleBlock = document.getElementById('assets-modern-style') || (()=>{ 
                    const s=document.createElement('style'); 
                    s.id='assets-modern-style'; 
                    s.textContent=`
                        #modernAddAssetModal {
                            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
                        }
                        #modernAddAssetModal .grid-fields{
                            display:grid;
                            grid-template-columns:repeat(auto-fill,minmax(220px,1fr));
                            gap:16px;
                        }
                        #modernAddAssetModal label{
                            font-size:11px;
                            font-weight:600;
                            letter-spacing:.05em;
                            text-transform:uppercase;
                            color:#475569;
                            display:block;
                            margin:0 0 4px;
                        }
                        #modernAddAssetModal input,#modernAddAssetModal select,#modernAddAssetModal textarea{
                            width:100%;
                            border:1px solid #cbd5e1;
                            border-radius:8px;
                            padding:10px 12px;
                            font:inherit;
                            background:#f8fafc;
                            transition:all .15s ease;
                            box-sizing:border-box;
                        }
                        #modernAddAssetModal input:focus,#modernAddAssetModal select:focus,#modernAddAssetModal textarea:focus{
                            background:#fff;
                            border-color:#2563eb;
                            outline:none;
                            box-shadow:0 0 0 3px rgba(37,99,235,0.1);
                        }
                    _ensureModernAddAssetModal(){
                            min-height:60px;
                            resize:vertical;
                        }
                        wrap.className='modal';
                        wrap.setAttribute('role','dialog');
                        wrap.setAttribute('aria-modal','true');
                        wrap.setAttribute('aria-label','Thêm tài sản');
                        wrap.style.cssText = 'display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);z-index:5000;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;';
                            font-weight:700;
                            color:#334155;
                            margin:0 0 16px;
                            text-transform:uppercase;
                            letter-spacing:.08em;
                            border-bottom:2px solid #e2e8f0;
                            padding-bottom:8px;
                        }
                        #modernAddAssetModal .req{
                            color:#dc2626;
                            font-weight:bold;
                        }
                        #modernAddAssetModal .btn {
                            padding: 10px 20px;
                            border-radius: 8px;
                            font-weight: 600;
                            cursor: pointer;
                            transition: all 0.15s ease;
                            border: none;
                        }
                        #modernAddAssetModal .btn-primary {
                            background: #2563eb;
                            color: white;
                        }
                        #modernAddAssetModal .btn-primary:hover {
                            background: #1d4ed8;
                        }
                        #modernAddAssetModal .btn-secondary {
                            background: #f1f5f9;
                            color: #475569;
                            border: 1px solid #cbd5e1;
                        }
                        #modernAddAssetModal .btn-secondary:hover {
                            background: #e2e8f0;
                        }
                    `; 
                    document.head.appendChild(s); 
                    return s; 
                })();
                
                // Event handlers
                const close = ()=>{ 
                    wrap.style.display='none'; 
                    document.body.style.overflow=''; 
                    // Reset form
                    const form = wrap.querySelector('#modernAddAssetForm');
                    if(form) form.reset();
                };
                
                wrap.addEventListener('click', e=>{ if(e.target===wrap) close(); });
                wrap.querySelector('#modernAssetClose').onclick=close;
                wrap.querySelector('#modernAssetCancel').onclick=close;
                
                wrap.querySelector('#modernAddAssetForm').addEventListener('submit', e=>{
                    e.preventDefault();
                    const fd = new FormData(e.target);
                    
                    // Validation
                    if(!fd.get('name') || !fd.get('assetCode') || !fd.get('category') || !fd.get('location')){ 
                        this.showNotification('Vui lòng nhập đủ các trường bắt buộc','error'); 
                        return; 
                    }
                    
                    // Call addAsset method
                    this.addAsset(fd);
                    this.showNotification('Đã thêm tài sản thành công!','success');
                    close();
                });
                
                // ESC key handler
                document.addEventListener('keydown', e=>{ 
                    if(e.key==='Escape' && wrap.style.display==='flex') close(); 
                });
        }

    generateAssetCode() {
        const count = this.assets.length + 1;
        return `AST${count.toString().padStart(3, '0')}`;
    }

    closeModal() {
        const modal = document.getElementById('addAssetModal');
        if (modal) {
            modal.style.display = 'none';
            document.getElementById('addAssetForm').reset();
        }
    }

    setupEventListeners() {
        // Close modal when clicking outside
        document.addEventListener('click', (e) => {
            if (e.target.classList.contains('modal')) {
                this.closeModal();
            }
        });

        // ESC key to close modal
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
            }
        });
    }

    setupFormHandlers() {
        const form = document.getElementById('addAssetForm');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                if (!window.storageManager?.can?.('create','asset')) { this.showNotification('Bạn không có quyền thêm tài sản', 'error'); return; }
                this.addAsset(new FormData(form));
            });
        }
    }

    addAsset(formData) {
        const asset = {
            id: 'asset_' + Date.now(),
            name: formData.get('name'),
            category: formData.get('category'),
            assetCode: formData.get('assetCode'),
            serialNumber: formData.get('serialNumber'),
            description: formData.get('description'),
            location: formData.get('location'),
            assignedTo: formData.get('assignedTo'),
            condition: formData.get('condition'),
            status: formData.get('status'),
            value: parseInt(formData.get('value')) || 0,
            purchaseDate: formData.get('purchaseDate'),
            warrantyExpiry: formData.get('warrantyExpiry'),
            createdAt: new Date().toISOString(),
            createdBy: this.getCurrentUser()?.username || 'system'
        };

        this.assets.push(asset);
        this.saveAssets();
        this.closeModal();
        this.render();
        
        this.showNotification('Đã thêm tài sản thành công!', 'success');
    }

    viewAsset(id) {
        const asset = this.assets.find(a => a.id === id);
        if (asset) {
            alert(`Chi tiết tài sản:\n\nTên: ${asset.name}\nMã: ${asset.assetCode}\nDanh mục: ${asset.category}\nVị trí: ${asset.location}\nTình trạng: ${asset.condition}\nTrạng thái: ${asset.status}\nGiá trị: ${this.formatCurrency(asset.value)}`);
        }
    }

    editAsset(id) {
        this.showNotification('Chức năng chỉnh sửa sẽ được phát triển trong phiên bản tiếp theo', 'info');
    }

    deleteAsset(id) {
        if (!window.storageManager?.can?.('delete','asset')) { this.showNotification('Bạn không có quyền xóa tài sản', 'error'); return; }
        if (confirm('Bạn có chắc chắn muốn xóa tài sản này?')) {
            this.assets = this.assets.filter(asset => asset.id !== id);
            this.saveAssets();
            this.render();
            this.showNotification('Đã xóa tài sản thành công!', 'success');
        }
    }

    exportAssets() {
        this.showNotification('Chức năng xuất Excel sẽ được phát triển trong phiên bản tiếp theo', 'info');
    }

    getCurrentUser() {
        return window.storageManager?.getCurrentUser() || null;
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
        const modal = document.getElementById('addAssetModal');
        if (modal) {
            modal.remove();
        }
        
        if (this.searchTimeout) {
            clearTimeout(this.searchTimeout);
        }
    }
}

// Export for global use
window.AssetManager = AssetManager;

// Auto-instantiate in case dashboard module loader not executed yet but HTML with button rendered
if(!window.assetManager){
    try {
        window.assetManager = new AssetManager();
        console.debug('[AssetManager] Auto-instantiated (fallback)');
    } catch(e){ console.error('AssetManager auto init failed', e); }
}

// Global delegation fallback: ensure any Add Asset control opens the modal even if listeners get lost
try{
    document.addEventListener('click', function(e){
        var btn = e.target.closest && e.target.closest('#addAssetBtn, [data-action="add-asset"]');
        if(!btn) return;
        // If button is disabled, do nothing
        if(btn.disabled) return;
        e.preventDefault();
        if(window.assetManager && typeof window.assetManager.showAddForm === 'function'){
            try{ window.assetManager.showAddForm(); } catch(err){ console.error('Fallback addAssetBtn handler failed', err); }
        }
    }, true);
}catch(e){ console.warn('Add asset delegation init failed', e); }
} else {
    console.log('[Assets] AssetManager already defined, skipping redefinition');
}
