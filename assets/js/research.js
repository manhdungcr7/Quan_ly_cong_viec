// Research Management Module - Database API Version
if (typeof ResearchManager === 'undefined') {
class ResearchManager {
    constructor() {
        this.currentTab = 'documents';
        this.apiBase = '/project/modules/research';
        this.isLoading = false;
    }

    initialize() {
        this.loadResearch();
        this.initializeEventListeners();
    }

    initializeEventListeners() {
        // Tab switching
        document.querySelectorAll('.research-tabs .tab-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchTab(e.target.getAttribute('data-tab'));
            });
        });
    }

    switchTab(tabName) {
        this.currentTab = tabName;

        // Update tab buttons
        document.querySelectorAll('.research-tabs .tab-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        document.querySelector(`.research-tabs [data-tab="${tabName}"]`).classList.add('active');

        // Update content
        document.querySelectorAll('.research-content .tab-content').forEach(content => {
            content.classList.remove('active');
        });
        document.getElementById(`research-${tabName}`).classList.add('active');

        this.loadResearchForTab(tabName);
    }

    loadResearch() {
        this.loadResearchForTab(this.currentTab);
    }

    async loadResearchForTab(tabName) {
        if (this.isLoading) return;

        this.isLoading = true;
        const container = document.getElementById(`research-${tabName}`);
        if (!container) return;

        // Show loading
        container.innerHTML = '<div style="text-align:center;padding:20px;">Đang tải dữ liệu...</div>';

        try {
            let endpoint = '';
            switch(tabName) {
                case 'documents':
                    endpoint = 'research';
                    break;
                case 'profiles':
                    endpoint = 'research';
                    break;
                case 'projects':
                    endpoint = 'projects';
                    break;
                case 'publications':
                    // Placeholder endpoint; adjust to real publications endpoint when available
                    endpoint = 'research';
                    break;
                default:
                    endpoint = 'research';
            }

            const response = await fetch(`/project/modules/${endpoint}/get.php?limit=100`);
            const result = await response.json();

            if (result.success) {
                if (typeof this.renderResearchTab === 'function') {
                    this.renderResearchTab(tabName, result.data);
                } else {
                    console.warn('[Research] renderResearchTab missing – applying fallback renderer');
                    // Fallback mapping to legacy per-tab loaders if available
                    switch(tabName) {
                        case 'documents':
                            this.renderTeachingDocuments ? this.renderTeachingDocuments(result.data) : this.loadTeachingDocuments?.();
                            break;
                        case 'profiles':
                            this.renderScientificProfiles ? this.renderScientificProfiles(result.data) : this.loadScientificProfiles?.();
                            break;
                        case 'projects':
                            this.renderResearchProjects ? this.renderResearchProjects(result.data) : this.loadResearchProjects?.();
                            break;
                        case 'publications':
                            this.renderScientificPublications ? this.renderScientificPublications(result.data) : this.loadScientificPublications?.();
                            break;
                        default:
                            console.error('[Research] No suitable renderer found for tab', tabName);
                    }
                }
            } else {
                throw new Error(result.error || 'Failed to load data');
            }
        } catch (error) {
            console.error('[Research] Error loading data:', error);
            container.innerHTML = `<div style="text-align:center;padding:20px;color:#ef4444;">Lỗi tải dữ liệu: ${error.message}</div>`;
        } finally {
            this.isLoading = false;
        }
    }

    renderResearchTab(tabName, data) {
        const container = document.getElementById(`research-${tabName}`);
        if (!container) return;

        switch(tabName) {
            case 'documents':
                this.renderTeachingDocuments(data);
                break;
            case 'profiles':
                this.renderScientificProfiles(data);
                break;
            case 'projects':
                this.renderResearchProjects(data);
                break;
            case 'publications':
                // Use existing local-storage based loader if server returns empty
                if (data && data.length) {
                    // Minimal server-side rendering (reuse publication fields heuristically)
                    container.innerHTML = `
                        <div class="research-toolbar">
                            <div class="search-filters">
                                <input type="text" placeholder="Tìm kiếm bài báo..." id="publicationSearch">
                            </div>
                            <button class="btn btn-primary" onclick="showAddPublicationModal?.()">Thêm bài báo</button>
                        </div>
                        <div class="publications-grid">
                            ${(data||[]).map(pub => `
                                <div class="publication-card">
                                    <div class="publication-header">
                                        <h4>${pub.title || ''}</h4>
                                        <span class="publication-type">${pub.type || ''}</span>
                                    </div>
                                    <p><strong>Tác giả:</strong> ${pub.authors || pub.author || ''}</p>
                                    <p><strong>Tạp chí:</strong> ${pub.journal || ''}</p>
                                    <p><strong>Năm:</strong> ${pub.year || ''}</p>
                                    <div class="publication-actions">
                                        <button class="btn btn-sm btn-primary" onclick="editPublication?.('${pub.id}')">Sửa</button>
                                        <button class="btn btn-sm btn-danger" onclick="deletePublication?.('${pub.id}')">Xóa</button>
                                    </div>
                                </div>
                            `).join('')}
                        </div>`;
                } else {
                    // Fallback to legacy local storage loader
                    this.loadScientificPublications?.();
                }
                break;
            default:
                container.innerHTML = '<div style="text-align:center;padding:20px;color:#6b7280;">Tab không hợp lệ</div>';
        }
    }

    renderTeachingDocuments(documents) {
        const container = document.getElementById('research-documents');
        if (!container) return;

        if (!documents || documents.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📚</div>
                    <h3>Chưa có tài liệu giảng dạy</h3>
                    <p>Nhấn nút "Thêm mới" để thêm tài liệu giảng dạy</p>
                    <button class="btn btn-primary" onclick="showAddTeachingDocumentModal()">Thêm tài liệu</button>
                </div>
            `;
        } else {
            container.innerHTML = `
                <div class="research-toolbar">
                    <div class="search-filters">
                        <input type="text" placeholder="Tìm kiếm tài liệu..." id="documentSearch">
                        <select id="documentTypeFilter">
                            <option value="">Tất cả loại tài liệu</option>
                            <option value="Giáo trình">Giáo trình</option>
                            <option value="Bài giảng">Bài giảng</option>
                            <option value="Tài liệu tham khảo">Tài liệu tham khảo</option>
                            <option value="Khác">Khác</option>
                        </select>
                    </div>
                    <button class="btn btn-primary" onclick="showAddTeachingDocumentModal()">Thêm tài liệu</button>
                </div>
                <div class="table-container">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Tên tài liệu</th>
                                <th>Loại tài liệu</th>
                                <th>Ngày xuất bản</th>
                                <th>Tác giả</th>
                                <th>Ghi chú</th>
                                <th>Thao tác</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${documents.map(doc => `
                                <tr>
                                    <td>${doc.title || ''}</td>
                                    <td>${doc.type || ''}</td>
                                    <td>${doc.publish_date || doc.created_at || ''}</td>
                                    <td>${doc.author || ''}</td>
                                    <td>${doc.notes || ''}</td>
                                    <td>
                                        <button class="btn btn-sm btn-secondary" onclick="viewTeachingDocument('${doc.id}')" title="Xem">👁️</button>
                                        <button class="btn btn-sm btn-primary" onclick="editTeachingDocument('${doc.id}')" title="Sửa">✏️</button>
                                        <button class="btn btn-sm btn-danger" onclick="deleteTeachingDocument('${doc.id}')" title="Xóa">🗑️</button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }
    }

    renderScientificProfiles(profiles) {
        const container = document.getElementById('research-profiles');
        if (!container) return;

        if (!profiles || profiles.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">👨‍🎓</div>
                    <h3>Chưa có lý lịch khoa học</h3>
                    <p>Nhấn nút "Thêm mới" để thêm lý lịch khoa học</p>
                    <button class="btn btn-primary" onclick="showAddScientificProfileModal()">Thêm lý lịch</button>
                </div>
            `;
        } else {
            container.innerHTML = `
                <div class="research-toolbar">
                    <div class="search-filters">
                        <input type="text" placeholder="Tìm kiếm theo tên..." id="profileSearch">
                    </div>
                    <button class="btn btn-primary" onclick="showAddScientificProfileModal()">Thêm lý lịch</button>
                </div>
                <div class="profiles-grid">
                    ${profiles.map(profile => `
                        <div class="profile-card">
                            <div class="profile-header">
                                <h4>${profile.full_name || profile.name || ''}</h4>
                                <p class="profile-title">${profile.degree || ''} - ${profile.major || ''}</p>
                            </div>
                            <div class="profile-info">
                                <p><strong>Đơn vị:</strong> ${profile.department || ''}</p>
                                <p><strong>Số công trình:</strong> ${profile.research_works?.length || 0}</p>
                                <p><strong>Giải thưởng:</strong> ${profile.awards?.length || 0}</p>
                            </div>
                            <div class="profile-actions">
                                <button class="btn btn-sm btn-secondary" onclick="viewScientificProfile('${profile.id}')">Xem chi tiết</button>
                                <button class="btn btn-sm btn-primary" onclick="editScientificProfile('${profile.id}')">Sửa</button>
                                <button class="btn btn-sm btn-danger" onclick="deleteScientificProfile('${profile.id}')">Xóa</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        }
    }

    renderResearchProjects(projects) {
        const container = document.getElementById('research-projects');
        if (!container) return;

        if (!projects || projects.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">🔬</div>
                    <h3>Chưa có đề tài nghiên cứu</h3>
                    <p>Nhấn nút "Thêm mới" để thêm đề tài nghiên cứu</p>
                    <button class="btn btn-primary" onclick="showAddResearchProjectModal()">Thêm đề tài</button>
                </div>
            `;
        } else {
            container.innerHTML = `
                <div class="research-toolbar">
                    <div class="search-filters">
                        <input type="text" placeholder="Tìm kiếm đề tài..." id="projectSearch">
                        <select id="projectStatusFilter">
                            <option value="">Tất cả trạng thái</option>
                            <option value="Đang thực hiện">Đang thực hiện</option>
                            <option value="Hoàn thành">Hoàn thành</option>
                            <option value="Tạm dừng">Tạm dừng</option>
                        </select>
                    </div>
                    <button class="btn btn-primary" onclick="showAddResearchProjectModal()">Thêm đề tài</button>
                </div>
                <div class="projects-grid">
                    ${projects.map(project => `
                        <div class="project-card">
                            <div class="project-header">
                                <h4>${project.title || ''}</h4>
                                <span class="project-status status-${(project.status || '').toLowerCase().replace(' ', '-')}">${project.status || ''}</span>
                            </div>
                            <div class="project-info">
                                <p><strong>Mã đề tài:</strong> ${project.code || ''}</p>
                                <p><strong>Chủ nhiệm:</strong> ${project.leader || ''}</p>
                                <p><strong>Thời gian:</strong> ${project.start_date || ''} - ${project.end_date || ''}</p>
                                <p><strong>Kinh phí:</strong> ${project.budget ? project.budget.toLocaleString() + ' VND' : ''}</p>
                            </div>
                            <div class="project-actions">
                                <button class="btn btn-sm btn-secondary" onclick="viewResearchProject('${project.id}')">Xem chi tiết</button>
                                <button class="btn btn-sm btn-primary" onclick="editResearchProject('${project.id}')">Sửa</button>
                                <button class="btn btn-sm btn-danger" onclick="deleteResearchProject('${project.id}')">Xóa</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        }
    }

    loadTeachingDocuments() {
        const container = document.getElementById('research-documents');
        if (!container) return;

        const research = storage.getResearch();
        const documents = research.documents || [];

        if (documents.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">📚</div>
                    <h3>Chưa có tài liệu giảng dạy</h3>
                    <p>Nhấn nút "Thêm mới" để thêm tài liệu giảng dạy</p>
                    <button class="btn btn-primary" onclick="showAddTeachingDocumentModal()">Thêm tài liệu</button>
                </div>
            `;
        } else {
            container.innerHTML = `
                <div class="research-toolbar">
                    <div class="search-filters">
                        <input type="text" placeholder="Tìm kiếm tài liệu..." id="documentSearch">
                        <select id="documentTypeFilter">
                            <option value="">Tất cả loại tài liệu</option>
                            <option value="Giáo trình">Giáo trình</option>
                            <option value="Bài giảng">Bài giảng</option>
                            <option value="Tài liệu tham khảo">Tài liệu tham khảo</option>
                            <option value="Khác">Khác</option>
                        </select>
                    </div>
                    <button class="btn btn-primary" onclick="showAddTeachingDocumentModal()">Thêm tài liệu</button>
                </div>
                <div class="table-container">
                    <table class="table">
                        <thead>
                            <tr>
                                <th>Tên tài liệu</th>
                                <th>Loại tài liệu</th>
                                <th>Ngày xuất bản</th>
                                <th>Tác giả</th>
                                <th>Ghi chú</th>
                                <th>Thao tác</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${documents.map(doc => `
                                <tr>
                                    <td>${doc.title}</td>
                                    <td>${doc.type}</td>
                                    <td>${formatDate(doc.publishDate)}</td>
                                    <td>${doc.author}</td>
                                    <td>${doc.notes || ''}</td>
                                    <td>
                                        <button class="btn btn-sm btn-secondary" onclick="viewTeachingDocument('${doc.id}')" title="Xem">👁️</button>
                                        <button class="btn btn-sm btn-primary" onclick="editTeachingDocument('${doc.id}')" title="Sửa">✏️</button>
                                        <button class="btn btn-sm btn-danger" onclick="deleteTeachingDocument('${doc.id}')" title="Xóa">🗑️</button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }
    }

    loadScientificProfiles() {
        const container = document.getElementById('research-profiles');
        if (!container) return;

        const research = storage.getResearch();
        const profiles = research.profiles || [];

        if (profiles.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">👨‍🎓</div>
                    <h3>Chưa có lý lịch khoa học</h3>
                    <p>Nhấn nút "Thêm mới" để thêm lý lịch khoa học</p>
                    <button class="btn btn-primary" onclick="showAddScientificProfileModal()">Thêm lý lịch</button>
                </div>
            `;
        } else {
            container.innerHTML = `
                <div class="research-toolbar">
                    <div class="search-filters">
                        <input type="text" placeholder="Tìm kiếm theo tên..." id="profileSearch">
                    </div>
                    <button class="btn btn-primary" onclick="showAddScientificProfileModal()">Thêm lý lịch</button>
                </div>
                <div class="profiles-grid">
                    ${profiles.map(profile => `
                        <div class="profile-card">
                            <div class="profile-header">
                                <h4>${profile.fullName}</h4>
                                <p class="profile-title">${profile.degree} - ${profile.major}</p>
                            </div>
                            <div class="profile-info">
                                <p><strong>Đơn vị:</strong> ${profile.department}</p>
                                <p><strong>Số công trình:</strong> ${profile.researchWorks?.length || 0}</p>
                                <p><strong>Giải thưởng:</strong> ${profile.awards?.length || 0}</p>
                            </div>
                            <div class="profile-actions">
                                <button class="btn btn-sm btn-secondary" onclick="viewScientificProfile('${profile.id}')">Xem chi tiết</button>
                                <button class="btn btn-sm btn-primary" onclick="editScientificProfile('${profile.id}')">Sửa</button>
                                <button class="btn btn-sm btn-danger" onclick="deleteScientificProfile('${profile.id}')">Xóa</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        }
    }

    loadResearchProjects() {
        const container = document.getElementById('research-projects');
        if (!container) return;

        const research = storage.getResearch();
        const projects = research.projects || [];

        if (projects.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">🔬</div>
                    <h3>Chưa có đề tài nghiên cứu</h3>
                    <p>Nhấn nút "Thêm mới" để thêm đề tài nghiên cứu</p>
                    <button class="btn btn-primary" onclick="showAddResearchProjectModal()">Thêm đề tài</button>
                </div>
            `;
        } else {
            container.innerHTML = `
                <div class="research-toolbar">
                    <div class="search-filters">
                        <input type="text" placeholder="Tìm kiếm đề tài..." id="projectSearch">
                        <select id="projectStatusFilter">
                            <option value="">Tất cả trạng thái</option>
                            <option value="Đang thực hiện">Đang thực hiện</option>
                            <option value="Hoàn thành">Hoàn thành</option>
                            <option value="Tạm dừng">Tạm dừng</option>
                        </select>
                    </div>
                    <button class="btn btn-primary" onclick="showAddResearchProjectModal()">Thêm đề tài</button>
                </div>
                <div class="projects-grid">
                    ${projects.map(project => `
                        <div class="project-card">
                            <div class="project-header">
                                <h4>${project.title}</h4>
                                <span class="status-badge status-${project.status}">${project.status}</span>
                            </div>
                            <p><strong>Mã đề tài:</strong> ${project.code}</p>
                            <p><strong>Chủ nhiệm:</strong> ${project.leader}</p>
                            <p><strong>Thời gian:</strong> ${project.startDate} - ${project.endDate}</p>
                            <p><strong>Kinh phí:</strong> ${project.budget}</p>
                            <div class="project-actions">
                                <button class="btn btn-sm btn-primary" onclick="editResearchProject('${project.id}')">Sửa</button>
                                <button class="btn btn-sm btn-danger" onclick="deleteResearchProject('${project.id}')">Xóa</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        }
    }

    loadScientificPublications() {
        const container = document.getElementById('research-publications');
        if (!container) return;

        const research = storage.getResearch();
        const publications = research.publications || [];

        if (publications.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <div class="empty-state-icon">�</div>
                    <h3>Chưa có bài báo khoa học</h3>
                    <p>Nhấn nút "Thêm mới" để thêm bài báo khoa học</p>
                    <button class="btn btn-primary" onclick="showAddPublicationModal()">Thêm bài báo</button>
                </div>
            `;
        } else {
            container.innerHTML = `
                <div class="research-toolbar">
                    <div class="search-filters">
                        <input type="text" placeholder="Tìm kiếm bài báo..." id="publicationSearch">
                        <select id="publicationTypeFilter">
                            <option value="">Tất cả loại</option>
                            <option value="Tạp chí trong nước">Tạp chí trong nước</option>
                            <option value="Tạp chí quốc tế">Tạp chí quốc tế</option>
                            <option value="Hội nghị khoa học">Hội nghị khoa học</option>
                        </select>
                    </div>
                    <button class="btn btn-primary" onclick="showAddPublicationModal()">Thêm bài báo</button>
                </div>
                <div class="publications-grid">
                    ${publications.map(publication => `
                        <div class="publication-card">
                            <div class="publication-header">
                                <h4>${publication.title}</h4>
                                <span class="publication-type">${publication.type}</span>
                            </div>
                            <p><strong>Tác giả:</strong> ${publication.authors}</p>
                            <p><strong>Tạp chí:</strong> ${publication.journal}</p>
                            <p><strong>Năm xuất bản:</strong> ${publication.year}</p>
                            <p><strong>DOI:</strong> ${publication.doi || 'N/A'}</p>
                            <div class="publication-actions">
                                <button class="btn btn-sm btn-primary" onclick="editPublication('${publication.id}')">Sửa</button>
                                <button class="btn btn-sm btn-danger" onclick="deletePublication('${publication.id}')">Xóa</button>
                            </div>
                        </div>
                    `).join('')}
                </div>
            `;
        }
    }

    // Modal and helper functions
}

// Global functions for teaching documents
// Safety shim: ensure prototype has renderResearchTab (in case of partial load overwriting methods)
if (typeof ResearchManager !== 'undefined' && typeof ResearchManager.prototype.renderResearchTab !== 'function') {
    ResearchManager.prototype.renderResearchTab = function(tabName, data){
        console.warn('[Research] Prototype shim renderResearchTab invoked');
        switch(tabName){
            case 'documents':
                this.renderTeachingDocuments ? this.renderTeachingDocuments(data) : this.loadTeachingDocuments?.();
                break;
            case 'profiles':
                this.renderScientificProfiles ? this.renderScientificProfiles(data) : this.loadScientificProfiles?.();
                break;
            case 'projects':
                this.renderResearchProjects ? this.renderResearchProjects(data) : this.loadResearchProjects?.();
                break;
            case 'publications':
                this.renderScientificPublications ? this.renderScientificPublications(data) : this.loadScientificPublications?.();
                break;
            default:
                const c = document.getElementById(`research-${tabName}`);
                if (c) c.innerHTML = '<div style="text-align:center;padding:20px;color:#6b7280;">Tab không hợp lệ</div>';
        }
    };
}
function showAddTeachingDocumentModal() {
    const modalHtml = `
        <div class="modal-overlay" id="teachingDocumentModal">
            <div class="modal">
                <div class="modal-header">
                    <h3>Thêm tài liệu giảng dạy</h3>
                    <button class="modal-close" onclick="closeModal('teachingDocumentModal')">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="teachingDocumentForm">
                        <div class="form-group">
                            <label for="docTitle">Tên tài liệu *</label>
                            <input type="text" id="docTitle" name="title" required>
                        </div>
                        <div class="form-group">
                            <label for="docType">Loại tài liệu *</label>
                            <select id="docType" name="type" required>
                                <option value="">Chọn loại tài liệu</option>
                                <option value="Giáo trình">Giáo trình</option>
                                <option value="Bài giảng">Bài giảng</option>
                                <option value="Tài liệu tham khảo">Tài liệu tham khảo</option>
                                <option value="Khác">Khác</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="docAuthor">Tác giả *</label>
                            <input type="text" id="docAuthor" name="author" required>
                        </div>
                        <div class="form-group">
                            <label for="publishDate">Ngày xuất bản</label>
                            <input type="date" id="publishDate" name="publishDate">
                        </div>
                        <div class="form-group">
                            <label for="docNotes">Ghi chú</label>
                            <textarea id="docNotes" name="notes"></textarea>
                        </div>
                        <div class="form-group">
                            <label for="docFile">File đính kèm</label>
                            <input type="file" id="docFile" name="file" accept=".pdf,.doc,.docx,.ppt,.pptx">
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closeModal('teachingDocumentModal')">Hủy</button>
                    <button class="btn btn-primary" onclick="saveTeachingDocument()">Lưu</button>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('modalContainer').innerHTML = modalHtml;
    addResearchModalStyles();
}

function saveTeachingDocument() {
    const form = document.getElementById('teachingDocumentForm');
    const formData = new FormData(form);
    
    const document = {};
    for (let [key, value] of formData.entries()) {
        document[key] = value;
    }
    
    if (!document.title || !document.type || !document.author) {
        showNotification('Vui lòng nhập đầy đủ thông tin bắt buộc', 'error');
        return;
    }
    
    if (storage.addResearchItem('documents', document)) {
        showNotification('Tài liệu đã được thêm thành công', 'success');
        closeModal('teachingDocumentModal');
        
        if (window.dashboardManager && window.dashboardManager.currentModule === 'research') {
            const researchManager = new ResearchManager();
            researchManager.initialize();
        }
    } else {
        showNotification('Có lỗi xảy ra khi lưu tài liệu', 'error');
    }
}

// Global functions for scientific profiles
function showAddScientificProfileModal() {
    const modalHtml = `
        <div class="modal-overlay" id="scientificProfileModal">
            <div class="modal">
                <div class="modal-header">
                    <h3>Thêm lý lịch khoa học</h3>
                    <button class="modal-close" onclick="closeModal('scientificProfileModal')">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="scientificProfileForm">
                        <div class="form-group">
                            <label for="profileName">Họ và tên *</label>
                            <input type="text" id="profileName" name="fullName" required>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="degree">Học vị *</label>
                                <select id="degree" name="degree" required>
                                    <option value="">Chọn học vị</option>
                                    <option value="Tiến sĩ">Tiến sĩ</option>
                                    <option value="Thạc sĩ">Thạc sĩ</option>
                                    <option value="Cử nhân">Cử nhân</option>
                                    <option value="Khác">Khác</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="major">Chuyên ngành *</label>
                                <input type="text" id="major" name="major" required>
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="department">Đơn vị công tác *</label>
                            <input type="text" id="department" name="department" required>
                        </div>
                        <div class="form-group">
                            <label for="researchFields">Lĩnh vực nghiên cứu</label>
                            <textarea id="researchFields" name="researchFields"></textarea>
                        </div>
                        <div class="form-group">
                            <label for="bio">Tiểu sử ngắn</label>
                            <textarea id="bio" name="bio"></textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closeModal('scientificProfileModal')">Hủy</button>
                    <button class="btn btn-primary" onclick="saveScientificProfile()">Lưu</button>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('modalContainer').innerHTML = modalHtml;
    addResearchModalStyles();
}

function saveScientificProfile() {
    const form = document.getElementById('scientificProfileForm');
    const formData = new FormData(form);
    
    const profile = {};
    for (let [key, value] of formData.entries()) {
        profile[key] = value;
    }
    
    if (!profile.fullName || !profile.degree || !profile.major || !profile.department) {
        showNotification('Vui lòng nhập đầy đủ thông tin bắt buộc', 'error');
        return;
    }
    
    profile.researchWorks = [];
    profile.awards = [];
    
    if (storage.addResearchItem('profiles', profile)) {
        showNotification('Lý lịch khoa học đã được thêm thành công', 'success');
        closeModal('scientificProfileModal');
        
        if (window.dashboardManager && window.dashboardManager.currentModule === 'research') {
            const researchManager = new ResearchManager();
            researchManager.initialize();
        }
    } else {
        showNotification('Có lỗi xảy ra khi lưu lý lịch', 'error');
    }
}

// Global functions for scientific tasks
function showAddScientificTaskModal() {
    const modalHtml = `
        <div class="modal-overlay" id="scientificTaskModal">
            <div class="modal">
                <div class="modal-header">
                    <h3>Thêm nhiệm vụ khoa học</h3>
                    <button class="modal-close" onclick="closeModal('scientificTaskModal')">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="scientificTaskForm">
                        <div class="form-group">
                            <label for="taskTitle">Tên nhiệm vụ *</label>
                            <input type="text" id="taskTitle" name="title" required>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="taskRole">Vai trò *</label>
                                <select id="taskRole" name="role" required>
                                    <option value="">Chọn vai trò</option>
                                    <option value="Chủ nhiệm">Chủ nhiệm</option>
                                    <option value="Thành viên">Thành viên</option>
                                    <option value="Cố vấn">Cố vấn</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="taskLevel">Cấp quản lý *</label>
                                <select id="taskLevel" name="level" required>
                                    <option value="">Chọn cấp</option>
                                    <option value="Cấp trường">Cấp trường</option>
                                    <option value="Cấp bộ">Cấp bộ</option>
                                    <option value="Cấp tỉnh">Cấp tỉnh</option>
                                    <option value="Cấp quốc gia">Cấp quốc gia</option>
                                </select>
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="startDate">Ngày bắt đầu *</label>
                                <input type="date" id="startDate" name="startDate" required>
                            </div>
                            <div class="form-group">
                                <label for="endDate">Ngày kết thúc *</label>
                                <input type="date" id="endDate" name="endDate" required>
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="taskStatus">Trạng thái</label>
                            <select id="taskStatus" name="status">
                                <option value="planning">Đang lập kế hoạch</option>
                                <option value="executing">Đang thực hiện</option>
                                <option value="completed">Hoàn thành</option>
                                <option value="paused">Tạm dừng</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="progress">Tiến độ (%)</label>
                            <input type="number" id="progress" name="progress" min="0" max="100" value="0">
                        </div>
                        <div class="form-group">
                            <label for="description">Mô tả</label>
                            <textarea id="description" name="description"></textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closeModal('scientificTaskModal')">Hủy</button>
                    <button class="btn btn-primary" onclick="saveScientificTask()">Lưu</button>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('modalContainer').innerHTML = modalHtml;
    addResearchModalStyles();
}

function saveScientificTask() {
    const form = document.getElementById('scientificTaskForm');
    const formData = new FormData(form);
    
    const task = {};
    for (let [key, value] of formData.entries()) {
        task[key] = value;
    }
    
    if (!task.title || !task.role || !task.level || !task.startDate || !task.endDate) {
        showNotification('Vui lòng nhập đầy đủ thông tin bắt buộc', 'error');
        return;
    }
    
    task.status = task.status || 'planning';
    task.progress = parseInt(task.progress) || 0;
    
    if (storage.addResearchItem('tasks', task)) {
        showNotification('Nhiệm vụ khoa học đã được thêm thành công', 'success');
        closeModal('scientificTaskModal');
        
        if (window.dashboardManager && window.dashboardManager.currentModule === 'research') {
            const researchManager = new ResearchManager();
            researchManager.initialize();
        }
    } else {
        showNotification('Có lỗi xảy ra khi lưu nhiệm vụ', 'error');
    }
}

// View/Edit/Delete functions
function viewTeachingDocument(id) {
    const documents = storage.getResearchItems('documents');
    const document = documents.find(d => d.id === id);
    
    if (!document) {
        showNotification('Không tìm thấy tài liệu', 'error');
        return;
    }
    
    const modalHtml = `
        <div class="modal-overlay" id="viewDocumentModal">
            <div class="modal">
                <div class="modal-header">
                    <h3>Chi tiết tài liệu</h3>
                    <button class="modal-close" onclick="closeModal('viewDocumentModal')">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="detail-view">
                        <div class="detail-item">
                            <label>Tên tài liệu:</label>
                            <span>${document.title}</span>
                        </div>
                        <div class="detail-item">
                            <label>Loại tài liệu:</label>
                            <span>${document.type}</span>
                        </div>
                        <div class="detail-item">
                            <label>Tác giả:</label>
                            <span>${document.author}</span>
                        </div>
                        <div class="detail-item">
                            <label>Ngày xuất bản:</label>
                            <span>${document.publishDate ? new Date(document.publishDate).toLocaleDateString('vi-VN') : 'Chưa có'}</span>
                        </div>
                        <div class="detail-item">
                            <label>Ghi chú:</label>
                            <span>${document.notes || 'Không có ghi chú'}</span>
                        </div>
                        <div class="detail-item">
                            <label>Ngày tạo:</label>
                            <span>${new Date(document.createdAt).toLocaleDateString('vi-VN')}</span>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closeModal('viewDocumentModal')">Đóng</button>
                    <button class="btn btn-primary" onclick="closeModal('viewDocumentModal'); editTeachingDocument('${id}')">Chỉnh sửa</button>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('modalContainer').innerHTML = modalHtml;
    addDetailModalStyles();
}

function editTeachingDocument(id) {
    const documents = storage.getResearchItems('documents');
    const document = documents.find(d => d.id === id);
    
    if (!document) {
        showNotification('Không tìm thấy tài liệu', 'error');
        return;
    }
    
    const modalHtml = `
        <div class="modal-overlay" id="editDocumentModal">
            <div class="modal">
                <div class="modal-header">
                    <h3>Chỉnh sửa tài liệu</h3>
                    <button class="modal-close" onclick="closeModal('editDocumentModal')">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="editDocumentForm">
                        <div class="form-group">
                            <label for="editDocTitle">Tên tài liệu *</label>
                            <input type="text" id="editDocTitle" name="title" value="${document.title}" required>
                        </div>
                        <div class="form-group">
                            <label for="editDocType">Loại tài liệu *</label>
                            <select id="editDocType" name="type" required>
                                <option value="Giáo trình" ${document.type === 'Giáo trình' ? 'selected' : ''}>Giáo trình</option>
                                <option value="Bài giảng" ${document.type === 'Bài giảng' ? 'selected' : ''}>Bài giảng</option>
                                <option value="Tài liệu tham khảo" ${document.type === 'Tài liệu tham khảo' ? 'selected' : ''}>Tài liệu tham khảo</option>
                                <option value="Khác" ${document.type === 'Khác' ? 'selected' : ''}>Khác</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="editDocAuthor">Tác giả *</label>
                            <input type="text" id="editDocAuthor" name="author" value="${document.author}" required>
                        </div>
                        <div class="form-group">
                            <label for="editPublishDate">Ngày xuất bản</label>
                            <input type="date" id="editPublishDate" name="publishDate" value="${document.publishDate || ''}">
                        </div>
                        <div class="form-group">
                            <label for="editDocNotes">Ghi chú</label>
                            <textarea id="editDocNotes" name="notes">${document.notes || ''}</textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closeModal('editDocumentModal')">Hủy</button>
                    <button class="btn btn-primary" onclick="updateTeachingDocument('${id}')">Cập nhật</button>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('modalContainer').innerHTML = modalHtml;
    addResearchModalStyles();
}

function updateTeachingDocument(id) {
    const form = document.getElementById('editDocumentForm');
    const formData = new FormData(form);
    
    const updatedData = {};
    for (let [key, value] of formData.entries()) {
        updatedData[key] = value;
    }
    
    if (!updatedData.title || !updatedData.type || !updatedData.author) {
        showNotification('Vui lòng nhập đầy đủ thông tin bắt buộc', 'error');
        return;
    }
    
    if (storage.updateResearchItem('documents', id, updatedData)) {
        showNotification('Tài liệu đã được cập nhật thành công', 'success');
        closeModal('editDocumentModal');
        
        if (window.dashboardManager && window.dashboardManager.currentModule === 'research') {
            const researchManager = new ResearchManager();
            researchManager.initialize();
        }
    } else {
        showNotification('Có lỗi xảy ra khi cập nhật tài liệu', 'error');
    }
}

function deleteTeachingDocument(id) {
    if (confirm('Bạn có chắc chắn muốn xóa tài liệu này? Hành động này không thể hoàn tác.')) {
        if (storage.deleteResearchItem('documents', id)) {
            showNotification('Tài liệu đã được xóa thành công', 'success');
            
            if (window.dashboardManager && window.dashboardManager.currentModule === 'research') {
                const researchManager = new ResearchManager();
                researchManager.initialize();
            }
        } else {
            showNotification('Có lỗi xảy ra khi xóa tài liệu', 'error');
        }
    }
}

function viewScientificProfile(id) {
    const profiles = storage.getResearchItems('profiles');
    const profile = profiles.find(p => p.id === id);
    
    if (!profile) {
        showNotification('Không tìm thấy lý lịch', 'error');
        return;
    }
    
    const modalHtml = `
        <div class="modal-overlay" id="viewProfileModal">
            <div class="modal">
                <div class="modal-header">
                    <h3>Chi tiết lý lịch khoa học</h3>
                    <button class="modal-close" onclick="closeModal('viewProfileModal')">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="detail-view">
                        <div class="detail-item">
                            <label>Họ và tên:</label>
                            <span>${profile.fullName}</span>
                        </div>
                        <div class="detail-item">
                            <label>Học vị:</label>
                            <span>${profile.degree}</span>
                        </div>
                        <div class="detail-item">
                            <label>Chuyên ngành:</label>
                            <span>${profile.major}</span>
                        </div>
                        <div class="detail-item">
                            <label>Đơn vị công tác:</label>
                            <span>${profile.department}</span>
                        </div>
                        <div class="detail-item">
                            <label>Lĩnh vực nghiên cứu:</label>
                            <span>${profile.researchFields || 'Chưa có thông tin'}</span>
                        </div>
                        <div class="detail-item">
                            <label>Tiểu sử:</label>
                            <span>${profile.bio || 'Chưa có thông tin'}</span>
                        </div>
                        <div class="detail-item">
                            <label>Số công trình:</label>
                            <span>${(profile.researchWorks && profile.researchWorks.length) || 0}</span>
                        </div>
                        <div class="detail-item">
                            <label>Giải thưởng:</label>
                            <span>${(profile.awards && profile.awards.length) || 0}</span>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closeModal('viewProfileModal')">Đóng</button>
                    <button class="btn btn-primary" onclick="closeModal('viewProfileModal'); editScientificProfile('${id}')">Chỉnh sửa</button>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('modalContainer').innerHTML = modalHtml;
    addDetailModalStyles();
}

function editScientificProfile(id) {
    const profiles = storage.getResearchItems('profiles');
    const profile = profiles.find(p => p.id === id);
    
    if (!profile) {
        showNotification('Không tìm thấy lý lịch', 'error');
        return;
    }
    
    const modalHtml = `
        <div class="modal-overlay" id="editProfileModal">
            <div class="modal">
                <div class="modal-header">
                    <h3>Chỉnh sửa lý lịch khoa học</h3>
                    <button class="modal-close" onclick="closeModal('editProfileModal')">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="editProfileForm">
                        <div class="form-group">
                            <label for="editProfileName">Họ và tên *</label>
                            <input type="text" id="editProfileName" name="fullName" value="${profile.fullName}" required>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="editDegree">Học vị *</label>
                                <select id="editDegree" name="degree" required>
                                    <option value="Tiến sĩ" ${profile.degree === 'Tiến sĩ' ? 'selected' : ''}>Tiến sĩ</option>
                                    <option value="Thạc sĩ" ${profile.degree === 'Thạc sĩ' ? 'selected' : ''}>Thạc sĩ</option>
                                    <option value="Cử nhân" ${profile.degree === 'Cử nhân' ? 'selected' : ''}>Cử nhân</option>
                                    <option value="Khác" ${profile.degree === 'Khác' ? 'selected' : ''}>Khác</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="editMajor">Chuyên ngành *</label>
                                <input type="text" id="editMajor" name="major" value="${profile.major}" required>
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="editDepartment">Đơn vị công tác *</label>
                            <input type="text" id="editDepartment" name="department" value="${profile.department}" required>
                        </div>
                        <div class="form-group">
                            <label for="editResearchFields">Lĩnh vực nghiên cứu</label>
                            <textarea id="editResearchFields" name="researchFields">${profile.researchFields || ''}</textarea>
                        </div>
                        <div class="form-group">
                            <label for="editBio">Tiểu sử ngắn</label>
                            <textarea id="editBio" name="bio">${profile.bio || ''}</textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closeModal('editProfileModal')">Hủy</button>
                    <button class="btn btn-primary" onclick="updateScientificProfile('${id}')">Cập nhật</button>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('modalContainer').innerHTML = modalHtml;
    addResearchModalStyles();
}

function updateScientificProfile(id) {
    const form = document.getElementById('editProfileForm');
    const formData = new FormData(form);
    
    const updatedData = {};
    for (let [key, value] of formData.entries()) {
        updatedData[key] = value;
    }
    
    if (!updatedData.fullName || !updatedData.degree || !updatedData.major || !updatedData.department) {
        showNotification('Vui lòng nhập đầy đủ thông tin bắt buộc', 'error');
        return;
    }
    
    if (storage.updateResearchItem('profiles', id, updatedData)) {
        showNotification('Lý lịch khoa học đã được cập nhật thành công', 'success');
        closeModal('editProfileModal');
        
        if (window.dashboardManager && window.dashboardManager.currentModule === 'research') {
            const researchManager = new ResearchManager();
            researchManager.initialize();
        }
    } else {
        showNotification('Có lỗi xảy ra khi cập nhật lý lịch', 'error');
    }
}

function deleteScientificProfile(id) {
    if (confirm('Bạn có chắc chắn muốn xóa lý lịch này? Hành động này không thể hoàn tác.')) {
        if (storage.deleteResearchItem('profiles', id)) {
            showNotification('Lý lịch đã được xóa thành công', 'success');
            
            if (window.dashboardManager && window.dashboardManager.currentModule === 'research') {
                const researchManager = new ResearchManager();
                researchManager.initialize();
            }
        } else {
            showNotification('Có lỗi xảy ra khi xóa lý lịch', 'error');
        }
    }
}

function viewScientificTask(id) {
    const tasks = storage.getResearchItems('tasks');
    const task = tasks.find(t => t.id === id);
    
    if (!task) {
        showNotification('Không tìm thấy nhiệm vụ', 'error');
        return;
    }
    
    const getTaskStatusText = (status) => {
        switch(status) {
            case 'completed': return 'Hoàn thành';
            case 'executing': return 'Đang thực hiện';
            case 'planning': return 'Đang lập kế hoạch';
            case 'paused': return 'Tạm dừng';
            default: return 'Chưa xác định';
        }
    };
    
    const modalHtml = `
        <div class="modal-overlay" id="viewTaskModal">
            <div class="modal">
                <div class="modal-header">
                    <h3>Chi tiết nhiệm vụ khoa học</h3>
                    <button class="modal-close" onclick="closeModal('viewTaskModal')">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="detail-view">
                        <div class="detail-item">
                            <label>Tên nhiệm vụ:</label>
                            <span>${task.title}</span>
                        </div>
                        <div class="detail-item">
                            <label>Vai trò:</label>
                            <span>${task.role}</span>
                        </div>
                        <div class="detail-item">
                            <label>Cấp quản lý:</label>
                            <span>${task.level}</span>
                        </div>
                        <div class="detail-item">
                            <label>Ngày bắt đầu:</label>
                            <span>${new Date(task.startDate).toLocaleDateString('vi-VN')}</span>
                        </div>
                        <div class="detail-item">
                            <label>Ngày kết thúc:</label>
                            <span>${new Date(task.endDate).toLocaleDateString('vi-VN')}</span>
                        </div>
                        <div class="detail-item">
                            <label>Trạng thái:</label>
                            <span class="status-badge status-${task.status}">${getTaskStatusText(task.status)}</span>
                        </div>
                        <div class="detail-item">
                            <label>Tiến độ:</label>
                            <span>${task.progress}%</span>
                        </div>
                        <div class="detail-item">
                            <label>Mô tả:</label>
                            <span>${task.description || 'Không có mô tả'}</span>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closeModal('viewTaskModal')">Đóng</button>
                    <button class="btn btn-primary" onclick="closeModal('viewTaskModal'); editScientificTask('${id}')">Chỉnh sửa</button>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('modalContainer').innerHTML = modalHtml;
    addDetailModalStyles();
}

function editScientificTask(id) {
    const tasks = storage.getResearchItems('tasks');
    const task = tasks.find(t => t.id === id);
    
    if (!task) {
        showNotification('Không tìm thấy nhiệm vụ', 'error');
        return;
    }
    
    const modalHtml = `
        <div class="modal-overlay" id="editTaskModal">
            <div class="modal">
                <div class="modal-header">
                    <h3>Chỉnh sửa nhiệm vụ khoa học</h3>
                    <button class="modal-close" onclick="closeModal('editTaskModal')">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="editTaskForm">
                        <div class="form-group">
                            <label for="editTaskTitle">Tên nhiệm vụ *</label>
                            <input type="text" id="editTaskTitle" name="title" value="${task.title}" required>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="editTaskRole">Vai trò *</label>
                                <select id="editTaskRole" name="role" required>
                                    <option value="Chủ nhiệm" ${task.role === 'Chủ nhiệm' ? 'selected' : ''}>Chủ nhiệm</option>
                                    <option value="Thành viên" ${task.role === 'Thành viên' ? 'selected' : ''}>Thành viên</option>
                                    <option value="Cố vấn" ${task.role === 'Cố vấn' ? 'selected' : ''}>Cố vấn</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="editTaskLevel">Cấp quản lý *</label>
                                <select id="editTaskLevel" name="level" required>
                                    <option value="Cấp trường" ${task.level === 'Cấp trường' ? 'selected' : ''}>Cấp trường</option>
                                    <option value="Cấp bộ" ${task.level === 'Cấp bộ' ? 'selected' : ''}>Cấp bộ</option>
                                    <option value="Cấp tỉnh" ${task.level === 'Cấp tỉnh' ? 'selected' : ''}>Cấp tỉnh</option>
                                    <option value="Cấp quốc gia" ${task.level === 'Cấp quốc gia' ? 'selected' : ''}>Cấp quốc gia</option>
                                </select>
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="editStartDate">Ngày bắt đầu *</label>
                                <input type="date" id="editStartDate" name="startDate" value="${task.startDate}" required>
                            </div>
                            <div class="form-group">
                                <label for="editEndDate">Ngày kết thúc *</label>
                                <input type="date" id="editEndDate" name="endDate" value="${task.endDate}" required>
                            </div>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="editTaskStatus">Trạng thái</label>
                                <select id="editTaskStatus" name="status">
                                    <option value="planning" ${task.status === 'planning' ? 'selected' : ''}>Đang lập kế hoạch</option>
                                    <option value="executing" ${task.status === 'executing' ? 'selected' : ''}>Đang thực hiện</option>
                                    <option value="completed" ${task.status === 'completed' ? 'selected' : ''}>Hoàn thành</option>
                                    <option value="paused" ${task.status === 'paused' ? 'selected' : ''}>Tạm dừng</option>
                                </select>
                            </div>
                            <div class="form-group">
                                <label for="editProgress">Tiến độ (%)</label>
                                <input type="number" id="editProgress" name="progress" min="0" max="100" value="${task.progress}">
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="editDescription">Mô tả</label>
                            <textarea id="editDescription" name="description">${task.description || ''}</textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closeModal('editTaskModal')">Hủy</button>
                    <button class="btn btn-primary" onclick="updateScientificTask('${id}')">Cập nhật</button>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('modalContainer').innerHTML = modalHtml;
    addResearchModalStyles();
}

function updateScientificTask(id) {
    const form = document.getElementById('editTaskForm');
    const formData = new FormData(form);
    
    const updatedData = {};
    for (let [key, value] of formData.entries()) {
        updatedData[key] = value;
    }
    
    if (!updatedData.title || !updatedData.role || !updatedData.level || !updatedData.startDate || !updatedData.endDate) {
        showNotification('Vui lòng nhập đầy đủ thông tin bắt buộc', 'error');
        return;
    }
    
    updatedData.progress = parseInt(updatedData.progress) || 0;
    
    if (storage.updateResearchItem('tasks', id, updatedData)) {
        showNotification('Nhiệm vụ khoa học đã được cập nhật thành công', 'success');
        closeModal('editTaskModal');
        
        if (window.dashboardManager && window.dashboardManager.currentModule === 'research') {
            const researchManager = new ResearchManager();
            researchManager.initialize();
        }
    } else {
        showNotification('Có lỗi xảy ra khi cập nhật nhiệm vụ', 'error');
    }
}

function deleteScientificTask(id) {
    if (confirm('Bạn có chắc chắn muốn xóa nhiệm vụ này? Hành động này không thể hoàn tác.')) {
        if (storage.deleteResearchItem('tasks', id)) {
            showNotification('Nhiệm vụ đã được xóa thành công', 'success');
            
            if (window.dashboardManager && window.dashboardManager.currentModule === 'research') {
                const researchManager = new ResearchManager();
                researchManager.initialize();
            }
        } else {
            showNotification('Có lỗi xảy ra khi xóa nhiệm vụ', 'error');
        }
    }
}

// Utility functions
function closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
        modal.remove();
    }
}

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

// Add styles for research module
function addResearchModalStyles() {
    if (!document.getElementById('research-modal-styles')) {
        const style = document.createElement('style');
        style.id = 'research-modal-styles';
        style.textContent = `
            .research-toolbar {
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
            
            .profiles-grid {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
                gap: 20px;
                margin-top: 20px;
            }
            
            .profile-card {
                background: white;
                border-radius: 8px;
                padding: 20px;
                box-shadow: var(--shadow);
                transition: transform 0.2s ease;
            }
            
            .profile-card:hover {
                transform: translateY(-2px);
            }
            
            .profile-header h4 {
                margin: 0 0 5px 0;
                color: var(--primary-color);
            }
            
            .profile-title {
                color: var(--text-light);
                margin: 0 0 15px 0;
                font-style: italic;
            }
            
            .profile-info p {
                margin: 8px 0;
                font-size: 0.9rem;
            }
            
            .profile-actions {
                margin-top: 15px;
                display: flex;
                gap: 5px;
                flex-wrap: wrap;
            }
            
            .progress-bar {
                width: 100px;
                height: 8px;
                background: #e5e7eb;
                border-radius: 4px;
                overflow: hidden;
                display: inline-block;
                margin-right: 10px;
            }
            
            .progress-fill {
                height: 100%;
                background: var(--success-color);
                transition: width 0.3s ease;
            }
            
            .progress-text {
                font-size: 0.8rem;
                color: var(--text-light);
            }
            
            .form-row {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 15px;
            }
            
            .detail-view {
                display: flex;
                flex-direction: column;
                gap: 15px;
            }
            
            .detail-item {
                display: flex;
                flex-direction: column;
                gap: 5px;
            }
            
            .detail-item label {
                font-weight: 600;
                color: var(--primary-color);
                font-size: 0.9rem;
            }
            
            .detail-item span {
                color: var(--text-color);
                padding: 8px 12px;
                background: var(--bg-color);
                border-radius: 4px;
                border: 1px solid var(--border-color);
            }
            
            .status-badge {
                display: inline-block;
                padding: 4px 8px;
                border-radius: 4px;
                font-size: 0.8rem;
                font-weight: 500;
                text-transform: uppercase;
            }
            
            .status-completed { background: #dcfce7; color: #15803d; }
            .status-executing { background: #dbeafe; color: #1d4ed8; }
            .status-planning { background: #fef3c7; color: #d97706; }
            .status-paused { background: #fee2e2; color: #dc2626; }
            
            @media (max-width: 768px) {
                .research-toolbar {
                    flex-direction: column;
                    align-items: stretch;
                }
                
                .profiles-grid {
                    grid-template-columns: 1fr;
                }
                
                .form-row {
                    grid-template-columns: 1fr;
                }
                
                .profile-actions {
                    justify-content: center;
                }
                
                .detail-item {
                    flex-direction: column;
                }
            }
        `;
        document.head.appendChild(style);
    }
}

function addDetailModalStyles() {
    if (!document.getElementById('detail-modal-styles')) {
        const style = document.createElement('style');
        style.id = 'detail-modal-styles';
        style.textContent = `
            .detail-view {
                max-height: 400px;
                overflow-y: auto;
                padding: 10px 0;
            }
            
            .detail-item {
                display: grid;
                grid-template-columns: 150px 1fr;
                gap: 15px;
                align-items: start;
                margin-bottom: 15px;
                padding-bottom: 15px;
                border-bottom: 1px solid var(--border-color);
            }
            
            .detail-item:last-child {
                border-bottom: none;
                margin-bottom: 0;
                padding-bottom: 0;
            }
            
            .detail-item label {
                font-weight: 600;
                color: var(--primary-color);
                font-size: 0.9rem;
            }
            
            .detail-item span {
                color: var(--text-color);
                word-wrap: break-word;
                line-height: 1.4;
            }
            
            @media (max-width: 768px) {
                .detail-item {
                    grid-template-columns: 1fr;
                    gap: 5px;
                }
            }
        `;
        document.head.appendChild(style);
    }
}

window.ResearchManager = ResearchManager;

// Global functions for research projects
function showAddResearchProjectModal() {
    const modalHtml = `
        <div class="modal-overlay" id="researchProjectModal">
            <div class="modal">
                <div class="modal-header">
                    <h3>Thêm đề tài nghiên cứu</h3>
                    <button class="modal-close" onclick="closeModal('researchProjectModal')">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="researchProjectForm">
                        <div class="form-group">
                            <label for="projectTitle">Tên đề tài *</label>
                            <input type="text" id="projectTitle" name="title" required>
                        </div>
                        <div class="form-group">
                            <label for="projectCode">Mã đề tài *</label>
                            <input type="text" id="projectCode" name="code" required>
                        </div>
                        <div class="form-group">
                            <label for="projectLeader">Chủ nhiệm đề tài *</label>
                            <input type="text" id="projectLeader" name="leader" required>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="startDate">Ngày bắt đầu</label>
                                <input type="date" id="startDate" name="startDate">
                            </div>
                            <div class="form-group">
                                <label for="endDate">Ngày kết thúc</label>
                                <input type="date" id="endDate" name="endDate">
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="projectBudget">Kinh phí (VND)</label>
                            <input type="number" id="projectBudget" name="budget" min="0">
                        </div>
                        <div class="form-group">
                            <label for="projectStatus">Trạng thái</label>
                            <select id="projectStatus" name="status">
                                <option value="Đang thực hiện">Đang thực hiện</option>
                                <option value="Hoàn thành">Hoàn thành</option>
                                <option value="Tạm dừng">Tạm dừng</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="projectDescription">Mô tả</label>
                            <textarea id="projectDescription" name="description" rows="3"></textarea>
                        </div>
                        <div class="form-group">
                            <label for="projectFile">File đính kèm</label>
                            <input type="file" id="projectFile" name="file" accept=".pdf,.doc,.docx">
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closeModal('researchProjectModal')">Hủy</button>
                    <button class="btn btn-primary" onclick="saveResearchProject()">Lưu</button>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('modalContainer').innerHTML = modalHtml;
    addResearchModalStyles();
}

function saveResearchProject() {
    const form = document.getElementById('researchProjectForm');
    const formData = new FormData(form);
    
    const project = {};
    for (let [key, value] of formData.entries()) {
        project[key] = value;
    }
    
    if (!project.title || !project.code || !project.leader) {
        showNotification('Vui lòng nhập đầy đủ thông tin bắt buộc', 'error');
        return;
    }
    
    if (storage.addResearchItem('projects', project)) {
        showNotification('Đề tài đã được thêm thành công', 'success');
        closeModal('researchProjectModal');
        
        if (window.dashboardManager && window.dashboardManager.currentModule === 'research') {
            const researchManager = new ResearchManager();
            researchManager.initialize();
        }
    } else {
        showNotification('Có lỗi xảy ra khi lưu đề tài', 'error');
    }
}

function viewResearchProject(id) {
    const projects = storage.getResearch().projects || [];
    const project = projects.find(p => p.id === id);
    
    if (!project) {
        showNotification('Không tìm thấy đề tài', 'error');
        return;
    }
    
    const modalHtml = `
        <div class="modal-overlay" id="viewProjectModal">
            <div class="modal">
                <div class="modal-header">
                    <h3>Chi tiết đề tài nghiên cứu</h3>
                    <button class="modal-close" onclick="closeModal('viewProjectModal')">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="detail-grid">
                        <div class="detail-item">
                            <strong>Tên đề tài:</strong> ${project.title || ''}
                        </div>
                        <div class="detail-item">
                            <strong>Mã đề tài:</strong> ${project.code || ''}
                        </div>
                        <div class="detail-item">
                            <strong>Chủ nhiệm:</strong> ${project.leader || ''}
                        </div>
                        <div class="detail-item">
                            <strong>Thời gian:</strong> ${project.startDate || ''} - ${project.endDate || ''}
                        </div>
                        <div class="detail-item">
                            <strong>Kinh phí:</strong> ${project.budget ? project.budget.toLocaleString() + ' VND' : ''}
                        </div>
                        <div class="detail-item">
                            <strong>Trạng thái:</strong> ${project.status || ''}
                        </div>
                        <div class="detail-item full-width">
                            <strong>Mô tả:</strong> ${project.description || ''}
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closeModal('viewProjectModal')">Đóng</button>
                    <button class="btn btn-primary" onclick="closeModal('viewProjectModal'); editResearchProject('${id}')">Chỉnh sửa</button>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('modalContainer').innerHTML = modalHtml;
    addResearchModalStyles();
}

function editResearchProject(id) {
    const projects = storage.getResearch().projects || [];
    const project = projects.find(p => p.id === id);
    
    if (!project) {
        showNotification('Không tìm thấy đề tài', 'error');
        return;
    }
    
    const modalHtml = `
        <div class="modal-overlay" id="editProjectModal">
            <div class="modal">
                <div class="modal-header">
                    <h3>Chỉnh sửa đề tài nghiên cứu</h3>
                    <button class="modal-close" onclick="closeModal('editProjectModal')">&times;</button>
                </div>
                <div class="modal-body">
                    <form id="editProjectForm">
                        <input type="hidden" name="id" value="${project.id}">
                        <div class="form-group">
                            <label for="editProjectTitle">Tên đề tài *</label>
                            <input type="text" id="editProjectTitle" name="title" value="${project.title || ''}" required>
                        </div>
                        <div class="form-group">
                            <label for="editProjectCode">Mã đề tài *</label>
                            <input type="text" id="editProjectCode" name="code" value="${project.code || ''}" required>
                        </div>
                        <div class="form-group">
                            <label for="editProjectLeader">Chủ nhiệm đề tài *</label>
                            <input type="text" id="editProjectLeader" name="leader" value="${project.leader || ''}" required>
                        </div>
                        <div class="form-row">
                            <div class="form-group">
                                <label for="editStartDate">Ngày bắt đầu</label>
                                <input type="date" id="editStartDate" name="startDate" value="${project.startDate || ''}">
                            </div>
                            <div class="form-group">
                                <label for="editEndDate">Ngày kết thúc</label>
                                <input type="date" id="editEndDate" name="endDate" value="${project.endDate || ''}">
                            </div>
                        </div>
                        <div class="form-group">
                            <label for="editProjectBudget">Kinh phí (VND)</label>
                            <input type="number" id="editProjectBudget" name="budget" value="${project.budget || ''}" min="0">
                        </div>
                        <div class="form-group">
                            <label for="editProjectStatus">Trạng thái</label>
                            <select id="editProjectStatus" name="status">
                                <option value="Đang thực hiện" ${project.status === 'Đang thực hiện' ? 'selected' : ''}>Đang thực hiện</option>
                                <option value="Hoàn thành" ${project.status === 'Hoàn thành' ? 'selected' : ''}>Hoàn thành</option>
                                <option value="Tạm dừng" ${project.status === 'Tạm dừng' ? 'selected' : ''}>Tạm dừng</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="editProjectDescription">Mô tả</label>
                            <textarea id="editProjectDescription" name="description" rows="3">${project.description || ''}</textarea>
                        </div>
                    </form>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" onclick="closeModal('editProjectModal')">Hủy</button>
                    <button class="btn btn-primary" onclick="updateResearchProject()">Cập nhật</button>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('modalContainer').innerHTML = modalHtml;
    addResearchModalStyles();
}

function updateResearchProject() {
    const form = document.getElementById('editProjectForm');
    const formData = new FormData(form);
    
    const project = {};
    for (let [key, value] of formData.entries()) {
        project[key] = value;
    }
    
    if (!project.title || !project.code || !project.leader) {
        showNotification('Vui lòng nhập đầy đủ thông tin bắt buộc', 'error');
        return;
    }
    
    if (storage.updateResearchItem('projects', project.id, project)) {
        showNotification('Đề tài đã được cập nhật thành công', 'success');
        closeModal('editProjectModal');
        
        if (window.dashboardManager && window.dashboardManager.currentModule === 'research') {
            const researchManager = new ResearchManager();
            researchManager.initialize();
        }
    } else {
        showNotification('Có lỗi xảy ra khi cập nhật đề tài', 'error');
    }
}

function deleteResearchProject(id) {
    if (confirm('Bạn có chắc muốn xóa đề tài này?')) {
        if (storage.deleteResearchItem('projects', id)) {
            showNotification('Đề tài đã được xóa thành công', 'success');
            
            if (window.dashboardManager && window.dashboardManager.currentModule === 'research') {
                const researchManager = new ResearchManager();
                researchManager.initialize();
            }
        } else {
            showNotification('Có lỗi xảy ra khi xóa đề tài', 'error');
        }
    }
}
} else {
    console.log('[Research] ResearchManager already defined, skipping redefinition');
}
