<?php
// Hiển thị lỗi PHP để debug  
error_reporting(E_ALL);
ini_set('display_errors', 1);

/**
 * config.php
 * Tệp cấu hình kết nối MySQL dùng mysqli.
 * Thay đổi các hằng số bên dưới nếu cần triển khai ở môi trường khác.
 */

// Thông tin kết nối mặc định cho XAMPP
define('DB_HOST', 'localhost');
define('DB_USER', 'root');
// Mật khẩu root mặc định XAMPP thường để trống
define('DB_PASS', '');
// Đổi tên DB khớp với script database.sql
define('DB_NAME', 'quan_ly_cong_viec');

// SỬA LỖI: mysqli_report thay vì mysqli_set_exception_handler
mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

/**
 * Hàm trả về đối tượng kết nối mysqli.
 * Sử dụng singleton đơn giản để tránh tạo nhiều kết nối lặp.
 */
function db() {
    static $conn = null;
    if ($conn === null) {
        try {
            // Thử kết nối MySQL
            try {
                $tmp = new mysqli(DB_HOST, DB_USER, DB_PASS);
            } catch (Throwable $exPrimary) {
                // Thử lại bằng 127.0.0.1 nếu 'localhost' thất bại
                if (DB_HOST === 'localhost') {
                    error_log('[config.php] Primary host localhost failed, retry 127.0.0.1: '.$exPrimary->getMessage());
                    $tmp = new mysqli('127.0.0.1', DB_USER, DB_PASS);
                } else {
                    throw $exPrimary;
                }
            }
            $tmp->set_charset('utf8mb4');
            $dbSafe = $tmp->real_escape_string(DB_NAME);
            $tmp->query("CREATE DATABASE IF NOT EXISTS `$dbSafe` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
            $tmp->select_db(DB_NAME);
            $tmp->autocommit(true);
            $conn = $tmp;
            if (!defined('DB_ONLINE')) define('DB_ONLINE', true);
            ensureSchema($conn); // tạo bảng nếu thiếu
        } catch (Throwable $e) {
            // Ghi log và kích hoạt chế độ offline (không có MySQL)
            error_log('[config.php] MySQL connection failed: '.$e->getMessage());
            if (!defined('DB_ONLINE')) define('DB_ONLINE', false);
            $GLOBALS['DB_CONNECTION_ERROR'] = $e->getMessage();
            // Trả về một đối tượng giả đơn giản để tránh fatal nếu nơi khác gọi
            $conn = new class($e->getMessage()) {
                public $connect_errno = 2002; // mã kết nối từ chối
                public $connect_error;
                public function __construct($err){ $this->connect_error = $err; }
                public function query($sql){ return false; }
                public function prepare($sql){ throw new Exception('Database offline'); }
                public function set_charset($c) { /* noop */ }
                public function real_escape_string($s){ return addslashes($s); }
            };
        }
    } else {
        // Nếu trước đó online thì kiểm tra lại kết nối
        if (defined('DB_ONLINE') && DB_ONLINE === true) {
            try {
                $res = $conn->query('SELECT 1');
                if ($res === false) { throw new Exception('Lost connection'); }
            } catch (Throwable $e) {
                // Thử reconnect một lần
                try {
                    $tmp = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME);
                    $tmp->set_charset('utf8mb4');
                    $conn = $tmp;
                } catch (Throwable $e2) {
                    error_log('[config.php] Reconnect failed: '.$e2->getMessage());
                    if (!defined('DB_ONLINE')) define('DB_ONLINE', false);
                    $GLOBALS['DB_CONNECTION_ERROR'] = $e2->getMessage();
                }
            }
        }
    }
    return $conn; // có thể là mysqli hoặc đối tượng giả
}

/**
 * ensureSchema: nếu thiếu bảng cốt lõi (users) sẽ thực thi phần tạo bảng từ database.sql.
 * An toàn: bỏ qua các lệnh DROP DATABASE/CREATE DATABASE/USE.
 */
function ensureSchema(mysqli $conn): void {
    $haveUsers = false;
    try {
        $check = $conn->query("SHOW TABLES LIKE 'users'");
        if ($check && $check->num_rows) { $haveUsers = true; }
        $file = __DIR__ . '/database.sql';
        if (is_readable($file)) {
            $sql = file_get_contents($file);
            $lines = explode("\n", $sql);
            $filtered = [];
            foreach ($lines as $ln) {
                $trim = ltrim($ln);
                if (stripos($trim, 'DROP DATABASE') === 0) continue;
                if (stripos($trim, 'CREATE DATABASE') === 0) continue;
                if (stripos($trim, 'USE ') === 0) continue;
                if (stripos($trim,'DELIMITER ') === 0) break; // dừng trước triggers
                $filtered[] = $ln;
            }
            $exec = implode("\n", $filtered);
            try {
                if ($conn->multi_query($exec)) {
                    while ($conn->more_results() && $conn->next_result()) { /* flush */ }
                }
            } catch (Throwable $e) {
                error_log('[ensureSchema.multi_query] '.$e->getMessage());
            }
            if(!$haveUsers){
                $chk = $conn->query("SHOW TABLES LIKE 'users'");
                $haveUsers = ($chk && $chk->num_rows>0);
            }
        }
    } catch (Throwable $e) {
        error_log('[ensureSchema.read] '.$e->getMessage());
    }
    if (!$haveUsers) {
        try {
            $coreSql = "CREATE TABLE IF NOT EXISTS users (\n".
                " id INT AUTO_INCREMENT PRIMARY KEY,\n".
                " username VARCHAR(50) NOT NULL UNIQUE,\n".
                " email VARCHAR(100) NOT NULL UNIQUE,\n".
                " password VARCHAR(255) NOT NULL,\n".
                " full_name VARCHAR(100) DEFAULT NULL,\n".
                " phone VARCHAR(20) DEFAULT NULL,\n".
                " position VARCHAR(100) DEFAULT NULL,\n".
                " department VARCHAR(100) DEFAULT 'Khoa An ninh điều tra',\n".
                " role ENUM('admin','staff','user') DEFAULT 'user',\n".
                " avatar_url VARCHAR(255) DEFAULT NULL,\n".
                " is_active BOOLEAN DEFAULT TRUE,\n".
                " last_login TIMESTAMP NULL,\n".
                " created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,\n".
                " updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,\n".
                " INDEX idx_username (username), INDEX idx_email (email), INDEX idx_role (role), INDEX idx_active (is_active)\n".
                ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci";
            $conn->query($coreSql);
            $exists = $conn->query("SELECT id FROM users WHERE username='admin' LIMIT 1");
            if ($exists && !$exists->num_rows) {
                $pwd = password_hash('admin123', PASSWORD_DEFAULT);
                $conn->query("INSERT INTO users (username,email,password,full_name,role) VALUES ('admin','admin@khoa-anninh.edu.vn','$pwd','Quản trị viên','admin')");
            }
        } catch (Throwable $e) {
            error_log('[ensureSchema.fallback] '.$e->getMessage());
        }
    }

    // Fallback tạo bảng documents nếu chưa có (tối giản nhưng đủ cho API)
    try {
        $chkDocs = $conn->query("SHOW TABLES LIKE 'documents'");
        if (!$chkDocs || !$chkDocs->num_rows) {
            // document_types trước
            $conn->query("CREATE TABLE IF NOT EXISTS document_types (\n".
                " id INT AUTO_INCREMENT PRIMARY KEY,\n".
                " name VARCHAR(100) NOT NULL,\n".
                " code VARCHAR(20) NOT NULL UNIQUE,\n".
                " description TEXT,\n".
                " is_active BOOLEAN DEFAULT TRUE,\n".
                " created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP\n".
                ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
            // Seed nếu rỗng
            $seedCheck = $conn->query("SELECT id FROM document_types LIMIT 1");
            if ($seedCheck && !$seedCheck->num_rows) {
                $conn->query("INSERT INTO document_types (name,code,description) VALUES \n".
                    "('Công văn','CV','Công văn hành chính'),\n".
                    "('Thông báo','TB','Thông báo nội bộ'),\n".
                    "('Quyết định','QD','Quyết định'),\n".
                    "('Hướng dẫn','HD','Hướng dẫn'),\n".
                    "('Báo cáo','BC','Báo cáo công tác')");
            }
            $conn->query("CREATE TABLE IF NOT EXISTS documents (\n".
                " id INT AUTO_INCREMENT PRIMARY KEY,\n".
                " document_number VARCHAR(50) NOT NULL,\n".
                " title VARCHAR(255) NOT NULL,\n".
                " type_id INT NULL,\n".
                " direction ENUM('incoming','outgoing') NOT NULL,\n".
                " sender VARCHAR(255),\n".
                " receiver VARCHAR(255),\n".
                " content TEXT,\n".
                " document_date DATE NOT NULL,\n".
                " received_date DATE NULL,\n".
                " priority ENUM('low','normal','high','urgent') DEFAULT 'normal',\n".
                " status ENUM('draft','pending','approved','rejected','archived') DEFAULT 'pending',\n".
                " file_path VARCHAR(500),\n".
                " file_size INT DEFAULT 0,\n".
                " created_by INT NULL,\n".
                " assigned_to INT NULL,\n".
                " notes TEXT,\n".
                " tags VARCHAR(500),\n".
                " created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,\n".
                " updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,\n".
                " INDEX idx_document_number (document_number),\n".
                " INDEX idx_direction (direction),\n".
                " INDEX idx_document_date (document_date),\n".
                " INDEX idx_status (status),\n".
                " INDEX idx_priority (priority)\n".
                ") ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
        }
    } catch (Throwable $e) {
        error_log('[ensureSchema.docsFallback] '.$e->getMessage());
    }
}

/**
 * Hàm helper để lọc dữ liệu output an toàn.
 */
function e(string $s): string { 
    return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); 
}
?>
