/**
 * Authentication System - Enhanced Professional Version
 * Khoa An ninh điều tra - Quản lý công việc
 */

class AuthManager {
    constructor() {
        this.currentForm = 'login';
        this.isLoading = false;
        this.rememberLogin = false;
        this.storageManager = null;
        
        this.init();
    }

    init() {
        // Đảm bảo StorageManager được khởi tạo
        this.initializeStorage();
        this.setupEventListeners();
        this.setupPasswordToggles();
        this.checkRememberedLogin();
        this.setupFormValidation();
    }

    initializeStorage() {
        // Khởi tạo StorageManager nếu chưa có
        if (!window.storageManager) {
            window.storageManager = new StorageManager();
        }
        this.storageManager = window.storageManager;
    }

    setupEventListeners() {
        // Form navigation
        document.getElementById('showRegister')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.switchForm('register');
        });

        document.getElementById('showLogin')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.switchForm('login');
        });

        document.getElementById('showForgotPassword')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.switchForm('forgotPassword');
        });

        document.getElementById('backToLogin')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.switchForm('login');
        });

        document.getElementById('contactSupport')?.addEventListener('click', (e) => {
            e.preventDefault();
            this.showSupportInfo();
        });

        // Form submissions
        document.getElementById('loginFormElement')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleLogin(e);
        });

        document.getElementById('registerFormElement')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleRegister(e);
        });

        document.getElementById('forgotPasswordFormElement')?.addEventListener('submit', (e) => {
            e.preventDefault();
            this.handleForgotPassword(e);
        });

        // Remember login checkbox
        document.getElementById('rememberLogin')?.addEventListener('change', (e) => {
            this.rememberLogin = e.target.checked;
        });

        // Real-time validation
        this.setupRealTimeValidation();
    }

    setupPasswordToggles() {
        document.querySelectorAll('.password-toggle').forEach(toggle => {
            toggle.addEventListener('click', (e) => {
                e.preventDefault();
                this.togglePasswordVisibility(toggle);
            });
        });
    }

    togglePasswordVisibility(toggleButton) {
        const targetId = toggleButton.dataset.target;
        const passwordInput = document.getElementById(targetId);
        const icon = toggleButton.querySelector('i');

        if (passwordInput && icon) {
            if (passwordInput.type === 'password') {
                passwordInput.type = 'text';
                icon.className = 'fas fa-eye-slash';
                toggleButton.setAttribute('aria-label', 'Ẩn mật khẩu');
            } else {
                passwordInput.type = 'password';
                icon.className = 'fas fa-eye';
                toggleButton.setAttribute('aria-label', 'Hiển thị mật khẩu');
            }
        }
    }

    setupRealTimeValidation() {
        // Username validation
        const usernameInputs = ['loginUsername', 'registerUsername'];
        usernameInputs.forEach(id => {
            const input = document.getElementById(id);
            if (input) {
                input.addEventListener('blur', () => this.validateUsername(input));
                input.addEventListener('input', () => this.clearFieldError(input));
            }
        });

        // Email validation
        const emailInput = document.getElementById('registerEmail');
        if (emailInput) {
            emailInput.addEventListener('blur', () => this.validateEmail(emailInput));
            emailInput.addEventListener('input', () => this.clearFieldError(emailInput));
        }

        // Password validation
        const passwordInput = document.getElementById('registerPassword');
        if (passwordInput) {
            passwordInput.addEventListener('blur', () => this.validatePassword(passwordInput));
            passwordInput.addEventListener('input', () => this.clearFieldError(passwordInput));
        }

        // Confirm password validation
        const confirmPasswordInput = document.getElementById('confirmPassword');
        if (confirmPasswordInput) {
            confirmPasswordInput.addEventListener('blur', () => this.validateConfirmPassword());
            confirmPasswordInput.addEventListener('input', () => this.clearFieldError(confirmPasswordInput));
        }
    }

    setupFormValidation() {
        // Add custom validation messages
        const forms = document.querySelectorAll('form');
        forms.forEach(form => {
            form.setAttribute('novalidate', '');
        });
    }

    checkRememberedLogin() {
        try {
            const rememberedUser = localStorage.getItem('rememberedUser');
            if (rememberedUser) {
                const userData = JSON.parse(rememberedUser);
                const loginUsername = document.getElementById('loginUsername');
                const rememberCheckbox = document.getElementById('rememberLogin');
                
                if (loginUsername && userData.username) {
                    loginUsername.value = userData.username;
                }
                if (rememberCheckbox) {
                    rememberCheckbox.checked = true;
                    this.rememberLogin = true;
                }
            }
        } catch (error) {
            console.warn('Failed to load remembered user:', error);
            localStorage.removeItem('rememberedUser');
        }
    }

    switchForm(formType) {
        // Hide all forms
        document.querySelectorAll('.auth-form').forEach(form => {
            form.classList.remove('active');
        });

        // Show target form
        const targetForm = document.getElementById(`${formType}Form`);
        if (targetForm) {
            targetForm.classList.add('active');
            this.currentForm = formType;

            // Focus first input
            const firstInput = targetForm.querySelector('input');
            if (firstInput) {
                setTimeout(() => firstInput.focus(), 100);
            }

            // Clear any previous messages
            this.clearMessages();
        }
    }

    async handleLogin(event) {
        const formData = new FormData(event.target);
        const credentials = {
            username: formData.get('username')?.trim() || '',
            password: formData.get('password') || ''
        };

        // Validate inputs
        if (!this.validateLoginForm(credentials)) {
            return;
        }

        this.setLoadingState('login', true);

        try {
            // Simulate network delay for better UX
            await this.delay(800);

            const result = await this.authenticateUser(credentials);
            
            if (result.success) {
                // Handle remember login
                if (this.rememberLogin) {
                    localStorage.setItem('rememberedUser', JSON.stringify({
                        username: credentials.username
                    }));
                } else {
                    localStorage.removeItem('rememberedUser');
                }

                this.showMessage('login', 'Đăng nhập thành công! Đang chuyển hướng...', 'success');
                
                await this.delay(1000);
                window.location.href = 'pages/dashboard.html';
            } else {
                this.showMessage('login', result.message, 'error');
            }
        } catch (error) {
            console.error('Login error:', error);
            this.showMessage('login', 'Đã xảy ra lỗi khi đăng nhập. Vui lòng thử lại.', 'error');
        } finally {
            this.setLoadingState('login', false);
        }
    }

    async handleRegister(event) {
        const formData = new FormData(event.target);
        const userData = {
            username: formData.get('username')?.trim() || '',
            fullName: formData.get('fullName')?.trim() || '',
            email: formData.get('email')?.trim() || '',
            password: formData.get('password') || '',
            confirmPassword: formData.get('confirmPassword') || ''
        };

        // Validate all fields
        if (!this.validateRegisterForm(userData)) {
            return;
        }

        this.setLoadingState('register', true);

        try {
            await this.delay(1000);

            const result = await this.registerUser(userData);
            
            if (result.success) {
                this.showMessage('register', 'Đăng ký thành công! Bạn có thể đăng nhập ngay bây giờ.', 'success');
                
                // Auto switch to login after success
                setTimeout(() => {
                    this.switchForm('login');
                    // Pre-fill username
                    const loginUsername = document.getElementById('loginUsername');
                    if (loginUsername) {
                        loginUsername.value = userData.username;
                    }
                }, 2000);
            } else {
                this.showMessage('register', result.message, 'error');
            }
        } catch (error) {
            console.error('Register error:', error);
            this.showMessage('register', 'Đã xảy ra lỗi khi đăng ký. Vui lòng thử lại.', 'error');
        } finally {
            this.setLoadingState('register', false);
        }
    }

    async handleForgotPassword(event) {
        const formData = new FormData(event.target);
        const identifier = formData.get('email')?.trim() || '';

        if (!identifier) {
            this.showMessage('forgotPassword', 'Vui lòng nhập email hoặc tên đăng nhập.', 'error');
            return;
        }

        this.setLoadingState('forgotPassword', true);

        try {
            await this.delay(1500);

            // Check if user exists
            const users = this.storageManager ? this.storageManager.getUsers() : [];
            const userExists = users.some(user => 
                user.username === identifier || user.email === identifier
            );

            if (userExists) {
                this.showMessage('forgotPassword', 
                    `Hướng dẫn khôi phục mật khẩu đã được gửi đến email của bạn. 
                    Vui lòng kiểm tra hộp thư và làm theo hướng dẫn.`, 
                    'success'
                );
            } else {
                this.showMessage('forgotPassword', 
                    'Không tìm thấy tài khoản với thông tin đã nhập. Vui lòng kiểm tra lại.', 
                    'error'
                );
            }
        } catch (error) {
            console.error('Forgot password error:', error);
            this.showMessage('forgotPassword', 'Đã xảy ra lỗi. Vui lòng thử lại sau.', 'error');
        } finally {
            this.setLoadingState('forgotPassword', false);
        }
    }

    validateLoginForm(credentials) {
        let isValid = true;

        if (!credentials.username) {
            this.showFieldError('loginUsername', 'Vui lòng nhập tên đăng nhập.');
            isValid = false;
        }

        if (!credentials.password) {
            this.showFieldError('loginPassword', 'Vui lòng nhập mật khẩu.');
            isValid = false;
        }

        return isValid;
    }

    validateRegisterForm(userData) {
        let isValid = true;

        // Validate each field
        if (!this.validateUsername(document.getElementById('registerUsername'))) {
            isValid = false;
        }

        if (!this.validateFullName(userData.fullName)) {
            isValid = false;
        }

        if (!this.validateEmail(document.getElementById('registerEmail'))) {
            isValid = false;
        }

        if (!this.validatePassword(document.getElementById('registerPassword'))) {
            isValid = false;
        }

        if (!this.validateConfirmPassword()) {
            isValid = false;
        }

        return isValid;
    }

    validateUsername(input) {
        if (!input) return false;
        
        const username = input.value.trim();
        
        if (!username) {
            this.showFieldError(input.id, 'Tên đăng nhập không được để trống.');
            return false;
        }

        if (username.length < 3) {
            this.showFieldError(input.id, 'Tên đăng nhập phải có ít nhất 3 ký tự.');
            return false;
        }

        if (!/^[a-zA-Z0-9_]+$/.test(username)) {
            this.showFieldError(input.id, 'Tên đăng nhập chỉ được chứa chữ cái, số và dấu gạch dưới.');
            return false;
        }

        // Check if username exists (for register form)
        if (input.id === 'registerUsername' && this.storageManager) {
            const users = this.storageManager.getUsers();
            if (users.some(user => user.username === username)) {
                this.showFieldError(input.id, 'Tên đăng nhập đã được sử dụng.');
                return false;
            }
        }

        this.clearFieldError(input);
        return true;
    }

    validateFullName(fullName) {
        const input = document.getElementById('registerFullName');
        
        if (!fullName) {
            this.showFieldError('registerFullName', 'Họ và tên không được để trống.');
            return false;
        }

        if (fullName.length < 2) {
            this.showFieldError('registerFullName', 'Họ và tên phải có ít nhất 2 ký tự.');
            return false;
        }

        if (!/^[a-zA-ZÀ-ỹ\s]+$/.test(fullName)) {
            this.showFieldError('registerFullName', 'Họ và tên chỉ được chứa chữ cái và khoảng trắng.');
            return false;
        }

        if (input) this.clearFieldError(input);
        return true;
    }

    validateEmail(input) {
        if (!input) return false;
        
        const email = input.value.trim();
        
        if (!email) {
            this.showFieldError(input.id, 'Email không được để trống.');
            return false;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            this.showFieldError(input.id, 'Định dạng email không hợp lệ.');
            return false;
        }

        // Check if email exists (for register form)
        if (input.id === 'registerEmail' && this.storageManager) {
            const users = this.storageManager.getUsers();
            if (users.some(user => user.email === email)) {
                this.showFieldError(input.id, 'Email đã được đăng ký.');
                return false;
            }
        }

        this.clearFieldError(input);
        return true;
    }

    validatePassword(input) {
        if (!input) return false;
        
        const password = input.value;
        
        if (!password) {
            this.showFieldError(input.id, 'Mật khẩu không được để trống.');
            return false;
        }

        if (password.length < 6) {
            this.showFieldError(input.id, 'Mật khẩu phải có ít nhất 6 ký tự.');
            return false;
        }

        // Check password strength
        const hasUpperCase = /[A-Z]/.test(password);
        const hasLowerCase = /[a-z]/.test(password);
        const hasNumbers = /\d/.test(password);
        const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

        let strength = 0;
        if (hasUpperCase) strength++;
        if (hasLowerCase) strength++;
        if (hasNumbers) strength++;
        if (hasSpecialChar) strength++;

        if (strength < 2) {
            this.showFieldError(input.id, 'Mật khẩu nên chứa ít nhất 2 trong số: chữ hoa, chữ thường, số, ký tự đặc biệt.');
            return false;
        }

        this.clearFieldError(input);
        return true;
    }

    validateConfirmPassword() {
        const passwordInput = document.getElementById('registerPassword');
        const confirmPasswordInput = document.getElementById('confirmPassword');
        
        if (!passwordInput || !confirmPasswordInput) return false;
        
        const password = passwordInput.value;
        const confirmPassword = confirmPasswordInput.value;

        if (!confirmPassword) {
            this.showFieldError('confirmPassword', 'Vui lòng xác nhận mật khẩu.');
            return false;
        }

        if (password !== confirmPassword) {
            this.showFieldError('confirmPassword', 'Mật khẩu xác nhận không khớp.');
            return false;
        }

        this.clearFieldError(confirmPasswordInput);
        return true;
    }

    showFieldError(fieldId, message) {
        const field = document.getElementById(fieldId);
        if (!field) return;

        field.style.borderColor = 'var(--error-500)';
        field.style.backgroundColor = 'rgba(239, 68, 68, 0.05)';

        // Remove existing error message
        const existingError = field.parentNode.querySelector('.field-error');
        if (existingError) {
            existingError.remove();
        }

        // Add new error message
        const errorElement = document.createElement('div');
        errorElement.className = 'field-error';
        errorElement.style.cssText = `
            color: var(--error-600);
            font-size: 0.75rem;
            margin-top: 0.25rem;
            display: flex;
            align-items: center;
            gap: 0.25rem;
        `;
        errorElement.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
        
        field.parentNode.appendChild(errorElement);
    }

    clearFieldError(field) {
        if (!field) return;

        field.style.borderColor = '';
        field.style.backgroundColor = '';

        const errorElement = field.parentNode.querySelector('.field-error');
        if (errorElement) {
            errorElement.remove();
        }
    }

    async authenticateUser(credentials) {
        // Use storage manager if available
        if (this.storageManager) {
            const user = this.storageManager.findUser(credentials.username, credentials.password);
            if (user) {
                // Update last login
                this.storageManager.updateUser(user.id, {
                    lastLogin: new Date().toISOString()
                });
                
                // Set current user
                this.storageManager.setCurrentUser(user);
                
                return { success: true, user };
            } else {
                return { 
                    success: false, 
                    message: 'Tên đăng nhập hoặc mật khẩu không chính xác.' 
                };
            }
        }

        // Fallback to basic validation
        return { 
            success: false, 
            message: 'Dịch vụ xác thực không khả dụng.' 
        };
    }

    async registerUser(userData) {
        if (this.storageManager) {
            // Remove confirm password from stored data
            const { confirmPassword, ...userToStore } = userData;
            
            const success = this.storageManager.addUser(userToStore);
            
            if (success) {
                return { success: true };
            } else {
                return { 
                    success: false, 
                    message: 'Không thể tạo tài khoản. Vui lòng thử lại.' 
                };
            }
        }

        return { 
            success: false, 
            message: 'Dịch vụ đăng ký không khả dụng.' 
        };
    }

    setLoadingState(formType, isLoading) {
        const button = document.querySelector(`#${formType}Form button[type="submit"]`);
        const buttonText = button?.querySelector('span');
        
        if (button) {
            if (isLoading) {
                button.classList.add('loading');
                button.disabled = true;
                if (buttonText) {
                    buttonText.style.opacity = '0';
                }
            } else {
                button.classList.remove('loading');
                button.disabled = false;
                if (buttonText) {
                    buttonText.style.opacity = '1';
                }
            }
        }

        this.isLoading = isLoading;
    }

    showMessage(formType, message, type = 'info') {
        const messageElement = document.getElementById(`${formType}Message`);
        if (messageElement) {
            messageElement.textContent = message;
            messageElement.className = `message ${type} show`;
            
            // Auto hide after delay for success messages
            if (type === 'success') {
                setTimeout(() => {
                    messageElement.classList.remove('show');
                }, 5000);
            }
        }
    }

    clearMessages() {
        document.querySelectorAll('.message').forEach(message => {
            message.classList.remove('show');
        });

        // Also clear field errors
        document.querySelectorAll('.field-error').forEach(error => {
            error.remove();
        });

        document.querySelectorAll('input').forEach(input => {
            this.clearFieldError(input);
        });
    }

    showSupportInfo() {
        alert(`Liên hệ hỗ trợ kỹ thuật:
        
📧 Email: support@khoa-anninh.edu.vn
📞 Điện thoại: (024) 3xxx-xxxx
🕒 Thời gian: 8:00 - 17:00 (Thứ 2 - Thứ 6)

Hoặc liên hệ trực tiếp với phòng IT của khoa để được hỗ trợ khôi phục mật khẩu.`);
    }

    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// Initialize Auth Manager when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    // Đảm bảo StorageManager đã được load
    if (typeof StorageManager !== 'undefined') {
        window.authManager = new AuthManager();
    } else {
        console.error('StorageManager not found. Please ensure storage.js is loaded before auth.js');
    }
});

// Export for global use
window.AuthManager = AuthManager;
