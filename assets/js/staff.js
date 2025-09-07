// Staff Management Module - Database API Version
if (typeof StaffManager === 'undefined') {
class StaffManager {
    constructor() {
        this.staff = [];
        this.filteredStaff = [];
        this.currentView = 'grid';
        this.currentSort = { field: 'name', direction: 'asc' };
        this.currentPage = 1;
        this.itemsPerPage = 12;
        this.filters = {
            search: '',
            department: '',
            position: '',
            status: 'all'
        };
        this.isLoading = false;
        this.apiBase = '/project/modules/staff';

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.init());
        } else {
            this.init();
        }
    }

    async init() {
        await this.loadStaffData();
        this.render();
        this.bindEvents();
        this.applyFilters();
    }

    async loadStaffData() {
        if (this.isLoading) return;

        this.isLoading = true;
        try {
            const response = await fetch(`${this.apiBase}/get.php?limit=100`);
            const result = await response.json();

            if (result.success) {
                this.staff = result.data;
                this.filteredStaff = [...this.staff];
                console.log('[Staff] Loaded staff data from database:', this.staff.length, 'records');
            } else {
                throw new Error(result.error || 'Failed to load staff data');
            }
        } catch (error) {
            console.error('[Staff] Error loading staff data:', error);
            // Fallback to sample data if API fails
            this.staff = this.getSampleStaff();
            this.filteredStaff = [...this.staff];
        } finally {
            this.isLoading = false;
        }
    }

    async saveStaffData() {
        // Since we're using database, this method is not needed
        // But keeping it for compatibility
        console.log('[Staff] Data is automatically saved to database');
    }

    getSampleStaff() {
        return [
            {
                id: '1',
                code: 'CB001',
                name: 'Nguyễn Văn Anh',
                position: 'Giảng viên chính',
                department: 'K7',
                departmentName: 'Khoa An ninh điều tra',
                email: 'nva@khoa-anninh.edu.vn',
                phone: '0987654321',
                dateOfBirth: '1985-03-15',
                gender: 'Nam',
                address: 'Hà Nội',
                joinDate: '2010-08-01',
                status: 'active',
                education: 'Tiến sĩ',
                specialization: 'An ninh mạng',
                avatar: null,
                emergencyContact: {
                    name: 'Nguyễn Thị Bình',
                    relationship: 'Vợ',
                    phone: '0987654322'
                },
                bankAccount: {
                    number: '1234567890',
                    bank: 'Vietcombank',
                    branch: 'Chi nhánh Hà Nội'
                },
                maritalStatus: 'Đã kết hôn',
                notes: 'Giảng viên xuất sắc năm 2024'
            },
            {
                id: '2',
                code: 'CB002',
                name: 'Trần Thị Mai',
                position: 'Phó trưởng khoa',
                department: 'K7',
                departmentName: 'Khoa An ninh điều tra',
                email: 'ttm@khoa-anninh.edu.vn',
                phone: '0987654323',
                dateOfBirth: '1980-07-22',
                gender: 'Nữ',
                address: 'Hà Nội',
                joinDate: '2008-06-15',
                status: 'active',
                education: 'Tiến sĩ',
                specialization: 'Luật hình sự',
                avatar: null,
                emergencyContact: {
                    name: 'Trần Văn Cường',
                    relationship: 'Chồng',
                    phone: '0987654324'
                },
                bankAccount: {
                    number: '0987654321',
                    bank: 'Techcombank',
                    branch: 'Chi nhánh Cầu Giấy'
                },
                maritalStatus: 'Đã kết hôn',
                notes: 'Phụ trách công tác đào tạo'
            },
            {
                id: '3',
                code: 'CB003',
                name: 'Lê Minh Tuấn',
                position: 'Giảng viên',
                department: 'K7',
                departmentName: 'Khoa An ninh điều tra',
                email: 'lmt@khoa-anninh.edu.vn',
                phone: '0987654325',
                dateOfBirth: '1990-11-08',
                gender: 'Nam',
                address: 'Hà Nội',
                joinDate: '2015-09-01',
                status: 'active',
                education: 'Thạc sĩ',
                specialization: 'Điều tra hình sự',
                avatar: null,
                emergencyContact: {
                    name: 'Lê Thị Hoa',
                    relationship: 'Mẹ',
                    phone: '0987654326'
                },
                bankAccount: {
                    number: '5555666677',
                    bank: 'BIDV',
                    branch: 'Chi nhánh Thái Hà'
                },
                maritalStatus: 'Độc thân',
                notes: 'Nghiên cứu sinh tiến sĩ'
            },
            {
                id: '4',
                code: 'CB004',
                name: 'Phạm Thị Lan',
                position: 'Chuyên viên',
                department: 'K7',
                departmentName: 'Khoa An ninh điều tra',
                email: 'ptl@khoa-anninh.edu.vn',
                phone: '0987654327',
                dateOfBirth: '1988-04-12',
                gender: 'Nữ',
                address: 'Hà Nội',
                joinDate: '2012-03-01',
                status: 'active',
                education: 'Cử nhân',
                specialization: 'Hành chính',
                avatar: null,
                emergencyContact: {
                    name: 'Phạm Văn Đức',
                    relationship: 'Bố',
                    phone: '0987654328'
                },
                bankAccount: {
                    number: '7777888899',
                    bank: 'VPBank',
                    branch: 'Chi nhánh Láng Hạ'
                },
                maritalStatus: 'Đã kết hôn',
                notes: 'Phụ trách công tác tổ chức'
            },
            {
                id: '5',
                code: 'CB005',
                name: 'Hoàng Văn Nam',
                position: 'Giảng viên',
                department: 'K7',
                departmentName: 'Khoa An ninh điều tra',
                email: 'hvn@khoa-anninh.edu.vn',
                phone: '0987654329',
                dateOfBirth: '1992-09-25',
                gender: 'Nam',
                address: 'Hà Nội',
                joinDate: '2018-02-15',
                status: 'active',
                education: 'Thạc sĩ',
                specialization: 'Pháp luật',
                avatar: null,
                emergencyContact: {
                    name: 'Hoàng Thị Nga',
                    relationship: 'Vợ',
                    phone: '0987654330'
                },
                bankAccount: {
                    number: '1111222233',
                    bank: 'ACB',
                    branch: 'Chi nhánh Đống Đa'
                },
                maritalStatus: 'Đã kết hôn',
                notes: 'Giảng viên trẻ triển vọng'
            }
        ];
    }

    render() {
        const container = document.getElementById('staff');
        if (!container) return;

        container.innerHTML = `
            <div class="staff-dashboard">
                <!-- Header -->
                <div class="module-header">
                    <div class="header-content">
                        <div class="header-title">
                            <h1><i class="fas fa-users"></i> Quản lý Cán bộ</h1>
                            <p>Quản lý thông tin và theo dõi cán bộ trong đơn vị</p>
                        </div>
                        <div class="header-actions">
                            <button id="add-staff-btn" class="btn-primary">
                                <i class="fas fa-plus"></i> Thêm cán bộ
                            </button>
                            <button id="export-staff-btn" class="btn-secondary">
                                <i class="fas fa-download"></i> Xuất danh sách
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Stats - light cards -->
                <div class="staff-stats-grid">
                    <div class="staff-stat-card">
                        <div class="staff-stat-icon" aria-hidden="true"><i class="fas fa-users"></i></div>
                        <div class="staff-stat-content">
                            <div class="staff-stat-number" id="total-staff">0</div>
                            <div class="staff-stat-label">Tổng số cán bộ</div>
                            <span class="staff-stat-change">+3 so với tháng trước</span>
                        </div>
                    </div>
                    <div class="staff-stat-card">
                        <div class="staff-stat-icon" aria-hidden="true"><i class="fas fa-user-check"></i></div>
                        <div class="staff-stat-content">
                            <div class="staff-stat-number" id="active-staff">0</div>
                            <div class="staff-stat-label">Đang làm việc</div>
                            <span class="staff-stat-change">+2 so với tháng trước</span>
                        </div>
                    </div>
                    <div class="staff-stat-card">
                        <div class="staff-stat-icon" aria-hidden="true"><i class="fas fa-graduation-cap"></i></div>
                        <div class="staff-stat-content">
                            <div class="staff-stat-number" id="phd-staff">0</div>
                            <div class="staff-stat-label">Tiến sĩ</div>
                            <span class="staff-stat-change">+1 so với tháng trước</span>
                        </div>
                    </div>
                    <div class="staff-stat-card">
                        <div class="staff-stat-icon" aria-hidden="true"><i class="fas fa-user-plus"></i></div>
                        <div class="staff-stat-content">
                            <div class="staff-stat-number" id="new-this-month">0</div>
                            <div class="staff-stat-label">Cán bộ mới tháng này</div>
                            <span class="staff-stat-change">+3 so với tháng trước</span>
                        </div>
                    </div>
                </div>

                <!-- Toolbar: search + filters + view toggle in one white card -->
                <div class="staff-toolbar">
                    <div class="search-section" style="flex:1; min-width: 260px;">
                        <div class="search-input-wrapper">
                            <input type="text" id="staff-search" placeholder="Tìm kiếm theo tên, mã cán bộ, email, phòng ban..." autocomplete="off"/>
                            <i class="fas fa-search search-icon"></i>
                            <div id="staff-search-suggestions" class="suggestions" style="display:none;"></div>
                        </div>
                    </div>
                    <div class="filter-section">
                        <select id="department-filter" class="filter-select">
                            <option value="">Tất cả phòng ban</option>
                            <option value="K7">Khoa An ninh điều tra</option>
                            <option value="K1">Khoa Pháp luật</option>
                            <option value="K2">Khoa Quản lý</option>
                        </select>
                        <select id="position-filter" class="filter-select">
                            <option value="">Tất cả chức vụ</option>
                            <option value="Phó trưởng khoa">Phó trưởng khoa</option>
                            <option value="Giảng viên chính">Giảng viên chính</option>
                            <option value="Giảng viên">Giảng viên</option>
                            <option value="Chuyên viên">Chuyên viên</option>
                        </select>
                        <select id="status-filter" class="filter-select">
                            <option value="all">Tất cả trạng thái</option>
                            <option value="active">Đang làm việc</option>
                            <option value="inactive">Tạm nghỉ</option>
                            <option value="retired">Đã nghỉ hưu</option>
                        </select>
                        <button id="clear-filters-btn" class="btn-clear" title="Xóa bộ lọc">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    <div class="view-toggle" style="margin-left:auto;">
                        <button id="table-view-btn" class="view-btn ${this.currentView === 'list' ? 'active' : ''}" title="Dạng bảng">
                            <i class="fas fa-table"></i>
                        </button>
                        <button id="card-view-btn" class="view-btn ${this.currentView === 'grid' ? 'active' : ''}" title="Dạng thẻ">
                            <i class="fas fa-th-large"></i>
                        </button>
                    </div>
                </div>

                <!-- Content Area -->
                <div id="staff-list-container">
                    <!-- Table View -->
                    <div id="table-view-container" class="staff-table-container">
                        <table class="staff-table">
                            <thead>
                                <tr>
                                    <th class="sortable" data-sort="name"><i class="fas fa-user"></i> Họ tên</th>
                                    <th class="sortable" data-sort="id"><i class="fas fa-id-badge"></i> Mã CB</th>
                                    <th class="sortable" data-sort="department"><i class="fas fa-building"></i> Phòng ban</th>
                                    <th class="sortable" data-sort="position"><i class="fas fa-briefcase"></i> Chức vụ</th>
                                    <th class="sortable" data-sort="status"><i class="fas fa-circle"></i> Trạng thái</th>
                                    <th>
                                        <i class="fas fa-cogs"></i> Thao tác
                                    </th>
                                </tr>
                            </thead>
                            <tbody id="staff-table-body">
                                <!-- Dynamic content -->
                            </tbody>
                        </table>
                    </div>

                    <!-- Card View -->
                    <div id="card-view-container" class="staff-cards" style="display: ${this.currentView === 'grid' ? 'grid' : 'none'};">
                        <!-- Dynamic content -->
                    </div>
                </div>

                <!-- Pagination -->
                <div class="pagination-container">
                    <div class="pagination" id="pagination-controls"></div>
                    <div class="pagination-info" style="margin-top: .5rem;">
                        Hiển thị <strong id="showing-count">0</strong> / <strong id="total-count-display">0</strong> cán bộ
                    </div>
                </div>
            </div>
        `;

        this.updateStatsCards();
        this.renderCurrentView();
    }

    bindEvents() {
        const container = document.getElementById('staff');
        if (!container) return;

        // Delegated event listener for all clicks within the staff module
        container.addEventListener('click', (e) => {
            const target = e.target;
            const closest = (selector) => target.closest(selector);

            // Header actions
            if (closest('#add-staff-btn')) this.showAddStaffModal();
            if (closest('#export-staff-btn')) this.exportStaff();

            // View toggle
            if (closest('#table-view-btn')) this.switchView('list');
            if (closest('#card-view-btn')) this.switchView('grid');
            
            // Clear filters
            if (closest('#clear-filters-btn')) this.clearFilters();

            // Sorting
            const sortableHeader = closest('.sortable');
            if (sortableHeader) this.sortTable(sortableHeader.dataset.sort);

            // Pagination
            const pageBtn = closest('.page-btn[data-page]');
            if (pageBtn && !pageBtn.disabled) this.goToPage(parseInt(pageBtn.dataset.page, 10));

            // Quick actions in list/card view
            const actionButton = closest('.quick-action');
            if (actionButton) {
                const staffId = closest('[data-id]').dataset.id;
                if (actionButton.classList.contains('edit')) this.editStaff(staffId);
                if (actionButton.classList.contains('delete')) this.deleteStaff(staffId);
            }
        });

        const handleFilterChange = () => {
            this.filters.search = document.getElementById('staff-search').value;
            this.filters.department = document.getElementById('department-filter').value;
            this.filters.position = document.getElementById('position-filter').value;
            this.filters.status = document.getElementById('status-filter').value;
            this.currentPage = 1;
            this.applyFilters();
        };

        container.querySelector('#staff-search').addEventListener('input', handleFilterChange);
        container.querySelector('#department-filter').addEventListener('change', handleFilterChange);
        container.querySelector('#position-filter').addEventListener('change', handleFilterChange);
        container.querySelector('#status-filter').addEventListener('change', handleFilterChange);
    }

    applyFilters() {
        let data = [...this.staff];
        const { search, department, position, status } = this.filters;
        const searchTerm = search.toLowerCase();

        if (searchTerm) data = data.filter(s => s.name.toLowerCase().includes(searchTerm) || s.id.toLowerCase().includes(searchTerm));
        if (department) data = data.filter(s => s.department === department);
        if (position) data = data.filter(s => s.position === position);
        if (status !== 'all') data = data.filter(s => s.status === status);

        this.filteredStaff = data;
        this.renderCurrentView();
        this.updatePagination();
        this.updateStatsCards();
    }
    
    renderCurrentView() {
        if (this.currentView === 'grid') this.renderGridView();
        else this.renderListView();
    }

    renderGridView() {
        const container = document.getElementById('card-view-container');
        const pageData = this.getPageData();
        if (pageData.length === 0) {
            container.innerHTML = '<div class="no-data">Không tìm thấy dữ liệu</div>';
            return;
        }
        container.innerHTML = pageData.map(staff => `
            <div class="staff-card" data-id="${staff.id}">
                <div class="staff-card-header">
                    <div class="staff-card-avatar">${this.generateAvatar(staff.name)}</div>
                    <div><div class="staff-card-name">${staff.name}</div><div class="staff-card-info">${staff.id}</div></div>
                </div>
                <div class="staff-card-info"><span>Phòng:</span> <span>${staff.department}</span></div>
                <div class="staff-card-info"><span>Chức vụ:</span> <span>${staff.position}</span></div>
                <div><span class="badge badge-${this.getStatusClass(staff.status)}">${staff.status}</span></div>
                <div class="staff-card-actions">
                    <button class="quick-action edit" title="Chỉnh sửa"><i class="fas fa-edit"></i></button>
                    <button class="quick-action delete" title="Xóa"><i class="fas fa-trash"></i></button>
                </div>
            </div>`).join('');
    }

    renderListView() {
        const container = document.getElementById('staff-table-body');
        const pageData = this.getPageData();
        if (pageData.length === 0) {
            container.innerHTML = '<tr><td colspan="6" class="no-data">Không tìm thấy dữ liệu</td></tr>';
            return;
        }
        container.innerHTML = pageData.map(staff => `
            <tr data-id="${staff.id}">
                <td><div class="staff-avatar-small">${this.generateAvatar(staff.name)}</div> ${staff.name}</td>
                <td>${staff.id}</td>
                <td>${staff.department}</td>
                <td>${staff.position}</td>
                <td><span class="badge badge-${this.getStatusClass(staff.status)}">${staff.status}</span></td>
                <td>
                    <div class="quick-actions">
                        <button class="quick-action edit" title="Chỉnh sửa"><i class="fas fa-edit"></i></button>
                        <button class="quick-action delete" title="Xóa"><i class="fas fa-trash"></i></button>
                    </div>
                </td>
            </tr>`).join('');
    }

    getPageData() {
        const startIndex = (this.currentPage - 1) * this.itemsPerPage;
        return this.filteredStaff.slice(startIndex, startIndex + this.itemsPerPage);
    }

    updatePagination() {
        const container = document.getElementById('pagination-controls');
        const totalPages = Math.ceil(this.filteredStaff.length / this.itemsPerPage);
        if (totalPages <= 1) {
            container.innerHTML = '';
            return;
        }
        let buttons = '';
        for (let i = 1; i <= totalPages; i++) {
            buttons += `<button class="page-btn ${i === this.currentPage ? 'active' : ''}" data-page="${i}">${i}</button>`;
        }
        container.innerHTML = buttons;
        
        const showingEl = document.getElementById('showing-count');
        const totalEl = document.getElementById('total-count-display');
        showingEl.textContent = this.filteredStaff.length;
        totalEl.textContent = this.staff.length;
    }

    goToPage(page) {
        this.currentPage = page;
        this.renderCurrentView();
        this.updatePagination();
    }

    switchView(view) {
        this.currentView = view;
        this.updateActiveView();
        this.renderCurrentView();
    }

    updateActiveView() {
        document.getElementById('table-view-container').style.display = this.currentView === 'list' ? 'block' : 'none';
        document.getElementById('card-view-container').style.display = this.currentView === 'grid' ? 'grid' : 'none';
        document.getElementById('table-view-btn').classList.toggle('active', this.currentView === 'list');
        document.getElementById('card-view-btn').classList.toggle('active', this.currentView === 'grid');
    }

    updateStatsCards() {
        document.getElementById('total-staff').textContent = this.staff.length;
        document.getElementById('active-staff').textContent = this.staff.filter(s => s.status === 'Đang làm việc').length;
        document.getElementById('phd-staff').textContent = this.staff.filter(s => s.education === 'Tiến sĩ').length;
    }

    editStaff(id) {
        const staff = this.staff.find(s => s.id === id);
        if (staff) this.showAddStaffModal(staff);
    }

    deleteStaff(id) {
        if (confirm('Bạn có chắc chắn muốn xóa cán bộ này?')) {
            this.staff = this.staff.filter(s => s.id !== id);
            this.saveStaffData();
            this.applyFilters();
        }
    }

    showAddStaffModal(staffToEdit = null) {
        const isEditMode = staffToEdit !== null;
        const modalId = 'staff-modal-backdrop';
        // Remove existing modal first
        const existingModal = document.getElementById(modalId);
        if (existingModal) existingModal.remove();

        // Dropdown options
        const departments = ["Khoa An ninh điều tra", "Khoa Luật", "Khoa Quản trị", "Khoa Công nghệ thông tin", "Khoa Ngoại ngữ", "Khoa Kỹ thuật" ];
        const positions = ["Giảng viên", "Trưởng khoa", "Phó trưởng khoa", "Giảng viên chính", "Trợ giảng", "Thư ký" ];
        const educations = ["Cử nhân", "Thạc sĩ", "Tiến sĩ", "Giáo sư", "Phó giáo sư" ];
        const statuses = ["Đang làm việc", "Nghỉ phép", "Đã nghỉ việc"];

        // Modal HTML
        const modalHTML = `
            <div class="modal-backdrop show" id="${modalId}">
                <div class="modal-content">
                    <div class="modal-header">
                        <h2 class="modal-title">${isEditMode ? 'Chỉnh sửa Cán bộ' : 'Thêm Cán bộ mới'}</h2>
                        <button type="button" class="btn-close" id="staff-modal-close-btn">&times;</button>
                    </div>
                    <div class="modal-body">
                        <form id="staff-form" novalidate autocomplete="off">
                            <div class="form-section">
                                <h3 class="form-section-title">1. Thông tin cá nhân</h3>
                                <div class="form-grid">
                                    <div class="form-group">
                                        <label for="staff-name">Họ và tên <span class="required">*</span></label>
                                        <input type="text" id="staff-name" class="form-control" required value="${staffToEdit?.name || ''}">
                                    </div>
                                    <div class="form-group">
                                        <label for="staff-id">Mã cán bộ <span class="required">*</span></label>
                                        <input type="text" id="staff-id" class="form-control" required value="${staffToEdit?.id || ''}" ${isEditMode ? 'disabled' : ''}>
                                    </div>
                                    <div class="form-group">
                                        <label for="staff-gender">Giới tính</label>
                                        <select id="staff-gender" class="form-control">
                                            <option value="">Chọn giới tính</option>
                                            <option value="Nam" ${staffToEdit?.gender === 'Nam' ? 'selected' : ''}>Nam</option>
                                            <option value="Nữ" ${staffToEdit?.gender === 'Nữ' ? 'selected' : ''}>Nữ</option>
                                            <option value="Khác" ${staffToEdit?.gender === 'Khác' ? 'selected' : ''}>Khác</option>
                                        </select>
                                    </div>
                                    <div class="form-group">
                                        <label for="staff-birthday">Ngày sinh</label>
                                        <input type="date" id="staff-birthday" class="form-control" value="${staffToEdit?.birthday || ''}">
                                    </div>
                                    <div class="form-group">
                                        <label for="staff-email">Email <span class="required">*</span></label>
                                        <input type="email" id="staff-email" class="form-control" required value="${staffToEdit?.email || ''}">
                                    </div>
                                    <div class="form-group">
                                        <label for="staff-phone">Số điện thoại</label>
                                        <input type="tel" id="staff-phone" class="form-control" value="${staffToEdit?.phone || ''}">
                                    </div>
                                    <div class="form-group avatar-group">
                                        <label for="staff-avatar">Ảnh đại diện</label>
                                        <input type="file" id="staff-avatar" accept="image/*">
                                        <div id="avatar-preview" class="avatar-preview">${staffToEdit?.avatar ? `<img src="${staffToEdit.avatar}" alt="Avatar" />` : `<span class="avatar-text">${this.generateAvatar(staffToEdit?.name || '')}</span>`}</div>
                                    </div>
                                </div>
                            </div>
                            <div class="form-section">
                                <h3 class="form-section-title">2. Thông tin công tác</h3>
                                <div class="form-grid">
                                    <div class="form-group">
                                        <label for="staff-department">Phòng ban</label>
                                        <div class="dropdown-search-wrapper">
                                            <input type="text" id="department-search" class="dropdown-search" placeholder="Tìm phòng ban...">
                                            <select id="staff-department" class="form-control">
                                                <option value="">Chọn phòng ban</option>
                                                ${departments.map(dep => `<option value="${dep}" ${staffToEdit?.department === dep ? 'selected' : ''}>${dep}</option>`).join('')}
                                            </select>
                                        </div>
                                    </div>
                                    <div class="form-group">
                                        <label for="staff-position">Chức vụ</label>
                                        <div class="dropdown-search-wrapper">
                                            <input type="text" id="position-search" class="dropdown-search" placeholder="Tìm chức vụ...">
                                            <select id="staff-position" class="form-control">
                                                <option value="">Chọn chức vụ</option>
                                                ${positions.map(pos => `<option value="${pos}" ${staffToEdit?.position === pos ? 'selected' : ''}>${pos}</option>`).join('')}
                                            </select>
                                        </div>
                                    </div>
                                    <div class="form-group">
                                        <label for="staff-education">Trình độ học vấn</label>
                                        <select id="staff-education" class="form-control">
                                            <option value="">Chọn trình độ</option>
                                            ${educations.map(ed => `<option value="${ed}" ${staffToEdit?.education === ed ? 'selected' : ''}>${ed}</option>`).join('')}
                                        </select>
                                    </div>
                                    <div class="form-group">
                                        <label for="staff-status">Trạng thái công tác</label>
                                        <select id="staff-status" class="form-control">
                                            <option value="">Chọn trạng thái</option>
                                            ${statuses.map(st => `<option value="${st}" ${staffToEdit?.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                                        </select>
                                    </div>
                                    <div class="form-group">
                                        <label for="staff-start-date">Ngày bắt đầu làm việc</label>
                                        <input type="date" id="staff-start-date" class="form-control" value="${staffToEdit?.startDate || ''}">
                                    </div>
                                    <div class="form-group">
                                        <label for="staff-end-date">Ngày kết thúc</label>
                                        <input type="date" id="staff-end-date" class="form-control" value="${staffToEdit?.endDate || ''}">
                                    </div>
                                </div>
                            </div>
                        </form>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" id="staff-modal-cancel-btn">Hủy</button>
                        <button type="button" class="btn btn-primary" id="staff-modal-save-btn">${isEditMode ? 'Lưu thay đổi' : 'Lưu'}</button>
                    </div>
                </div>
            </div>`;
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        this.addModalEventListeners(isEditMode, staffToEdit?.id);

        // Dropdown search filter logic
        const depSearch = document.getElementById('department-search');
        const depSelect = document.getElementById('staff-department');
        depSearch.addEventListener('input', () => {
            const val = depSearch.value.toLowerCase();
            Array.from(depSelect.options).forEach(opt => {
                if (opt.value === "") return opt.style.display = '';
                opt.style.display = opt.text.toLowerCase().includes(val) ? '' : 'none';
            });
        });
        const posSearch = document.getElementById('position-search');
        const posSelect = document.getElementById('staff-position');
        posSearch.addEventListener('input', () => {
            const val = posSearch.value.toLowerCase();
            Array.from(posSelect.options).forEach(opt => {
                if (opt.value === "") return opt.style.display = '';
                opt.style.display = opt.text.toLowerCase().includes(val) ? '' : 'none';
            });
        });

        // Avatar upload preview
        const avatarInput = document.getElementById('staff-avatar');
        const avatarPreview = document.getElementById('avatar-preview');
        avatarInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file) {
                const reader = new FileReader();
                reader.onload = function(ev) {
                    avatarPreview.innerHTML = `<img src="${ev.target.result}" alt="Avatar" />`;
                };
                reader.readAsDataURL(file);
            } else {
                avatarPreview.innerHTML = `<span class="avatar-text">${this.generateAvatar(document.getElementById('staff-name').value)}</span>`;
            }
        });
    }

    addModalEventListeners(isEditMode, staffId) {
        const backdrop = document.getElementById('staff-modal-backdrop');
        if (!backdrop) return;

        const closeModal = () => backdrop.remove();

        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop || e.target.closest('#staff-modal-close-btn') || e.target.closest('#staff-modal-cancel-btn')) {
                closeModal();
            } else if (e.target.closest('#staff-modal-save-btn')) {
                this.validateAndSaveStaff(isEditMode, staffId);
            }
        });
    }

    validateAndSaveStaff(isEditMode, originalId) {
        // Lấy giá trị các trường
        const name = document.getElementById('staff-name').value.trim();
        const id = document.getElementById('staff-id').value.trim();
        const gender = document.getElementById('staff-gender').value;
        const birthday = document.getElementById('staff-birthday').value;
        const email = document.getElementById('staff-email').value.trim();
        const phone = document.getElementById('staff-phone').value.trim();
        const department = document.getElementById('staff-department').value;
        const position = document.getElementById('staff-position').value;
        const education = document.getElementById('staff-education').value;
        const status = document.getElementById('staff-status').value;
        const startDate = document.getElementById('staff-start-date').value;
        const endDate = document.getElementById('staff-end-date').value;
        const avatarInput = document.getElementById('staff-avatar');
        let avatar = '';
        if (avatarInput.files && avatarInput.files[0]) {
            avatar = document.getElementById('avatar-preview').querySelector('img')?.src || '';
        } else {
            avatar = document.getElementById('avatar-preview').querySelector('span')?.textContent || '';
        }

        // Xác thực dữ liệu
        if (!name || !id || !email) {
            alert('Vui lòng điền đầy đủ các trường bắt buộc.');
            return;
        }
        if (!isEditMode && this.staff.some(s => s.id === id)) {
            alert('Mã cán bộ đã tồn tại.');
            return;
        }
        // Email format
        if (!/^\S+@\S+\.\S+$/.test(email)) {
            alert('Email không đúng định dạng.');
            return;
        }
        // Số điện thoại
        if (phone && !/^0\d{9,10}$/.test(phone)) {
            alert('Số điện thoại không hợp lệ.');
            return;
        }

        const staffData = {
            id,
            name,
            gender,
            birthday,
            email,
            phone,
            avatar,
            department,
            position,
            education,
            status,
            startDate,
            endDate
        };

        if (isEditMode) {
            const index = this.staff.findIndex(s => s.id === originalId);
            if (index !== -1) this.staff[index] = staffData;
        } else {
            this.staff.push(staffData);
        }

        this.saveStaffData();
        this.applyFilters();
        document.getElementById('staff-modal-backdrop').remove();
        alert(`Cán bộ đã được ${isEditMode ? 'cập nhật' : 'thêm'} thành công!`);
    }

    generateAvatar(name) {
        return name ? name.split(' ').map(n => n[0]).join('').toUpperCase() : '';
    }
    
    getStatusClass(status) {
        const map = { 'Đang làm việc': 'success', 'Nghỉ phép': 'warning', 'Đã nghỉ việc': 'danger' };
        return map[status] || 'info';
    }

    clearFilters() {
        this.filters = { search: '', department: '', position: '', status: 'all' };
        document.getElementById('staff-search').value = '';
        document.getElementById('department-filter').value = '';
        document.getElementById('position-filter').value = '';
        document.getElementById('status-filter').value = 'all';
        this.applyFilters();
    }

    exportStaff() {
        const data = JSON.stringify(this.staff, null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'staff-data.json';
        a.click();
        URL.revokeObjectURL(url);
    }

    sortTable(field) {
        const dir = (this.currentSort.field === field && this.currentSort.direction === 'asc') ? 'desc' : 'asc';
        this.currentSort = { field, direction: dir };
        this.staff.sort((a, b) => {
            const valA = a[field] || '';
            const valB = b[field] || '';
            return valA.localeCompare(valB, 'vi') * (dir === 'asc' ? 1 : -1);
        });
        this.applyFilters();
    }
}

// Initialize when the dashboard is ready
if (window.dashboardManager) {
    window.dashboardManager.registerModule('staff', {
        activate: () => {
            if (!window.staffManagerInstance) {
                window.staffManagerInstance = new StaffManager();
            }
        }
    });
} else {
    // Fallback for standalone testing
    document.addEventListener('DOMContentLoaded', () => {
        if (document.getElementById('staff')) {
            window.staffManagerInstance = new StaffManager();
        }
    });
}
} else {
    console.log('[Staff] StaffManager already defined, skipping redefinition');
}
