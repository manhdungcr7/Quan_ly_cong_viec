/**
 * Enhanced Storage Manager for Offline Application
 * Khoa An ninh điều tra - Quản lý công việc
 */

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
        this.loadCurrentUser();
        this.initializeDefaultData();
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
            return data ? JSON.parse(data) : defaultValue;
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
        // Khởi tạo dữ liệu mặc định nếu chưa có
        if (!this.getData('users')) {
            this.setData('users', []);
        }
        
        if (!this.getData('assets')) {
            this.setData('assets', []);
        }
        
        if (!this.getData('documents')) {
            this.setData('documents', []);
        }
        
        if (!this.getData('schedules')) {
            this.setData('schedules', []);
        }
        
        if (!this.getData('research')) {
            this.setData('research', []);
        }
        
        if (!this.getData('staff')) {
            this.setData('staff', []);
        }

        // Tạo admin user mặc định
        this.createDefaultAdmin();
    }

    createDefaultAdmin() {
        const users = this.getData('users', []);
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

    // User Management Methods
    getUsers() {
        return this.getData('users', []);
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
        return this.getData('documents', []);
    }

    addDocument(docData) {
        try {
            const documents = this.getDocuments();
            const newDocument = {
                id: this.generateId(),
                ...docData,
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                createdBy: this.currentUser?.id
            };
            
            documents.push(newDocument);
            this.setData('documents', documents);
            return newDocument.id;
        } catch (error) {
            console.error('Error adding document:', error);
            return null;
        }
    }

    updateDocument(id, updates) {
        try {
            const documents = this.getDocuments();
            const docIndex = documents.findIndex(doc => doc.id === id);
            
            if (docIndex !== -1) {
                documents[docIndex] = {
                    ...documents[docIndex],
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

    deleteDocument(id) {
        const documents = this.getDocuments();
        const filtered = documents.filter(doc => doc.id !== id);
        return this.setData('documents', filtered);
    }

    // Schedules Management
    getSchedules() {
        return this.getData('schedules', []);
    }

    addSchedule(scheduleData) {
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
        const schedules = this.getSchedules();
        const filtered = schedules.filter(schedule => schedule.id !== id);
        return this.setData('schedules', filtered);
    }

    // Research Management
    getResearch() {
        return this.getData('research', []);
    }

    addResearch(researchData) {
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
        const research = this.getResearch();
        const filtered = research.filter(item => item.id !== id);
        return this.setData('research', filtered);
    }

    // Staff Management
    getStaff() {
        return this.getData('staff', []);
    }

    addStaff(staffData) {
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
        const staff = this.getStaff();
        const filtered = staff.filter(member => member.id !== id);
        return this.setData('staff', filtered);
    }

    // Statistics and Reports
    getStatistics() {
        const stats = {
            totalUsers: this.getUsers().length,
            totalAssets: this.getAssets().length,
            totalDocuments: this.getDocuments().length,
            totalSchedules: this.getSchedules().length,
            totalResearch: this.getResearch().length,
            totalStaff: this.getStaff().length,
            storageUsed: this.getStorageUsage()
        };

        // Asset statistics
        const assets = this.getAssets();
        stats.assetsByStatus = this.groupBy(assets, 'status');
        stats.assetsByCategory = this.groupBy(assets, 'category');

        // Document statistics
        const documents = this.getDocuments();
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
});
