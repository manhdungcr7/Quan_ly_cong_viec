<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\init_database.php
header('Content-Type: text/html; charset=utf-8');

echo "<h1>🚀 Khởi tạo Database - Quản lý Công việc</h1>";
echo "<style>body{font-family:Arial,sans-serif;margin:20px;} .result{margin:10px 0;padding:10px;border-radius:4px;} .success{background:#dcfce7;color:#166534;} .error{background:#fef2f2;color:#dc2626;} .info{background:#eff6ff;color:#1d4ed8;} pre{background:#f9fafb;padding:10px;border-radius:4px;overflow-x:auto;font-size:12px;}</style>";

require_once __DIR__ . '/config.php';

try {
    echo "<div class='result info'>🔄 Đang kết nối database...</div>";

    // Kết nối database
    $conn = db();
    echo "<div class='result success'>✅ Kết nối database thành công</div>";

    // Kiểm tra database hiện tại
    $result = $conn->query("SELECT DATABASE() as current_db");
    $row = $result->fetch_assoc();
    echo "<div class='result info'>📊 Database hiện tại: <strong>{$row['current_db']}</strong></div>";

    // Liệt kê các bảng hiện có
    $tablesResult = $conn->query("SHOW TABLES");
    $existingTables = [];
    while ($row = $tablesResult->fetch_array()) {
        $existingTables[] = $row[0];
    }

    echo "<div class='result info'>📋 Bảng hiện có: <strong>" . count($existingTables) . "</strong> bảng</div>";
    if (!empty($existingTables)) {
        echo "<pre>";
        foreach ($existingTables as $table) {
            echo "- $table\n";
        }
        echo "</pre>";
    }

    // Tạo các bảng cần thiết
    echo "<div class='result info'>🔨 Đang tạo các bảng cần thiết...</div>";

    $tables = [
        'users' => "CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            username VARCHAR(50) NOT NULL UNIQUE,
            email VARCHAR(100) NOT NULL UNIQUE,
            password VARCHAR(255) NOT NULL,
            full_name VARCHAR(100) DEFAULT NULL,
            phone VARCHAR(20) DEFAULT NULL,
            position VARCHAR(100) DEFAULT NULL,
            department VARCHAR(100) DEFAULT 'Khoa An ninh điều tra',
            role ENUM('admin','staff','user') DEFAULT 'user',
            avatar_url VARCHAR(255) DEFAULT NULL,
            is_active BOOLEAN DEFAULT TRUE,
            last_login TIMESTAMP NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_username (username),
            INDEX idx_email (email),
            INDEX idx_role (role),
            INDEX idx_active (is_active)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        'document_types' => "CREATE TABLE IF NOT EXISTS document_types (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            code VARCHAR(20) NOT NULL UNIQUE,
            description TEXT,
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        'documents' => "CREATE TABLE IF NOT EXISTS documents (
            id INT AUTO_INCREMENT PRIMARY KEY,
            document_number VARCHAR(50) NOT NULL,
            title VARCHAR(255) NOT NULL,
            type_id INT,
            direction ENUM('incoming','outgoing') NOT NULL,
            sender VARCHAR(255),
            receiver VARCHAR(255),
            content TEXT,
            document_date DATE NOT NULL,
            received_date DATE,
            priority ENUM('low','normal','high','urgent') DEFAULT 'normal',
            status ENUM('draft','pending','approved','rejected','archived') DEFAULT 'pending',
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
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        'staff' => "CREATE TABLE IF NOT EXISTS staff (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NOT NULL,
            staff_code VARCHAR(20) NOT NULL UNIQUE,
            full_name VARCHAR(100) NOT NULL,
            phone VARCHAR(20),
            email VARCHAR(100),
            position_id INT,
            department_id INT,
            hire_date DATE,
            salary DECIMAL(15,2),
            address TEXT,
            notes TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            INDEX idx_staff_code (staff_code),
            INDEX idx_user_id (user_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        'assets' => "CREATE TABLE IF NOT EXISTS assets (
            id INT AUTO_INCREMENT PRIMARY KEY,
            asset_code VARCHAR(50) NOT NULL UNIQUE,
            name VARCHAR(255) NOT NULL,
            category_id INT,
            description TEXT,
            purchase_date DATE,
            purchase_price DECIMAL(15,2),
            current_value DECIMAL(15,2),
            supplier VARCHAR(255),
            location VARCHAR(255),
            status ENUM('active','inactive','maintenance','disposed') DEFAULT 'active',
            assigned_to INT,
            warranty_expiry DATE,
            serial_number VARCHAR(100),
            notes TEXT,
            created_by INT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
            FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
            INDEX idx_asset_code (asset_code),
            INDEX idx_status (status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        'exams' => "CREATE TABLE IF NOT EXISTS exams (
            id INT AUTO_INCREMENT PRIMARY KEY,
            exam_code VARCHAR(50) NOT NULL UNIQUE,
            title VARCHAR(255) NOT NULL,
            subject_id INT,
            exam_date DATE NOT NULL,
            duration INT DEFAULT 120,
            total_marks DECIMAL(5,2) DEFAULT 100,
            passing_marks DECIMAL(5,2) DEFAULT 50,
            status ENUM('scheduled','ongoing','completed','cancelled') DEFAULT 'scheduled',
            notes TEXT,
            created_by INT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
            INDEX idx_exam_code (exam_code),
            INDEX idx_exam_date (exam_date),
            INDEX idx_status (status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        'handbook' => "CREATE TABLE IF NOT EXISTS handbook (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            content LONGTEXT,
            category VARCHAR(100),
            version VARCHAR(20) DEFAULT '1.0',
            status ENUM('draft','published','archived') DEFAULT 'draft',
            file_path VARCHAR(500),
            tags VARCHAR(500),
            created_by INT,
            updated_by INT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
            FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
            FULLTEXT idx_search (title, content, category)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        'research_projects' => "CREATE TABLE IF NOT EXISTS research_projects (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT,
            principal_investigator_id INT,
            level_id INT,
            field_id INT,
            start_date DATE,
            end_date DATE,
            budget DECIMAL(15,2),
            status ENUM('planning','active','completed','cancelled') DEFAULT 'planning',
            progress INT DEFAULT 0,
            notes TEXT,
            created_by INT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (principal_investigator_id) REFERENCES users(id) ON DELETE SET NULL,
            FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
            INDEX idx_status (status),
            INDEX idx_start_date (start_date),
            FULLTEXT idx_search (title, description)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        'projects' => "CREATE TABLE IF NOT EXISTS projects (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            description TEXT,
            manager_id INT,
            start_date DATE,
            end_date DATE,
            budget DECIMAL(15,2),
            status ENUM('planning','active','on_hold','completed','cancelled') DEFAULT 'planning',
            priority ENUM('low','normal','high','urgent') DEFAULT 'normal',
            progress INT DEFAULT 0,
            notes TEXT,
            created_by INT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (manager_id) REFERENCES users(id) ON DELETE SET NULL,
            FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
            INDEX idx_status (status),
            INDEX idx_priority (priority),
            INDEX idx_start_date (start_date),
            FULLTEXT idx_search (name, description)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        'schedules' => "CREATE TABLE IF NOT EXISTS schedules (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT,
            type_id INT,
            start_datetime DATETIME NOT NULL,
            end_datetime DATETIME NOT NULL,
            location VARCHAR(255),
            organizer_id INT,
            attendees TEXT,
            status ENUM('scheduled','confirmed','cancelled','completed') DEFAULT 'scheduled',
            priority ENUM('low','normal','high','urgent') DEFAULT 'normal',
            notes TEXT,
            created_by INT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (organizer_id) REFERENCES users(id) ON DELETE SET NULL,
            FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
            INDEX idx_start_datetime (start_datetime),
            INDEX idx_end_datetime (end_datetime),
            INDEX idx_status (status),
            INDEX idx_priority (priority)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        'reminders' => "CREATE TABLE IF NOT EXISTS reminders (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT,
            due_datetime DATETIME NOT NULL,
            priority ENUM('low','normal','high','urgent') DEFAULT 'normal',
            status ENUM('pending','completed','overdue','cancelled') DEFAULT 'pending',
            assigned_to INT,
            created_by INT,
            category VARCHAR(100),
            notes TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL,
            FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
            INDEX idx_due_datetime (due_datetime),
            INDEX idx_status (status),
            INDEX idx_priority (priority),
            INDEX idx_assigned_to (assigned_to)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        'legal_documents' => "CREATE TABLE IF NOT EXISTS legal_documents (
            id INT AUTO_INCREMENT PRIMARY KEY,
            document_number VARCHAR(50) NOT NULL,
            title VARCHAR(255) NOT NULL,
            type VARCHAR(100),
            issue_date DATE,
            effective_date DATE,
            expiry_date DATE,
            status ENUM('draft','active','expired','revoked') DEFAULT 'draft',
            content LONGTEXT,
            file_path VARCHAR(500),
            tags VARCHAR(500),
            created_by INT,
            updated_by INT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
            FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL,
            INDEX idx_document_number (document_number),
            INDEX idx_status (status),
            INDEX idx_issue_date (issue_date),
            FULLTEXT idx_search (title, content, type)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        'positions' => "CREATE TABLE IF NOT EXISTS positions (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            code VARCHAR(20) NOT NULL UNIQUE,
            description TEXT,
            level INT DEFAULT 1,
            department_id INT,
            salary_range_min DECIMAL(15,2),
            salary_range_max DECIMAL(15,2),
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
            INDEX idx_code (code),
            INDEX idx_level (level),
            INDEX idx_active (is_active)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci",

        'departments' => "CREATE TABLE IF NOT EXISTS departments (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(100) NOT NULL,
            code VARCHAR(20) NOT NULL UNIQUE,
            description TEXT,
            head_id INT,
            parent_id INT,
            level INT DEFAULT 1,
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (head_id) REFERENCES users(id) ON DELETE SET NULL,
            FOREIGN KEY (parent_id) REFERENCES departments(id) ON DELETE SET NULL,
            INDEX idx_code (code),
            INDEX idx_level (level),
            INDEX idx_active (is_active)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    ];

    $createdTables = 0;
    foreach ($tables as $tableName => $sql) {
        try {
            $conn->query($sql);
            $createdTables++;
            echo "<div class='result success'>✅ Tạo bảng: <strong>$tableName</strong></div>";
        } catch (Exception $e) {
            echo "<div class='result error'>❌ Lỗi tạo bảng $tableName: " . $e->getMessage() . "</div>";
        }
    }

    // Thêm dữ liệu mẫu
    echo "<div class='result info'>📝 Đang thêm dữ liệu mẫu...</div>";

    // Thêm dữ liệu mẫu cho departments
    $conn->query("INSERT IGNORE INTO departments (name, code, description, level) VALUES 
        ('Khoa An ninh điều tra', 'Khoa_ANDT', 'Khoa An ninh điều tra - Trường Đại học An ninh nhân dân', 1),
        ('Bộ môn Lý thuyết An ninh', 'Bo_mon_LT', 'Bộ môn Lý thuyết An ninh', 2),
        ('Bộ môn Pháp luật Hình sự', 'Bo_mon_PLHS', 'Bộ môn Pháp luật Hình sự', 2),
        ('Bộ môn Kỹ thuật điều tra', 'Bo_mon_KTDT', 'Bộ môn Kỹ thuật điều tra', 2),
        ('Văn phòng Khoa', 'Van_phong', 'Văn phòng Khoa An ninh điều tra', 2)");

    // Thêm dữ liệu mẫu cho positions
    $conn->query("INSERT IGNORE INTO positions (name, code, description, level, salary_range_min, salary_range_max) VALUES 
        ('Trưởng khoa', 'Truong_khoa', 'Trưởng khoa An ninh điều tra', 1, 15000000, 20000000),
        ('Phó trưởng khoa', 'Pho_truong_khoa', 'Phó trưởng khoa An ninh điều tra', 2, 12000000, 15000000),
        ('Trưởng bộ môn', 'Truong_bo_mon', 'Trưởng bộ môn', 3, 10000000, 13000000),
        ('Phó trưởng bộ môn', 'Pho_truong_bo_mon', 'Phó trưởng bộ môn', 3, 8000000, 10000000),
        ('Giảng viên chính', 'Giang_vien_chinh', 'Giảng viên chính', 4, 7000000, 9000000),
        ('Giảng viên', 'Giang_vien', 'Giảng viên', 4, 5000000, 7000000),
        ('Giảng viên thỉnh giảng', 'Giang_vien_thinh_giang', 'Giảng viên thỉnh giảng', 5, 3000000, 5000000),
        ('Cán bộ hành chính', 'Can_bo_hanh_chinh', 'Cán bộ hành chính', 4, 4000000, 6000000),
        ('Nhân viên kỹ thuật', 'Nhan_vien_ky_thuat', 'Nhân viên kỹ thuật', 4, 4000000, 6000000)");

    echo "<div class='result success'>✅ Đã thêm dữ liệu mẫu cho departments và positions</div>";

    // Lấy danh sách bảng cuối cùng
    $finalTablesResult = $conn->query("SHOW TABLES");
    $conn->query("INSERT IGNORE INTO positions (name, code, description, level, department_id) VALUES
        ('Trưởng khoa', 'TK', 'Trưởng khoa An ninh điều tra', 1, 1),
        ('Phó trưởng khoa', 'PTK', 'Phó trưởng khoa An ninh điều tra', 2, 1),
        ('Trưởng bộ môn', 'TBM', 'Trưởng bộ môn', 3, NULL),
        ('Phó trưởng bộ môn', 'PTBM', 'Phó trưởng bộ môn', 4, NULL),
        ('Giảng viên chính', 'GVC', 'Giảng viên chính', 5, NULL),
        ('Giảng viên', 'GV', 'Giảng viên', 6, NULL),
        ('Giảng viên thực tập', 'GVTT', 'Giảng viên thực tập', 7, NULL),
        ('Nhân viên văn phòng', 'NVVP', 'Nhân viên văn phòng khoa', 8, 5),
        ('Thư ký khoa', 'TKY', 'Thư ký khoa', 8, 1)");

    // Admin user
    $adminPassword = password_hash('admin123', PASSWORD_DEFAULT);
    $conn->query("INSERT IGNORE INTO users (username, email, password, full_name, role) VALUES
        ('admin', 'admin@khoa-anninh.edu.vn', '$adminPassword', 'Quản trị viên', 'admin')");

    // Sample staff
    $conn->query("INSERT IGNORE INTO staff (user_id, staff_code, full_name, position_id, department_id, hire_date) VALUES
        (1, 'CB001', 'Nguyễn Văn An', 1, 1, '2020-01-01'),
        (1, 'CB002', 'Trần Thị Bình', 2, 1, '2020-02-01'),
        (1, 'CB003', 'Lê Văn Cường', 3, 2, '2020-03-01')");

    // Sample document
    $conn->query("INSERT IGNORE INTO documents (document_number, title, direction, document_date, status, created_by) VALUES
        ('001/2025', 'Văn bản mẫu', 'incoming', '2025-08-31', 'pending', 1)");

    echo "<div class='result success'>✅ Đã thêm dữ liệu mẫu</div>";

    // Kiểm tra lại sau khi tạo
    $finalTablesResult = $conn->query("SHOW TABLES");
    $finalTables = [];
    while ($row = $finalTablesResult->fetch_array()) {
        $finalTables[] = $row[0];
    }

    echo "<div class='result success'>🎉 Hoàn thành! Đã tạo <strong>" . count($finalTables) . "</strong> bảng trong database</div>";

    echo "<div class='result info'>📋 Danh sách bảng cuối cùng:</div>";
    echo "<pre>";
    foreach ($finalTables as $table) {
        echo "- $table\n";
    }
    echo "</pre>";

    echo "<hr>";
    echo "<div class='result info'>";
    echo "<h3>🔗 Links để test:</h3>";
    echo "<ul>";
    echo "<li><a href='/project/test_apis.php' target='_blank'>Test API Status</a></li>";
    echo "<li><a href='/project/demo_database_integration.html' target='_blank'>Demo Page</a></li>";
    echo "<li><a href='/project/quick_test.php' target='_blank'>Quick Test</a></li>";
    echo "<li><a href='http://localhost/phpmyadmin/index.php?route=/database/structure&db=quan_ly_cong_viec' target='_blank'>phpMyAdmin</a></li>";
    echo "</ul>";
    echo "</div>";

} catch (Exception $e) {
    echo "<div class='result error'>❌ Lỗi: " . $e->getMessage() . "</div>";
    echo "<div class='result info'>💡 Kiểm tra:<br>";
    echo "- MySQL server có đang chạy không?<br>";
    echo "- Thông tin đăng nhập database đúng không?<br>";
    echo "- User 'root' có quyền tạo database không?</div>";
}
?>
