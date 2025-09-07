<?php
/**
 * fix_database.php - Khắc phục lỗi database và tạo bảng users
 */
error_reporting(E_ALL);
ini_set('display_errors', 1);

echo "<h2>🔧 Fix Database - Khắc phục cơ sở dữ liệu</h2>\n";
echo "<style>
body { font-family: Arial, sans-serif; margin: 20px; }
.success { color: #059669; }
.error { color: #dc2626; }
.info { color: #2563eb; }
.code { background: #f3f4f6; padding: 10px; border-radius: 4px; margin: 10px 0; }
</style>\n";

try {
    // Kết nối MySQL cơ bản
    define('DB_HOST', 'localhost');
    define('DB_USER', 'root');
    define('DB_PASS', '');
    define('DB_NAME', 'quan_ly_cong_viec');
    
    $conn = new mysqli(DB_HOST, DB_USER, DB_PASS);
    
    if ($conn->connect_error) {
        die("<p class='error'>❌ Lỗi kết nối MySQL: " . $conn->connect_error . "</p>");
    }
    
    echo "<p class='success'>✅ Kết nối MySQL thành công</p>\n";
    
    // Tạo database
    $conn->query("CREATE DATABASE IF NOT EXISTS `" . DB_NAME . "` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    $conn->select_db(DB_NAME);
    
    echo "<p class='success'>✅ Database '" . DB_NAME . "' đã sẵn sàng</p>\n";
    
    // Drop bảng users cũ nếu bị hỏng
    $conn->query("DROP TABLE IF EXISTS users");
    echo "<p class='info'>🗑️ Đã xóa bảng users cũ (nếu có)</p>\n";
    
    // Tạo bảng users với cú pháp chính xác
    $usersSql = "CREATE TABLE users (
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
    
    if ($conn->query($usersSql)) {
        echo "<p class='success'>✅ Bảng 'users' đã được tạo thành công</p>\n";
    } else {
        echo "<p class='error'>❌ Lỗi tạo bảng users: " . $conn->error . "</p>\n";
        exit;
    }
    
    // Tạo user admin
    $adminPassword = password_hash('admin123', PASSWORD_DEFAULT);
    $adminSql = "INSERT INTO users (username, email, password, full_name, role, department, is_active) 
                 VALUES ('admin', 'admin@khoa-anninh.edu.vn', ?, 'Quản trị viên', 'admin', 'Khoa An ninh điều tra', 1)";
    
    $stmt = $conn->prepare($adminSql);
    $stmt->bind_param('s', $adminPassword);
    
    if ($stmt->execute()) {
        echo "<p class='success'>✅ User admin đã được tạo</p>\n";
        echo "<div class='code'>
        <strong>Thông tin đăng nhập:</strong><br>
        Username: <strong>admin</strong><br>
        Password: <strong>admin123</strong><br>
        Email: admin@khoa-anninh.edu.vn
        </div>\n";
    } else {
        echo "<p class='error'>❌ Lỗi tạo user admin: " . $stmt->error . "</p>\n";
    }
    $stmt->close();
    
    // Tạo user test
    $testPassword = password_hash('123456', PASSWORD_DEFAULT);
    $testSql = "INSERT INTO users (username, email, password, full_name, role, department, position) 
                VALUES ('locB2', 'xzx@gmail.com', ?, 'Lộc B2', 'staff', 'Khoa An ninh điều tra', 'Giảng viên')";
    
    $stmt = $conn->prepare($testSql);
    $stmt->bind_param('s', $testPassword);
    
    if ($stmt->execute()) {
        echo "<p class='success'>✅ User test 'locB2' đã được tạo</p>\n";
        echo "<div class='code'>
        Username: <strong>locB2</strong><br>
        Password: <strong>123456</strong>
        </div>\n";
    }
    $stmt->close();
    
    // Kiểm tra kết quả
    $check = $conn->query("SELECT COUNT(*) as total FROM users");
    $row = $check->fetch_assoc();
    echo "<p class='success'>📊 Tổng số users: " . $row['total'] . "</p>\n";
    
    // Hiển thị danh sách users
    echo "<h3>📋 Danh sách Users:</h3>\n";
    $users = $conn->query("SELECT id, username, email, full_name, role, created_at FROM users ORDER BY id");
    
    if ($users && $users->num_rows > 0) {
        echo "<table border='1' style='border-collapse: collapse; width: 100%; margin: 10px 0;'>\n";
        echo "<tr style='background: #f3f4f6;'><th>ID</th><th>Username</th><th>Email</th><th>Tên</th><th>Quyền</th><th>Ngày tạo</th></tr>\n";
        
        while ($user = $users->fetch_assoc()) {
            echo "<tr>";
            echo "<td>{$user['id']}</td>";
            echo "<td><strong>{$user['username']}</strong></td>";
            echo "<td>{$user['email']}</td>";
            echo "<td>{$user['full_name']}</td>";
            echo "<td style='text-transform: uppercase;'>{$user['role']}</td>";
            echo "<td>{$user['created_at']}</td>";
            echo "</tr>\n";
        }
        echo "</table>\n";
    }
    
    echo "<h3>🎉 Hoàn thành!</h3>\n";
    echo "<p>Bây giờ bạn có thể:</p>\n";
    echo "<ul>\n";
    echo "<li><a href='../index.php'>🔐 Đăng nhập vào hệ thống</a></li>\n";
    echo "<li><a href='list_users.php'>👥 Xem danh sách users</a></li>\n";
    echo "<li><a href='create_user.php'>➕ Tạo user mới</a></li>\n";
    echo "<li><a href='../pages/dashboard.php'>📊 Truy cập Dashboard</a> (sau khi đăng nhập)</li>\n";
    echo "</ul>\n";
    
    echo "<p class='info'>💡 <strong>Lưu ý:</strong> Sau khi hoàn tất, bạn có thể xóa file này (fix_database.php) để bảo mật.</p>\n";
    
    $conn->close();
    
} catch (Exception $e) {
    echo "<p class='error'>❌ Lỗi: " . $e->getMessage() . "</p>\n";
    echo "<pre>" . $e->getTraceAsString() . "</pre>\n";
}

echo "<hr><p><small>Script chạy vào: " . date('d/m/Y H:i:s') . "</small></p>\n";
?>
