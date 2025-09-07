-- Cơ sở dữ liệu hoàn chỉnh cho hệ thống quản lý công việc
-- Khoa An ninh điều tra

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- Xóa database cũ nếu tồn tại và tạo mới
DROP DATABASE IF EXISTS quan_ly_cong_viec;
CREATE DATABASE quan_ly_cong_viec 
    CHARACTER SET utf8mb4 
    COLLATE utf8mb4_unicode_ci;

USE quan_ly_cong_viec;

-- =====================================================
-- 1. BẢNG USERS (Đã có sẵn, mở rộng thêm)
-- =====================================================
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) DEFAULT NULL,
    phone VARCHAR(20) DEFAULT NULL,
    position VARCHAR(100) DEFAULT NULL,
    department VARCHAR(100) DEFAULT 'Khoa An ninh điều tra',
    role ENUM('admin', 'staff', 'user') DEFAULT 'user',
    avatar_url VARCHAR(255) DEFAULT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    last_login TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_username (username),
    INDEX idx_email (email),
    INDEX idx_role (role),
    INDEX idx_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 2. QUẢN LÝ VĂN BẢN
-- =====================================================

-- Bảng loại văn bản
CREATE TABLE document_types (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bảng văn bản
CREATE TABLE documents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    document_number VARCHAR(50) NOT NULL,
    title VARCHAR(255) NOT NULL,
    type_id INT,
    direction ENUM('incoming', 'outgoing') NOT NULL,
    sender VARCHAR(255),
    receiver VARCHAR(255),
    content TEXT,
    document_date DATE NOT NULL,
    received_date DATE,
    priority ENUM('low', 'normal', 'high', 'urgent') DEFAULT 'normal',
    status ENUM('draft', 'pending', 'approved', 'rejected', 'archived') DEFAULT 'pending',
    file_path VARCHAR(500),
    file_size INT DEFAULT 0,
    created_by INT,
    assigned_to INT,
    notes TEXT,
    tags VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (type_id) REFERENCES document_types(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_document_number (document_number),
    INDEX idx_direction (direction),
    INDEX idx_document_date (document_date),
    INDEX idx_status (status),
    INDEX idx_priority (priority),
    FULLTEXT idx_search (title, content, sender, receiver)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 3. QUẢN LÝ CÁN BỘ
-- =====================================================

-- Bảng chức vụ
CREATE TABLE positions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) NOT NULL UNIQUE,
    level INT DEFAULT 0,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bảng bộ môn/phòng ban
CREATE TABLE departments (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) NOT NULL UNIQUE,
    parent_id INT DEFAULT NULL,
    head_id INT DEFAULT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (parent_id) REFERENCES departments(id) ON DELETE SET NULL,
    FOREIGN KEY (head_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bảng thông tin chi tiết cán bộ
CREATE TABLE staff (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    staff_code VARCHAR(20) NOT NULL UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    birth_date DATE,
    gender ENUM('male', 'female', 'other'),
    id_number VARCHAR(20),
    phone VARCHAR(20),
    email VARCHAR(100),
    address TEXT,
    position_id INT,
    department_id INT,
    hire_date DATE,
    salary DECIMAL(12,2) DEFAULT 0,
    education_level VARCHAR(100),
    specialization VARCHAR(200),
    status ENUM('active', 'inactive', 'retired', 'transferred') DEFAULT 'active',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (position_id) REFERENCES positions(id) ON DELETE SET NULL,
    FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
    
    INDEX idx_staff_code (staff_code),
    INDEX idx_status (status),
    INDEX idx_hire_date (hire_date),
    FULLTEXT idx_search (full_name, specialization)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 4. QUẢN LÝ TÀI SẢN
-- =====================================================

-- Bảng loại tài sản
CREATE TABLE asset_categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) NOT NULL UNIQUE,
    description TEXT,
    depreciation_rate DECIMAL(5,2) DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bảng tài sản
CREATE TABLE assets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    asset_code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    category_id INT,
    description TEXT,
    purchase_date DATE,
    purchase_price DECIMAL(15,2) DEFAULT 0,
    current_value DECIMAL(15,2) DEFAULT 0,
    supplier VARCHAR(255),
    warranty_period INT DEFAULT 0, -- tháng
    warranty_end_date DATE,
    location VARCHAR(255),
    assigned_to INT,
    status ENUM('active', 'maintenance', 'damaged', 'disposed', 'lost') DEFAULT 'active',
    condition_rating ENUM('excellent', 'good', 'fair', 'poor') DEFAULT 'good',
    serial_number VARCHAR(100),
    model VARCHAR(100),
    manufacturer VARCHAR(100),
    notes TEXT,
    image_url VARCHAR(500),
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (category_id) REFERENCES asset_categories(id) ON DELETE SET NULL,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_asset_code (asset_code),
    INDEX idx_status (status),
    INDEX idx_purchase_date (purchase_date),
    FULLTEXT idx_search (name, description, model, manufacturer)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bảng lịch sử bảo trì tài sản
CREATE TABLE asset_maintenance (
    id INT AUTO_INCREMENT PRIMARY KEY,
    asset_id INT NOT NULL,
    maintenance_date DATE NOT NULL,
    type ENUM('routine', 'repair', 'upgrade', 'inspection') NOT NULL,
    description TEXT,
    cost DECIMAL(12,2) DEFAULT 0,
    performed_by VARCHAR(255),
    next_maintenance_date DATE,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 5. NGHIÊN CỨU KHOA HỌC
-- =====================================================

-- Bảng cấp đề tài
CREATE TABLE research_levels (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) NOT NULL UNIQUE,
    funding_limit DECIMAL(15,2) DEFAULT 0,
    duration_months INT DEFAULT 12,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bảng lĩnh vực nghiên cứu
CREATE TABLE research_fields (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bảng đề tài nghiên cứu
CREATE TABLE research_projects (
    id INT AUTO_INCREMENT PRIMARY KEY,
    project_code VARCHAR(50) NOT NULL UNIQUE,
    title VARCHAR(500) NOT NULL,
    level_id INT,
    field_id INT,
    principal_investigator_id INT NOT NULL,
    co_investigators JSON, -- Lưu array ID cán bộ tham gia
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    duration_months INT GENERATED ALWAYS AS (TIMESTAMPDIFF(MONTH, start_date, end_date)) STORED,
    budget DECIMAL(15,2) DEFAULT 0,
    funding_source VARCHAR(255),
    status ENUM('proposal', 'approved', 'ongoing', 'completed', 'cancelled', 'suspended') DEFAULT 'proposal',
    progress_percentage DECIMAL(5,2) DEFAULT 0,
    abstract TEXT,
    objectives TEXT,
    methodology TEXT,
    expected_results TEXT,
    keywords VARCHAR(500),
    file_path VARCHAR(500),
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (level_id) REFERENCES research_levels(id) ON DELETE SET NULL,
    FOREIGN KEY (field_id) REFERENCES research_fields(id) ON DELETE SET NULL,
    FOREIGN KEY (principal_investigator_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_project_code (project_code),
    INDEX idx_status (status),
    INDEX idx_start_date (start_date),
    INDEX idx_end_date (end_date),
    FULLTEXT idx_search (title, abstract, keywords)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 6. LỊCH CÔNG TÁC
-- =====================================================

-- Bảng loại sự kiện
CREATE TABLE event_types (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) NOT NULL UNIQUE,
    color VARCHAR(7) DEFAULT '#3B82F6', -- hex color
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bảng lịch công tác/sự kiện
CREATE TABLE schedules (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    type_id INT,
    start_datetime DATETIME NOT NULL,
    end_datetime DATETIME NOT NULL,
    is_all_day BOOLEAN DEFAULT FALSE,
    location VARCHAR(255),
    organizer_id INT,
    participants JSON, -- Array ID người tham gia
    status ENUM('scheduled', 'ongoing', 'completed', 'cancelled', 'postponed') DEFAULT 'scheduled',
    priority ENUM('low', 'normal', 'high', 'urgent') DEFAULT 'normal',
    reminder_minutes INT DEFAULT 15,
    is_recurring BOOLEAN DEFAULT FALSE,
    recurrence_rule TEXT, -- RRULE format
    meeting_link VARCHAR(500),
    notes TEXT,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (type_id) REFERENCES event_types(id) ON DELETE SET NULL,
    FOREIGN KEY (organizer_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_start_datetime (start_datetime),
    INDEX idx_end_datetime (end_datetime),
    INDEX idx_status (status),
    FULLTEXT idx_search (title, description, location)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 7. NHẮC VIỆC (REMINDERS)
-- =====================================================
CREATE TABLE reminders (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    due_datetime DATETIME NOT NULL,
    priority ENUM('low', 'normal', 'high', 'urgent') DEFAULT 'normal',
    status ENUM('pending', 'completed', 'cancelled', 'overdue') DEFAULT 'pending',
    assigned_to INT NOT NULL,
    created_by INT,
    reminder_before_minutes INT DEFAULT 15,
    is_recurring BOOLEAN DEFAULT FALSE,
    recurrence_rule TEXT,
    completed_at TIMESTAMP NULL,
    tags VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_due_datetime (due_datetime),
    INDEX idx_status (status),
    INDEX idx_assigned_to (assigned_to)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 8. VĂN BẢN PHÁP LÝ
-- =====================================================
CREATE TABLE legal_documents (
    id INT AUTO_INCREMENT PRIMARY KEY,
    document_number VARCHAR(100) NOT NULL,
    title VARCHAR(500) NOT NULL,
    type ENUM('law', 'decree', 'circular', 'decision', 'instruction', 'guideline') NOT NULL,
    issuing_authority VARCHAR(255) NOT NULL,
    issue_date DATE NOT NULL,
    effective_date DATE,
    expiry_date DATE,
    status ENUM('active', 'amended', 'repealed', 'suspended') DEFAULT 'active',
    subject_area VARCHAR(255),
    summary TEXT,
    content LONGTEXT,
    file_path VARCHAR(500),
    file_size INT DEFAULT 0,
    keywords VARCHAR(500),
    related_documents JSON, -- Array ID các văn bản liên quan
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_document_number (document_number),
    INDEX idx_type (type),
    INDEX idx_issue_date (issue_date),
    INDEX idx_status (status),
    FULLTEXT idx_search (title, summary, content, keywords)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 9. CÔNG TÁC KHẢO THÍ
-- =====================================================

-- Bảng môn học/khóa học
CREATE TABLE courses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    course_code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    credits INT DEFAULT 0,
    semester VARCHAR(20),
    academic_year VARCHAR(20),
    lecturer_id INT,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (lecturer_id) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_course_code (course_code),
    INDEX idx_semester (semester),
    INDEX idx_academic_year (academic_year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Bảng kỳ thi
CREATE TABLE exams (
    id INT AUTO_INCREMENT PRIMARY KEY,
    exam_code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    course_id INT,
    exam_date DATE NOT NULL,
    start_time TIME NOT NULL,
    duration_minutes INT DEFAULT 90,
    room VARCHAR(100),
    type ENUM('midterm', 'final', 'makeup', 'special') DEFAULT 'final',
    max_score DECIMAL(5,2) DEFAULT 100,
    status ENUM('scheduled', 'ongoing', 'completed', 'cancelled') DEFAULT 'scheduled',
    supervisor_ids JSON, -- Array ID giám thị
    instructions TEXT,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_exam_code (exam_code),
    INDEX idx_exam_date (exam_date),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 10. THÔNG BÁO SYSTEM
-- =====================================================
CREATE TABLE notifications (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    type ENUM('info', 'success', 'warning', 'error') DEFAULT 'info',
    target_user_id INT, -- NULL = broadcast to all
    sender_id INT,
    is_read BOOLEAN DEFAULT FALSE,
    read_at TIMESTAMP NULL,
    action_url VARCHAR(500),
    expires_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (target_user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_target_user (target_user_id),
    INDEX idx_is_read (is_read),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- 11. LOG ACTIVITIES (Theo dõi hoạt động)
-- =====================================================
CREATE TABLE activity_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    action VARCHAR(100) NOT NULL,
    table_name VARCHAR(50),
    record_id INT,
    old_values JSON,
    new_values JSON,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    
    INDEX idx_user_id (user_id),
    INDEX idx_action (action),
    INDEX idx_table_name (table_name),
    INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================
-- DỮ LIỆU MẪU (SAMPLE DATA)
-- =====================================================

-- Thêm user admin mặc định
INSERT INTO users (username, email, password, full_name, role, position, phone) VALUES
('admin', 'admin@khoa-anninh.edu.vn', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Quản trị viên', 'admin', 'Trưởng khoa', '0123456789'),
('locB1', 'xzxzc@gmail.com', '$2y$10$abcdefghijklmnopqrstuvwxyz1234567890ABCDEFGHIJKLMNOP', 'Lộc B1', 'staff', 'Giảng viên', '0987654321');

-- Loại văn bản
INSERT INTO document_types (name, code, description) VALUES
('Công văn', 'CV', 'Công văn hành chính'),
('Thông báo', 'TB', 'Thông báo nội bộ'),
('Quyết định', 'QD', 'Quyết định hành chính'),
('Hướng dẫn', 'HD', 'Văn bản hướng dẫn'),
('Báo cáo', 'BC', 'Báo cáo công tác');

-- Chức vụ
INSERT INTO positions (name, code, level, description) VALUES
('Trưởng khoa', 'TK', 1, 'Trưởng khoa'),
('Phó trưởng khoa', 'PTK', 2, 'Phó trưởng khoa'),
('Trưởng bộ môn', 'TBM', 3, 'Trưởng bộ môn'),
('Giảng viên chính', 'GVC', 4, 'Giảng viên chính'),
('Giảng viên', 'GV', 5, 'Giảng viên'),
('Thư ký', 'TK', 6, 'Thư ký khoa');

-- Bộ môn
INSERT INTO departments (name, code, description) VALUES
('Khoa An ninh điều tra', 'KANDI', 'Khoa An ninh điều tra - Trường Đại học An ninh nhân dân'),
('Bộ môn Điều tra hình sự', 'BMDIHS', 'Bộ môn Điều tra hình sự'),
('Bộ môn An ninh kinh tế', 'BMANKT', 'Bộ môn An ninh kinh tế'),
('Bộ môn Pháp luật', 'BMPL', 'Bộ môn Pháp luật');

-- Loại tài sản
INSERT INTO asset_categories (name, code, description, depreciation_rate) VALUES
('Máy tính', 'MT', 'Máy tính để bàn, laptop', 20.00),
('Thiết bị văn phòng', 'TBVP', 'Máy in, máy photocopy, máy fax', 15.00),
('Nội thất', 'NT', 'Bàn ghế, tủ sách, tủ hồ sơ', 10.00),
('Thiết bị giảng dạy', 'TBGD', 'Máy chiếu, bảng thông minh', 12.00);

-- Cấp đề tài nghiên cứu
INSERT INTO research_levels (name, code, funding_limit, duration_months) VALUES
('Cấp khoa', 'CK', 10000000, 12),
('Cấp trường', 'CT', 50000000, 24),
('Cấp bộ', 'CB', 200000000, 36),
('Cấp nhà nước', 'CNN', 1000000000, 48);

-- Lĩnh vực nghiên cứu
INSERT INTO research_fields (name, code, description) VALUES
('An ninh quốc gia', 'ANQG', 'Nghiên cứu về an ninh quốc gia'),
('Điều tra hình sự', 'DIHS', 'Nghiên cứu về điều tra hình sự'),
('Pháp luật hình sự', 'PLHS', 'Nghiên cứu pháp luật hình sự'),
('Công nghệ điều tra', 'CGDI', 'Ứng dụng công nghệ trong điều tra');

-- Loại sự kiện
INSERT INTO event_types (name, code, color, description) VALUES
('Họp khoa', 'HK', '#3B82F6', 'Họp ban chủ nhiệm khoa'),
('Hội nghị', 'HN', '#10B981', 'Hội nghị, hội thảo khoa học'),
('Đào tạo', 'DT', '#F59E0B', 'Khóa đào tạo, tập huấn'),
('Thi cử', 'TC', '#EF4444', 'Lịch thi, kiểm tra'),
('Sự kiện khác', 'SK', '#8B5CF6', 'Các sự kiện khác');

SET FOREIGN_KEY_CHECKS = 1;

-- Tạo VIEW để dễ truy vấn
CREATE VIEW v_staff_full AS
SELECT 
    s.*,
    u.username,
    u.email as user_email,
    u.role,
    p.name as position_name,
    d.name as department_name
FROM staff s
LEFT JOIN users u ON s.user_id = u.id
LEFT JOIN positions p ON s.position_id = p.id  
LEFT JOIN departments d ON s.department_id = d.id;

-- Trigger để tự động cập nhật current_value cho assets (khấu hao)
DELIMITER $$
CREATE TRIGGER asset_depreciation_update 
BEFORE UPDATE ON assets
FOR EACH ROW
BEGIN
    DECLARE depreciation_rate DECIMAL(5,2);
    DECLARE months_used INT;
    
    SELECT ac.depreciation_rate INTO depreciation_rate
    FROM asset_categories ac 
    WHERE ac.id = NEW.category_id;
    
    SET months_used = TIMESTAMPDIFF(MONTH, NEW.purchase_date, CURDATE());
    
    IF months_used > 0 AND depreciation_rate > 0 THEN
        SET NEW.current_value = NEW.purchase_price * 
            POWER(1 - (depreciation_rate / 100), months_used / 12);
    END IF;
END$$
DELIMITER ;

-- Trigger log activity
DELIMITER $$
CREATE TRIGGER users_activity_log 
AFTER UPDATE ON users
FOR EACH ROW
BEGIN
    INSERT INTO activity_logs (user_id, action, table_name, record_id, old_values, new_values)
    VALUES (NEW.id, 'UPDATE', 'users', NEW.id, 
            JSON_OBJECT('username', OLD.username, 'email', OLD.email),
            JSON_OBJECT('username', NEW.username, 'email', NEW.email));
END$$
DELIMITER ;