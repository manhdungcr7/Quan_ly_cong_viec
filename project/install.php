<?php
/**
 * Simple database installer - Cài đặt database và user admin
 * Chạy file này một lần để khởi tạo toàn bộ hệ thống
 */
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Cấu hình kết nối
$config = [
    'host' => 'localhost',
    'user' => 'root', 
    'pass' => '',
    'dbname' => 'quan_ly_cong_viec'
];

// Thử kết nối với nhiều host và port
$hosts = ['localhost', '127.0.0.1', '::1'];
$ports = [3306, 3307, 3308];
$conn = null;

echo '<h1>🔧 Cài đặt Database - Khoa An ninh điều tra</h1>';

foreach ($hosts as $host) {
    foreach ($ports as $port) {
        try {
            echo "<p>Đang thử kết nối $host:$port...</p>";
            $conn = new mysqli($host, $config['user'], $config['pass'], '', $port);
            if ($conn && !$conn->connect_error) {
                echo "<p style='color:green'>✅ Kết nối thành công: $host:$port</p>";
                $config['host'] = $host;
                $config['port'] = $port;
                break 2;
            }
        } catch (Exception $e) {
            echo "<p style='color:orange'>⚠️ $host:$port - " . $e->getMessage() . "</p>";
        }
    }
}

if (!$conn || $conn->connect_error) {
    echo '<h2 style="color:red">❌ Không thể kết nối MySQL</h2>';
    echo '<p>Vui lòng:</p>';
    echo '<ul>';
    echo '<li>Kiểm tra XAMPP/WAMP đã bật MySQL chưa</li>';
    echo '<li>Xem MySQL đang chạy port nào (thường 3306)</li>';
    echo '<li>Kiểm tra user/password (mặc định: root/trống)</li>';
    echo '</ul>';
    exit;
}

$conn->set_charset('utf8mb4');

// Xử lý tablespace bị treo - Force recreate database
echo '<h2>📂 Tạo Database (Force Clean)</h2>';
$dbname = $conn->real_escape_string($config['dbname']);

// Drop database hoàn toàn để tránh tablespace conflict
echo "<p>🗑️ Xóa database cũ nếu có...</p>";
$conn->query("DROP DATABASE IF EXISTS `$dbname`");

// Tạo database mới
echo "<p>📁 Tạo database mới...</p>";
$result = $conn->query("CREATE DATABASE `$dbname` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
if ($result) {
    echo "<p style='color:green'>✅ Database '$dbname' đã tạo mới</p>";
} else {
    echo "<p style='color:red'>❌ Lỗi tạo database: " . $conn->error . "</p>";
    exit;
}

$conn->select_db($dbname);

// Tạo bảng users với tên tạm thời để tránh tablespace conflict
echo '<h2>👥 Tạo bảng Users</h2>';

// Tạo bảng với tên tạm thời trước
$userTableSQL = "CREATE TABLE users_new (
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
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci";

if ($conn->query($userTableSQL)) {
    echo "<p style='color:green'>✅ Bảng 'users_new' đã tạo</p>";
    
    // Đổi tên từ users_new thành users
    if ($conn->query("RENAME TABLE users_new TO users")) {
        echo "<p style='color:green'>✅ Đổi tên thành 'users' thành công</p>";
    } else {
        echo "<p style='color:red'>❌ Lỗi đổi tên bảng: " . $conn->error . "</p>";
        exit;
    }
} else {
    echo "<p style='color:red'>❌ Lỗi tạo bảng users: " . $conn->error . "</p>";
    exit;
}

// Tạo user admin
echo '<h2>🔑 Tạo tài khoản Admin</h2>';
$adminExists = $conn->query("SELECT id FROM users WHERE username='admin' LIMIT 1");
if ($adminExists && $adminExists->num_rows > 0) {
    echo "<p style='color:blue'>ℹ️ Tài khoản admin đã tồn tại</p>";
} else {
    $adminPassword = password_hash('admin123', PASSWORD_DEFAULT);
    $stmt = $conn->prepare("INSERT INTO users (username, email, password, full_name, role, position) VALUES (?, ?, ?, ?, ?, ?)");
    $username = 'admin';
    $email = 'admin@khoa-anninh.edu.vn';
    $fullname = 'Quản trị viên hệ thống';
    $role = 'admin';
    $position = 'Trưởng khoa';
    
    $stmt->bind_param('ssssss', $username, $email, $adminPassword, $fullname, $role, $position);
    
    if ($stmt->execute()) {
        echo "<p style='color:green'>✅ Tạo tài khoản admin thành công</p>";
        echo "<p><strong>Thông tin đăng nhập:</strong></p>";
        echo "<ul>";
        echo "<li>Username: <code>admin</code></li>";
        echo "<li>Password: <code>admin123</code></li>";
        echo "</ul>";
    } else {
        echo "<p style='color:red'>❌ Lỗi tạo admin: " . $stmt->error . "</p>";
    }
    $stmt->close();
}

// Tạo các bảng cơ bản khác
echo '<h2>📋 Tạo các bảng cơ bản</h2>';

$basicTables = [
    'documents' => "CREATE TABLE IF NOT EXISTS documents (
        id INT AUTO_INCREMENT PRIMARY KEY,
        document_number VARCHAR(50) NOT NULL,
        title VARCHAR(255) NOT NULL,
        direction ENUM('incoming', 'outgoing') NOT NULL,
        document_date DATE NOT NULL,
        status ENUM('draft', 'pending', 'approved', 'rejected', 'archived') DEFAULT 'pending',
        created_by INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    
    'staff' => "CREATE TABLE IF NOT EXISTS staff (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        staff_code VARCHAR(20) NOT NULL UNIQUE,
        full_name VARCHAR(100) NOT NULL,
        department VARCHAR(100),
        position VARCHAR(100),
        hire_date DATE,
        status ENUM('active', 'inactive', 'retired') DEFAULT 'active',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    
    'assets' => "CREATE TABLE IF NOT EXISTS assets (
        id INT AUTO_INCREMENT PRIMARY KEY,
        asset_code VARCHAR(50) NOT NULL UNIQUE,
        name VARCHAR(255) NOT NULL,
        status ENUM('active', 'maintenance', 'damaged', 'disposed') DEFAULT 'active',
        purchase_date DATE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    
    'schedules' => "CREATE TABLE IF NOT EXISTS schedules (
        id INT AUTO_INCREMENT PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        start_datetime DATETIME NOT NULL,
        end_datetime DATETIME NOT NULL,
        status ENUM('scheduled', 'ongoing', 'completed', 'cancelled') DEFAULT 'scheduled',
        created_by INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4",
    
    'research_projects' => "CREATE TABLE IF NOT EXISTS research_projects (
        id INT AUTO_INCREMENT PRIMARY KEY,
        project_code VARCHAR(50) NOT NULL UNIQUE,
        title VARCHAR(500) NOT NULL,
        status ENUM('proposal', 'approved', 'ongoing', 'completed') DEFAULT 'proposal',
        start_date DATE,
        end_date DATE,
        created_by INT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4"
];

$created = 0;
foreach ($basicTables as $tableName => $sql) {
    if ($conn->query($sql)) {
        echo "<p style='color:green'>✅ Bảng '$tableName'</p>";
        $created++;
    } else {
        echo "<p style='color:red'>❌ Lỗi tạo '$tableName': " . $conn->error . "</p>";
    }
}

echo "<p><strong>Đã tạo $created bảng cơ bản</strong></p>";

// Cập nhật file config.php
echo '<h2>⚙️ Cập nhật cấu hình</h2>';
$configPath = __DIR__ . '/config.php';
$newConfigContent = "<?php
// Auto-generated config from installer
error_reporting(E_ALL);
ini_set('display_errors', 1);

define('DB_HOST', '{$config['host']}');
define('DB_USER', '{$config['user']}');
define('DB_PASS', '{$config['pass']}');
define('DB_NAME', '{$config['dbname']}');
define('DB_PORT', " . ($config['port'] ?? 3306) . ");

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

function db() {
    static \$conn = null;
    if (\$conn === null) {
        try {
            \$tmp = new mysqli(DB_HOST, DB_USER, DB_PASS, DB_NAME, DB_PORT);
            \$tmp->set_charset('utf8mb4');
            \$conn = \$tmp;
            if (!defined('DB_ONLINE')) define('DB_ONLINE', true);
        } catch (Throwable \$e) {
            error_log('[config.php] MySQL connection failed: '.\$e->getMessage());
            if (!defined('DB_ONLINE')) define('DB_ONLINE', false);
            \$GLOBALS['DB_CONNECTION_ERROR'] = \$e->getMessage();
            \$conn = new class(\$e->getMessage()) {
                public \$connect_errno = 2002;
                public \$connect_error;
                public function __construct(\$err){ \$this->connect_error = \$err; }
                public function query(\$sql){ return false; }
                public function prepare(\$sql){ throw new Exception('Database offline'); }
            };
        }
    }
    return \$conn;
}

function e(string \$s): string { 
    return htmlspecialchars(\$s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); 
}
?>";

if (file_put_contents($configPath, $newConfigContent)) {
    echo "<p style='color:green'>✅ Đã cập nhật config.php</p>";
} else {
    echo "<p style='color:orange'>⚠️ Không thể ghi config.php (quyền file?)</p>";
}

$conn->close();

echo '<h2>🎉 Hoàn tất cài đặt!</h2>';
echo '<div style="background:#f0f9ff;border:1px solid #0284c7;padding:15px;border-radius:8px;margin:20px 0">';
echo '<h3>✅ Hệ thống đã sẵn sàng</h3>';
echo '<p><strong>Bước tiếp theo:</strong></p>';
echo '<ol>';
echo '<li><a href="../index.php" target="_blank">Mở trang đăng nhập</a></li>';
echo '<li>Đăng nhập với: <code>admin</code> / <code>admin123</code></li>';
echo '<li>Vào dashboard để bắt đầu sử dụng</li>';
echo '</ol>';
echo '<p><em>Lưu ý: Xóa file install.php này sau khi cài đặt thành công để bảo mật.</em></p>';
echo '</div>';
?>
