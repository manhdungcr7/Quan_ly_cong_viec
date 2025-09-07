<?php
/**
 * Emergency tablespace cleaner
 * Chạy file này nếu vẫn gặp lỗi tablespace
 */
error_reporting(E_ALL);
ini_set('display_errors', 1);

$hosts = ['localhost', '127.0.0.1'];
$ports = [3306, 3307, 3308];
$conn = null;

echo '<h1>🧹 Emergency Tablespace Cleaner</h1>';

foreach ($hosts as $host) {
    foreach ($ports as $port) {
        try {
            $conn = new mysqli($host, 'root', '', '', $port);
            if ($conn && !$conn->connect_error) {
                echo "<p style='color:green'>✅ Kết nối: $host:$port</p>";
                break 2;
            }
        } catch (Exception $e) {
            echo "<p style='color:orange'>⚠️ $host:$port failed</p>";
        }
    }
}

if (!$conn || $conn->connect_error) {
    echo '<h2 style="color:red">❌ Không thể kết nối MySQL</h2>';
    exit;
}

$dbname = 'quan_ly_cong_viec';

echo '<h2>🗑️ Xóa hoàn toàn database và tablespace</h2>';

// Bước 1: Drop database
echo '<p>1. Dropping database...</p>';
$conn->query("DROP DATABASE IF EXISTS `$dbname`");

// Bước 2: Flush tables
echo '<p>2. Flushing tables...</p>';
$conn->query("FLUSH TABLES");

// Bước 3: Reset query cache
echo '<p>3. Resetting query cache...</p>';
$conn->query("RESET QUERY CACHE");

// Bước 4: Tạo lại database
echo '<p>4. Creating fresh database...</p>';
$result = $conn->query("CREATE DATABASE `$dbname` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");

if ($result) {
    echo "<p style='color:green'>✅ Database '$dbname' đã tạo sạch</p>";
    $conn->select_db($dbname);
    
    // Tạo bảng users đơn giản
    echo '<p>5. Creating clean users table...</p>';
    $sql = "CREATE TABLE users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) NOT NULL UNIQUE,
        email VARCHAR(100) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        full_name VARCHAR(100),
        role ENUM('admin','staff','user') DEFAULT 'user',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4";
    
    if ($conn->query($sql)) {
        echo "<p style='color:green'>✅ Bảng users đã tạo sạch</p>";
        
        // Tạo admin
        $password = password_hash('admin123', PASSWORD_DEFAULT);
        $conn->query("INSERT INTO users (username, email, password, full_name, role) VALUES ('admin', 'admin@khoa-anninh.edu.vn', '$password', 'Quản trị viên', 'admin')");
        echo "<p style='color:green'>✅ Tài khoản admin đã tạo</p>";
        
        echo '<div style="background:#d1fae5;border:1px solid #10b981;padding:15px;border-radius:8px;margin:20px 0">';
        echo '<h3>✅ Hoàn tất dọn dẹp!</h3>';
        echo '<p>Bây giờ có thể chạy lại <a href="install.php">install.php</a> hoặc thử <a href="../index.php">đăng nhập</a></p>';
        echo '<p><strong>Thông tin đăng nhập:</strong> admin / admin123</p>';
        echo '</div>';
    } else {
        echo "<p style='color:red'>❌ Lỗi tạo bảng: " . $conn->error . "</p>";
    }
} else {
    echo "<p style='color:red'>❌ Lỗi tạo database: " . $conn->error . "</p>";
}

$conn->close();
?>
