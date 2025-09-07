/**
 * Enhanced Storage Manager for Offline Application
 * Khoa An ninh điều tra - Quản lý công việc
 */

if (typeof StorageManager === 'undefined') {
class StorageManager {
    constructor() {
        this.prefix = 'khoa_anninh_';
        this.currentUser = null;
        this.isDebug = false;
        
        this.init();
    }

    init() {
        this.checkStorageAvailability();
        this.setupStorageQuota();
        this.clearCorruptedData(); // Clear any corrupted data first
        this.loadCurrentUser();
        this.initializeDefaultData();
    // IndexedDB bootstrap (non-blocking)
    try { if (window.Database && typeof window.Database.bootstrap === 'function') { window.Database.bootstrap(this); } } catch (e) { console.warn('DB bootstrap failed', e); }
    }

    checkStorageAvailability() {
        try {
            const test = 'storage_test';
            localStorage.setItem(test, test);
            localStorage.removeItem(test);
            return true;
        } catch (e) {
            console.error('Local storage is not available:', e);
            return false;
        }
    }

    setupStorageQuota() {
        if ('storage' in navigator && 'estimate' in navigator.storage) {
            navigator.storage.estimate().then(estimate => {
                if (this.isDebug) {
                    console.log('Storage quota:', estimate.quota);
                    console.log('Storage usage:', estimate.usage);
                }
            });
        }
    }

    setData(key, data) {
        try {
            const serializedData = JSON.stringify(data);
            localStorage.setItem(this.prefix + key, serializedData);
            return true;
        } catch (error) {
            console.error('Error saving data:', error);
            this.handleStorageError(error);
            return false;
        }
    }

    getData(key, defaultValue = null) {
        try {
            const data = localStorage.getItem(this.prefix + key);
            if (!data) return defaultValue;
            
            const parsed = JSON.parse(data);
            
            // Nếu defaultValue là array nhưng parsed data không phải array, trả về defaultValue
            if (Array.isArray(defaultValue) && !Array.isArray(parsed)) {
                console.warn(`Data for key '${key}' is not an array, returning default value`);
                return defaultValue;
            }
            
            return parsed;
        } catch (error) {
            console.error('Error reading data:', error);
            return defaultValue;
        }
    }

    removeData(key) {
        try {
            localStorage.removeItem(this.prefix + key);
            return true;
        } catch (error) {
            console.error('Error removing data:', error);
            return false;
        }
    }

    clearAll() {
        try {
            Object.keys(localStorage)
                .filter(key => key.startsWith(this.prefix))
                .forEach(key => localStorage.removeItem(key));
            return true;
        } catch (error) {
            console.error('Error clearing data:', error);
            return false;
        }
    }

    handleStorageError(error) {
        if (error.name === 'QuotaExceededError') {
            alert('Bộ nhớ đầy! Vui lòng xóa bớt dữ liệu cũ.');
            this.cleanupOldData();
        }
    }

    cleanupOldData() {
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
        
        const keys = Object.keys(localStorage)
            .filter(key => key.startsWith(this.prefix));
        
        keys.forEach(key => {
            try {
                const data = JSON.parse(localStorage.getItem(key));
                if (data.createdAt && new Date(data.createdAt) < oneWeekAgo) {
                    localStorage.removeItem(key);
                }
            } catch (e) {
                // Ignore parsing errors
            }
        });
    }

    initializeDefaultData() {
        // Khởi tạo dữ liệu mặc định nếu chưa có hoặc bị corrupt
        const users = this.getData('users', []);
        if (!Array.isArray(users)) {
            this.setData('users', []);
        }
        
        const assets = this.getData('assets', []);
        if (!Array.isArray(assets)) {
            this.setData('assets', []);
        }
        
        const documents = this.getData('documents');
        if (!documents || typeof documents !== 'object' || !documents.incoming || !documents.outgoing) {
            // documents expected by other modules to be an object with incoming/outgoing arrays
            this.setData('documents', { incoming: [], outgoing: [] });
        }
        
        const schedules = this.getData('schedules', []);
        if (!Array.isArray(schedules)) {
            this.setData('schedules', []);
        }
        
        const research = this.getData('research');
        if (!research || typeof research !== 'object') {
            this.setData('research', {
                documents: [],
                profiles: [],
                projects: [],
                publications: []
            });
        }
        
        const staff = this.getData('staff', []);
        if (!Array.isArray(staff)) {
            this.setData('staff', []);
        }

        // Nhắc việc (reminders)
        const reminders = this.getData('reminders');
        if (!Array.isArray(reminders)) {
            // Seed mặc định tương ứng UI hiện tại
            const now = new Date();
            const seed = [
                {
                    id: this.generateId(),
                    title: 'Báo cáo tháng',
                    description: 'Nộp báo cáo công tác tháng 8',
                    assignees: [],
                    priority: 'high',
                    progress: 0,
                    status: 'upcoming',
                    deadline: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 17, 0, 0).toISOString(),
                    repeat: 'none',
                    attachments: [],
                    comments: [],
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                    order: 0
                },
                {
                    id: this.generateId(),
                    title: 'Họp khoa',
                    description: 'Cuộc họp định kỳ khoa',
                    assignees: [],
                    priority: 'medium',
                    progress: 0,
                    status: 'upcoming',
                    deadline: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 9, 0, 0).toISOString(),
                    repeat: 'none',
                    attachments: [],
                    comments: [],
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                    order: 1
                },
                {
                    id: this.generateId(),
                    title: 'Kiểm tra tài sản',
                    description: 'Kiểm tra tài sản định kỳ quý 3',
                    assignees: [],
                    priority: 'low',
                    progress: 0,
                    status: 'upcoming',
                    deadline: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 3, 15, 0, 0).toISOString(),
                    repeat: 'none',
                    attachments: [],
                    comments: [],
                    createdAt: new Date().toISOString(),
                    updatedAt: new Date().toISOString(),
                    order: 2
                }
            ];
            this.setData('reminders', seed);
        }

        // Tạo admin user mặc định
        this.createDefaultAdmin();
    }

    createDefaultAdmin() {
        let users = this.getData('users', []);
        
        // Đảm bảo users là một array
        if (!Array.isArray(users)) {
            console.warn('Users data corrupted, resetting to empty array');
            users = [];
            this.setData('users', users);
        }
        
        const adminExists = users.find(user => user.username === 'admin');
        
        if (!adminExists) {
            const adminUser = {
                id: this.generateId(),
                username: 'admin',
                password: 'admin123',
                email: 'admin@khoa-anninh.edu.vn',
                fullName: 'Quản trị viên',
                role: 'admin',
                department: 'Khoa An ninh điều tra',
                position: 'Quản trị hệ thống',
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                isActive: true
            };
            
            users.push(adminUser);
            this.setData('users', users);
        }
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    // Clear corrupted data method
    clearCorruptedData() {
        try {
            // Check and fix each data type
            const keys = ['users', 'assets', 'schedules', 'staff'];
            keys.forEach(key => {
                const data = this.getData(key, []);
                if (!Array.isArray(data)) {
                    console.warn(`Clearing corrupted ${key} data`);
                    this.setData(key, []);
                }
            });

            // Check object structures
            const documents = this.getData('documents');
            if (!documents || typeof documents !== 'object' || !documents.incoming || !documents.outgoing) {
                console.warn('Clearing corrupted documents data');
                this.setData('documents', { incoming: [], outgoing: [] });
            }

            const research = this.getData('research');
            if (!research || typeof research !== 'object') {
                console.warn('Clearing corrupted research data');
                this.setData('research', {
                    documents: [],
                    profiles: [],
                    projects: [],
                    publications: []
                });
            }
        } catch (error) {
            console.error('Error clearing corrupted data:', error);
        }
    }

    // User Management Methods
    getUsers() {
        const users = this.getData('users', []);
        if (!Array.isArray(users)) {
            console.warn('Users data corrupted, returning empty array');
            return [];
        }
        return users;
    }

    addUser(userData) {
        try {
            const users = this.getUsers();
            const newUser = {
                id: this.generateId(),
                ...userData,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                isActive: true
            };
            
            users.push(newUser);
            this.setData('users', users);
            return newUser.id;
        } catch (error) {
            console.error('Error adding user:', error);
            return null;
        }
    }

    updateUser(id, updates) {
        try {
            const users = this.getUsers();
            const userIndex = users.findIndex(user => user.id === id);
            
            if (userIndex !== -1) {
                users[userIndex] = {
                    ...users[userIndex],
                    ...updates,
                    updatedAt: new Date().toISOString()
                };
                
                this.setData('users', users);
                return true;
            }
            
            return false;
        } catch (error) {
            console.error('Error updating user:', error);
            return false;
        }
    }

    deleteUser(id) {
        const users = this.getUsers();
        const filtered = users.filter(user => user.id !== id);
        return this.setData('users', filtered);
    }

    findUserByUsername(username) {
        const users = this.getUsers();
        return users.find(user => user.username === username);
    }

    findUserByEmail(email) {
        const users = this.getUsers();
        return users.find(user => user.email === email);
    }

    findUser(usernameOrEmail, password) {
        const users = this.getUsers();
        return users.find(user => 
            (user.username === usernameOrEmail || user.email === usernameOrEmail) && 
            user.password === password
        );
    }

    setCurrentUser(user) {
        this.currentUser = user;
        localStorage.setItem(this.prefix + 'currentUser', JSON.stringify(user));
    }

    getCurrentUser() {
        return this.currentUser;
    }

    loadCurrentUser() {
        try {
            const userData = localStorage.getItem(this.prefix + 'currentUser');
            this.currentUser = userData ? JSON.parse(userData) : null;
        } catch (error) {
            console.error('Error loading current user:', error);
            this.currentUser = null;
        }
    }

    clearCurrentUser() {
        this.currentUser = null;
        localStorage.removeItem(this.prefix + 'currentUser');
    }

    // Assets Management
    getAssets() {
        return this.getData('assets', []);
    }

    addAsset(assetData) {
    if (!this.can('create','asset')) { console.warn('Forbidden: create asset'); return null; }
        try {
            const assets = this.getAssets();
            const newAsset = {
                id: this.generateId(),
                ...assetData,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                createdBy: this.currentUser?.id
            };
            
            assets.push(newAsset);
            this.setData('assets', assets);
            return newAsset.id;
        } catch (error) {
            console.error('Error adding asset:', error);
            return null;
        }
    }

    updateAsset(id, updates) {
    if (!this.can('edit','asset')) { console.warn('Forbidden: edit asset'); return false; }
        try {
            const assets = this.getAssets();
            const assetIndex = assets.findIndex(asset => asset.id === id);
            
            if (assetIndex !== -1) {
                assets[assetIndex] = {
                    ...assets[assetIndex],
                    ...updates,
                    updatedAt: new Date().toISOString(),
                    updatedBy: this.currentUser?.id
                };
                
                this.setData('assets', assets);
                return true;
            }
            
            return false;
        } catch (error) {
            console.error('Error updating asset:', error);
            return false;
        }
    }

    deleteAsset(id) {
    if (!this.can('delete','asset')) { console.warn('Forbidden: delete asset'); return false; }
        const assets = this.getAssets();
        const filtered = assets.filter(asset => asset.id !== id);
        return this.setData('assets', filtered);
    }

    searchAssets(query, filters = {}) {
        const assets = this.getAssets();
        
        return assets.filter(asset => {
            // Text search
            const matchesQuery = !query || 
                asset.name?.toLowerCase().includes(query.toLowerCase()) ||
                asset.code?.toLowerCase().includes(query.toLowerCase()) ||
                asset.description?.toLowerCase().includes(query.toLowerCase());
            
            // Filters
            const matchesCategory = !filters.category || asset.category === filters.category;
            const matchesStatus = !filters.status || asset.status === filters.status;
            const matchesLocation = !filters.location || asset.location === filters.location;
            
            return matchesQuery && matchesCategory && matchesStatus && matchesLocation;
        });
    }

    // Documents Management
    getDocuments() {
        // Ensure we always return an object with incoming and outgoing arrays
        const docs = this.getData('documents', null);
        if (!docs) return { incoming: [], outgoing: [] };
        // If stored data is an array (legacy), convert to new shape
        if (Array.isArray(docs)) {
            return { incoming: docs, outgoing: [] };
        }
        return {
            incoming: Array.isArray(docs.incoming) ? docs.incoming : [],
            outgoing: Array.isArray(docs.outgoing) ? docs.outgoing : []
        };
    }

    addDocument(type, docData) {
    if (!this.can('create','document')) { console.warn('Forbidden: create document'); return null; }
        try {
            const documents = this.getDocuments();
            const newDocument = {
                id: this.generateId(),
                ...docData,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                createdBy: this.currentUser?.id
            };
            const key = type === 'outgoing' ? 'outgoing' : 'incoming';
            documents[key].push(newDocument);
            this.setData('documents', documents);
            return newDocument.id;
        } catch (error) {
            console.error('Error adding document:', error);
            return null;
        }
    }

    updateDocument(type, id, updates) {
    if (!this.can('edit','document')) { console.warn('Forbidden: edit document'); return false; }
        try {
            const documents = this.getDocuments();
            const key = type === 'outgoing' ? 'outgoing' : 'incoming';
            const arr = documents[key];
            const docIndex = arr.findIndex(doc => doc.id === id);
            if (docIndex !== -1) {
                // Document versioning: store a shallow snapshot before applying updates
                try {
                    const before = { ...arr[docIndex] };
                    // do not store heavy fields in versions (e.g., attachmentDataUrl)
                    delete before.attachmentDataUrl;
                    before._versionAt = new Date().toISOString();
                    before._versionBy = this.currentUser?.username || this.currentUser?.fullName || 'Hệ thống';
                    const prev = Array.isArray(arr[docIndex].versions) ? arr[docIndex].versions : [];
                    prev.push(before);
                    // cap versions to last 10
                    arr[docIndex].versions = prev.slice(-10);
                } catch (_) {}
                arr[docIndex] = {
                    ...arr[docIndex],
                    ...updates,
                    updatedAt: new Date().toISOString(),
                    updatedBy: this.currentUser?.id
                };
                this.setData('documents', documents);
                return true;
            }
            return false;
        } catch (error) {
            console.error('Error updating document:', error);
            return false;
        }
    }

    deleteDocument(type, id) {
    if (!this.can('delete','document')) { console.warn('Forbidden: delete document'); return false; }
        const documents = this.getDocuments();
        const key = type === 'outgoing' ? 'outgoing' : 'incoming';
        documents[key] = documents[key].filter(doc => doc.id !== id);
        return this.setData('documents', documents);
    }

    // ====== RBAC (simple) ======
    getCurrentUser() { return this.currentUser; }
    getCurrentUserRole() { return (this.currentUser && this.currentUser.role) || 'guest'; }
    can(action, resource) {
        const role = this.getCurrentUserRole();
    // Allow all roles to create documents (site-wide policy requested)
    if (resource === 'document' && action === 'create') return true;
    // Allow all roles to create assets (site-wide policy requested)
    if (resource === 'asset' && action === 'create') return true;
        // Role capability matrix
        const map = {
            admin: { '*': true },
            manager: { '*': true },
            'truong-khoa': { '*': true },
            editor: {
                'document:view': true, 'document:create': true, 'document:edit': true,
                'asset:view': true, 'asset:create': true, 'asset:edit': true,
                'schedule:view': true, 'schedule:create': true, 'schedule:edit': true,
                'research:view': true, 'research:create': true, 'research:edit': true,
                'staff:view': true,
                'reminder:view': true, 'reminder:create': true, 'reminder:edit': true
            },
            'giang-vien': {
                'document:view': true, 'document:create': true, 'document:edit': true,
                'asset:view': true,
                'schedule:view': true,
                'research:view': true,
                'staff:view': true,
                'reminder:view': true, 'reminder:create': true, 'reminder:edit': true
            },
            'can-bo': {
                'document:view': true, 'document:create': true, 'document:edit': true,
                'asset:view': true,
                'schedule:view': true,
                'research:view': true,
                'staff:view': true,
                'reminder:view': true, 'reminder:create': true, 'reminder:edit': true
            },
            // AI assistant role: allowed to view/create/edit assets for automation/testing
            'ai': {
                'document:view': true, 'document:create': true, 'document:edit': true,
                'asset:view': true, 'asset:create': true, 'asset:edit': true,
                'schedule:view': true, 'schedule:create': true, 'schedule:edit': true,
                'research:view': true, 'research:create': true, 'research:edit': true,
                'staff:view': true,
                'reminder:view': true, 'reminder:create': true, 'reminder:edit': true
            },
            guest: { 'document:view': false }
        };
        // System-level operations (export/import/backup) default to admin/manager only
        const systemRules = {
            admin: { 'system:export': true, 'system:import': true, 'system:backup': true },
            manager: { 'system:export': true, 'system:import': true, 'system:backup': true },
            'truong-khoa': { 'system:export': true, 'system:import': true, 'system:backup': true }
        };
        const key = `${resource}:${action}`;
        const base = map[role] || {};
        const sys = systemRules[role] || {};
        if (base['*']) return true;
        return !!(base[key] || sys[key]);
    }

    // ====== Snapshot/Backup & Restore ======
    exportAllData() {
        if (!this.can('export','system')) { console.warn('Forbidden: export'); return null; }
        // Collect all known buckets under prefix
        try {
            const snapshot = {};
            const keys = Object.keys(localStorage).filter(k => k.startsWith(this.prefix));
            keys.forEach(k => {
                const plainKey = k.substring(this.prefix.length);
                try { snapshot[plainKey] = JSON.parse(localStorage.getItem(k)); } catch { snapshot[plainKey] = null; }
            });
            return { meta: { createdAt: new Date().toISOString(), by: this.currentUser?.username || 'system', version: 1 }, data: snapshot };
        } catch (e) {
            console.error('exportAllData error', e);
            return null;
        }
    }

    importAllData(snapshot, options = { merge: true }) {
        if (!this.can('import','system')) { console.warn('Forbidden: import'); return false; }
        try {
            if (!snapshot || typeof snapshot !== 'object' || !snapshot.data) return false;
            const data = snapshot.data;
            // By default merge arrays (append unique by id) and replace primitives/objects
            const mergeArraysById = (a, b) => {
                const map = new Map();
                (Array.isArray(a)?a:[]).forEach(it => map.set(it.id || JSON.stringify(it), it));
                (Array.isArray(b)?b:[]).forEach(it => map.set(it.id || JSON.stringify(it), it));
                return Array.from(map.values());
            };
            Object.keys(data).forEach(key => {
                const incoming = data[key];
                const existing = this.getData(key);
                if (options.merge && Array.isArray(existing) && Array.isArray(incoming)) {
                    this.setData(key, mergeArraysById(existing, incoming));
                } else if (options.merge && key === 'documents' && existing && incoming) {
                    const merged = {
                        incoming: mergeArraysById(existing.incoming||[], incoming.incoming||[]),
                        outgoing: mergeArraysById(existing.outgoing||[], incoming.outgoing||[])
                    };
                    this.setData(key, merged);
                } else {
                    this.setData(key, incoming);
                }
            });
            return true;
        } catch (e) {
            console.error('importAllData error', e);
            return false;
        }
    }

    listBackups() {
        const arr = this.getData('backups.v1', []);
        return Array.isArray(arr) ? arr : [];
    }

    addBackupSnapshot() {
        if (!this.can('backup','system')) { console.warn('Forbidden: backup'); return false; }
        try {
            const snap = this.exportAllData();
            if (!snap) return false;
            const list = this.listBackups();
            list.push(snap);
            // Cap to last 7 backups
            this.setData('backups.v1', list.slice(-7));
            return true;
        } catch (e) {
            console.error('addBackupSnapshot error', e);
            return false;
        }
    }

    // Document version helpers
    getDocumentVersions(id) {
        const docs = this.getDocuments();
        const all = (docs.incoming||[]).concat(docs.outgoing||[]);
        const doc = all.find(d => d.id === id);
        return doc && Array.isArray(doc.versions) ? doc.versions.slice().reverse() : [];
    }

    restoreDocumentVersion(type, id, versionIndexFromNewest = 0) {
        try {
            const documents = this.getDocuments();
            const key = type === 'outgoing' ? 'outgoing' : 'incoming';
            const arr = documents[key];
            const idx = arr.findIndex(d => d.id === id);
            if (idx === -1) return false;
            const vers = Array.isArray(arr[idx].versions) ? arr[idx].versions : [];
            const picked = vers[vers.length - 1 - versionIndexFromNewest];
            if (!picked) return false;
            const restored = { ...arr[idx], ...picked, updatedAt: new Date().toISOString(), updatedBy: this.currentUser?.id };
            // keep versions history
            arr[idx] = restored;
            this.setData('documents', documents);
            return true;
        } catch (e) {
            console.error('restoreDocumentVersion error', e);
            return false;
        }
    }

    // Schedules Management
    getSchedules() {
        return this.getData('schedules', []);
    }

    addSchedule(scheduleData) {
    if (!this.can('create','schedule')) { console.warn('Forbidden: create schedule'); return null; }
        try {
            const schedules = this.getSchedules();
            const newSchedule = {
                id: this.generateId(),
                ...scheduleData,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                createdBy: this.currentUser?.id
            };
            
            schedules.push(newSchedule);
            this.setData('schedules', schedules);
            return newSchedule.id;
        } catch (error) {
            console.error('Error adding schedule:', error);
            return null;
        }
    }

    updateSchedule(id, updates) {
    if (!this.can('edit','schedule')) { console.warn('Forbidden: edit schedule'); return false; }
        try {
            const schedules = this.getSchedules();
            const scheduleIndex = schedules.findIndex(schedule => schedule.id === id);
            
            if (scheduleIndex !== -1) {
                schedules[scheduleIndex] = {
                    ...schedules[scheduleIndex],
                    ...updates,
                    updatedAt: new Date().toISOString(),
                    updatedBy: this.currentUser?.id
                };
                
                this.setData('schedules', schedules);
                return true;
            }
            
            return false;
        } catch (error) {
            console.error('Error updating schedule:', error);
            return false;
        }
    }

    deleteSchedule(id) {
    if (!this.can('delete','schedule')) { console.warn('Forbidden: delete schedule'); return false; }
        const schedules = this.getSchedules();
        const filtered = schedules.filter(schedule => schedule.id !== id);
        return this.setData('schedules', filtered);
    }

    // Research Management
    getResearch() {
        const research = this.getData('research', null);
        // If it's an old array format, convert it to the new object format
        if (Array.isArray(research)) {
            const newFormat = {
                documents: research,
                profiles: [],
                projects: [],
                publications: []
            };
            this.setData('research', newFormat);
            return newFormat;
        }
        // If it's null or doesn't exist, return default structure
        if (!research) {
            const defaultResearch = {
                documents: [],
                profiles: [],
                projects: [],
                publications: []
            };
            this.setData('research', defaultResearch);
            return defaultResearch;
        }
        return research;
    }

    addResearch(researchData) {
        if (!this.can('create','research')) { console.warn('Forbidden: create research'); return null; }
        try {
            const research = this.getResearch();
            const newResearch = {
                id: this.generateId(),
                ...researchData,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                createdBy: this.currentUser?.id
            };
            
            research.push(newResearch);
            this.setData('research', research);
            return newResearch.id;
        } catch (error) {
            console.error('Error adding research:', error);
            return null;
        }
    }

    updateResearch(id, updates) {
        if (!this.can('edit','research')) { console.warn('Forbidden: edit research'); return false; }
        try {
            const research = this.getResearch();
            const researchIndex = research.findIndex(item => item.id === id);
            
            if (researchIndex !== -1) {
                research[researchIndex] = {
                    ...research[researchIndex],
                    ...updates,
                    updatedAt: new Date().toISOString(),
                    updatedBy: this.currentUser?.id
                };
                
                this.setData('research', research);
                return true;
            }
            
            return false;
        } catch (error) {
            console.error('Error updating research:', error);
            return false;
        }
    }

    deleteResearch(id) {
        if (!this.can('delete','research')) { console.warn('Forbidden: delete research'); return false; }
        const research = this.getResearch();
        const filtered = research.filter(item => item.id !== id);
        return this.setData('research', filtered);
    }

    // Reminders (Nhắc việc)
    getReminders() {
        const reminders = this.getData('reminders', []);
        if (!Array.isArray(reminders)) return [];
        // Đảm bảo có field order để sắp xếp
        return reminders
            .map((r, idx) => ({ order: idx, ...r, order: r.order ?? idx }))
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }

    addReminder(reminderData) {
        if (!this.can('create','reminder')) { console.warn('Forbidden: create reminder'); return null; }
        try {
            const reminders = this.getReminders();
            const newReminder = {
                id: this.generateId(),
                title: '',
                description: '',
                assignees: [],
                priority: 'medium',
                progress: 0,
                status: 'upcoming',
                deadline: null,
                repeat: 'none', // none|daily|weekly|monthly
                attachments: [],
                comments: [],
                ...reminderData,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                order: reminders.length
            };
            reminders.push(newReminder);
            this.setData('reminders', reminders);
            return newReminder.id;
        } catch (error) {
            console.error('Error adding reminder:', error);
            return null;
        }
    }

    updateReminder(id, updates) {
        if (!this.can('edit','reminder')) { console.warn('Forbidden: edit reminder'); return false; }
        try {
            const reminders = this.getReminders();
            const idx = reminders.findIndex(r => r.id === id);
            if (idx === -1) return false;
            reminders[idx] = {
                ...reminders[idx],
                ...updates,
                updatedAt: new Date().toISOString()
            };
            this.setData('reminders', reminders);
            return true;
        } catch (error) {
            console.error('Error updating reminder:', error);
            return false;
        }
    }

    deleteReminder(id) {
        if (!this.can('delete','reminder')) { console.warn('Forbidden: delete reminder'); return false; }
        const reminders = this.getReminders();
        const filtered = reminders.filter(r => r.id !== id);
        return this.setData('reminders', filtered);
    }

    reorderReminders(idsInOrder) {
        const reminders = this.getReminders();
        const map = new Map(idsInOrder.map((id, index) => [id, index]));
        const updated = reminders.map(r => ({ ...r, order: map.get(r.id) ?? r.order }));
        this.setData('reminders', updated.sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
        return true;
    }

    searchReminders(query, filters = {}) {
        const reminders = this.getReminders();
        const q = (query || '').trim().toLowerCase();
        return reminders.filter(r => {
            const matchesQuery = !q ||
                r.title?.toLowerCase().includes(q) ||
                r.description?.toLowerCase().includes(q) ||
                (Array.isArray(r.assignees) ? r.assignees.join(',').toLowerCase().includes(q) : false);
            const matchesStatus = !filters.status || r.status === filters.status;
            const matchesPriority = !filters.priority || r.priority === filters.priority;
            const matchesAssignee = !filters.assignee || (Array.isArray(r.assignees) && r.assignees.includes(filters.assignee));
            return matchesQuery && matchesStatus && matchesPriority && matchesAssignee;
        });
    }

    // Staff Management
    getStaff() {
        return this.getData('staff', []);
    }

    addStaff(staffData) {
        if (!this.can('create','staff')) { console.warn('Forbidden: create staff'); return null; }
        try {
            const staff = this.getStaff();
            const newStaff = {
                id: this.generateId(),
                ...staffData,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                createdBy: this.currentUser?.id
            };
            
            staff.push(newStaff);
            this.setData('staff', staff);
            return newStaff.id;
        } catch (error) {
            console.error('Error adding staff:', error);
            return null;
        }
    }

    updateStaff(id, updates) {
        if (!this.can('edit','staff')) { console.warn('Forbidden: edit staff'); return false; }
        try {
            const staff = this.getStaff();
            const staffIndex = staff.findIndex(member => member.id === id);
            
            if (staffIndex !== -1) {
                staff[staffIndex] = {
                    ...staff[staffIndex],
                    ...updates,
                    updatedAt: new Date().toISOString(),
                    updatedBy: this.currentUser?.id
                };
                
                this.setData('staff', staff);
                return true;
            }
            
            return false;
        } catch (error) {
            console.error('Error updating staff:', error);
            return false;
        }
    }

    deleteStaff(id) {
        if (!this.can('delete','staff')) { console.warn('Forbidden: delete staff'); return false; }
        const staff = this.getStaff();
        const filtered = staff.filter(member => member.id !== id);
        return this.setData('staff', filtered);
    }

    // Statistics and Reports
    getStatistics() {
        const docsObj = this.getDocuments();
        const allDocs = [...(docsObj.incoming || []), ...(docsObj.outgoing || [])];
        const stats = {
            totalUsers: this.getUsers().length,
            totalAssets: this.getAssets().length,
            totalDocuments: allDocs.length,
            totalSchedules: this.getSchedules().length,
            totalResearch: this.getResearch().documents ? this.getResearch().documents.length : this.getResearch().length || 0,
            totalStaff: this.getStaff().length,
            storageUsed: this.getStorageUsage()
        };

        // Asset statistics
        const assets = this.getAssets();
        stats.assetsByStatus = this.groupBy(assets, 'status');
        stats.assetsByCategory = this.groupBy(assets, 'category');

        // Document statistics
    const documents = allDocs;
    stats.documentsByType = this.groupBy(documents, 'type');
    stats.documentsByStatus = this.groupBy(documents, 'status');

        return stats;
    }

    groupBy(array, key) {
        return array.reduce((groups, item) => {
            const group = item[key] || 'Không xác định';
            groups[group] = (groups[group] || 0) + 1;
            return groups;
        }, {});
    }

    getStorageUsage() {
        let totalSize = 0;
        const keys = Object.keys(localStorage)
            .filter(key => key.startsWith(this.prefix));
        
        keys.forEach(key => {
            totalSize += localStorage.getItem(key).length;
        });
        
        return {
            bytes: totalSize,
            kb: Math.round(totalSize / 1024 * 100) / 100,
            mb: Math.round(totalSize / (1024 * 1024) * 100) / 100
        };
    }

    // Backup and Restore
    exportData() {
        if (!this.can('export','system')) { console.warn('Forbidden: export'); return null; }
        try {
            const data = {};
            const keys = Object.keys(localStorage)
                .filter(key => key.startsWith(this.prefix));
            
            keys.forEach(key => {
                const cleanKey = key.replace(this.prefix, '');
                data[cleanKey] = JSON.parse(localStorage.getItem(key));
            });
            
            return {
                exportedAt: new Date().toISOString(),
                version: '1.0',
                data: data
            };
        } catch (error) {
            console.error('Error exporting data:', error);
            return null;
        }
    }

    importData(backupData) {
        if (!this.can('import','system')) { console.warn('Forbidden: import'); return false; }
        try {
            if (!backupData.data) {
                throw new Error('Invalid backup format');
            }
            
            Object.keys(backupData.data).forEach(key => {
                this.setData(key, backupData.data[key]);
            });
            
            this.loadCurrentUser();
            return true;
        } catch (error) {
            console.error('Error importing data:', error);
            return false;
        }
    }
}

// Global helper functions
function formatDate(date) {
    if (!date) return '';
    const d = new Date(date);
    return d.toLocaleDateString('vi-VN');
}

function formatDateTime(date) {
    if (!date) return '';
    const d = new Date(date);
    return d.toLocaleString('vi-VN');
}

function formatCurrency(amount) {
    if (!amount) return '0 VNĐ';
    return new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND'
    }).format(amount);
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function generatePassword(length = 12) {
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < length; i++) {
        password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    return password;
}

function sanitizeInput(str) {
    if (typeof str !== 'string') return '';
    return str.replace(/[<>\"']/g, '');
}

function validateEmail(email) {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
}

function validatePhone(phone) {
    const re = /^[0-9+\-\s\(\)]+$/;
    return re.test(phone) && phone.replace(/\D/g, '').length >= 10;
}

// Initialize global storage manager
window.storageManager = null;

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    window.storageManager = new StorageManager();
    console.log('Storage Manager initialized successfully');
    // Backwards compatibility: some modules use `storage` global
    try {
        window.storage = window.storageManager;
    } catch (e) {
        console.warn('Could not set global storage alias:', e);
    }
});
} else {
    console.log('[Storage] StorageManager already defined, skipping redefinition');
}
