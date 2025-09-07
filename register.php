<?php
session_start();
require_once __DIR__ . '/project/config.php';

// Kiểm tra kết nối database và tạo bảng users nếu cần
$conn = db();
$isOnline = (defined('DB_ONLINE') && DB_ONLINE === true);
$dbError = '';

if (!$isOnline) {
    $dbError = $GLOBALS['DB_CONNECTION_ERROR'] ?? 'Không thể kết nối database';
} else {
    // Kiểm tra bảng users có tồn tại không
    try {
        $checkTable = $conn->query("SHOW TABLES LIKE 'users'");
        if (!$checkTable || $checkTable->num_rows == 0) {
            // Tự động tạo bảng users
            $createTable = "CREATE TABLE users (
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
            
            $conn->query($createTable);
        }
    } catch (Throwable $e) {
        $dbError = 'Lỗi kiểm tra/tạo bảng: ' . $e->getMessage();
        $isOnline = false;
    }
}

if (isset($_SESSION['user_id'])) {
    header('Location: pages/dashboard.php');
    exit;
}

$errors = [];
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!$isOnline) {
        $errors[] = 'Hệ thống đang bảo trì (Database offline)';
    } else {
        $username = trim($_POST['username'] ?? '');
        $email    = trim($_POST['email'] ?? '');
        $password = $_POST['password'] ?? '';
        $confirm  = $_POST['confirm'] ?? '';

        if ($username === '') $errors[] = 'Chưa nhập username';
        if ($username && !preg_match('/^[A-Za-z0-9_]{3,50}$/', $username)) $errors[] = 'Username không hợp lệ';
        if ($email === '') $errors[] = 'Chưa nhập email';
        if ($email && !filter_var($email, FILTER_VALIDATE_EMAIL)) $errors[] = 'Email không hợp lệ';
        if ($password === '') $errors[] = 'Chưa nhập mật khẩu';
        if ($password !== $confirm) $errors[] = 'Xác nhận mật khẩu không khớp';

        if (!$errors) {
            try {
                $st = $conn->prepare('SELECT id FROM users WHERE username=? OR email=? LIMIT 1');
                $st->bind_param('ss', $username, $email);
                $st->execute();
                $st->store_result();
                if ($st->num_rows > 0) $errors[] = 'Username hoặc email đã tồn tại';
                $st->close();

                if (!$errors) {
                    $hash = password_hash($password, PASSWORD_BCRYPT);
                    $ins = $conn->prepare('INSERT INTO users (username,email,password) VALUES (?,?,?)');
                    $ins->bind_param('sss', $username, $email, $hash);
                    $ins->execute();
                    if ($ins->affected_rows === 1) {
                        $_SESSION['user_id']  = $conn->insert_id;
                        $_SESSION['username'] = $username;
                        $_SESSION['email']    = $email;
                        header('Location: pages/dashboard.php');
                        exit;
                    } else {
                        $errors[] = 'Không thể tạo tài khoản';
                    }
                    $ins->close();
                }
            } catch (Throwable $e) {
                $errors[] = 'Lỗi hệ thống: ' . $e->getMessage();
            }
        }
    }
}
?>
<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<title>Đăng ký - Khoa An ninh điều tra</title>
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<link rel="icon" type="image/png" href="assets/images/logo-khoa-anninh.png">
<style>
body{font-family:Arial,sans-serif;background:linear-gradient(135deg,#6366f1,#9333ea);margin:0;padding:40px}
.wrapper{max-width:520px;margin:0 auto;background:#fff;padding:34px 38px 42px;border-radius:22px;box-shadow:0 8px 26px rgba(0,0,0,.12)}
h1{margin:0 0 18px;font-size:24px;color:#111827;text-align:center}
.subtitle{text-align:center;color:#6b7280;margin-bottom:18px;font-size:14px}
label{display:block;margin:16px 0 6px;font-weight:600;color:#374151}
input{width:100%;padding:11px 14px;border:1px solid #cbd5e1;border-radius:10px;font-size:14px;background:#f8fafc}
input:focus{outline:none;border-color:#4f46e5;box-shadow:0 0 0 3px rgba(79,70,229,0.1)}
button{margin-top:22px;width:100%;padding:13px 16px;font-size:15px;font-weight:600;border:none;border-radius:10px;background:#4f46e5;color:#fff;cursor:pointer;transition:background-color 0.2s}
button:hover{background:#4338ca}
.alert{padding:10px 14px;border-radius:10px;margin-bottom:12px;font-size:14px}
.alert.error{background:#fee2e2;color:#991b1b;border:1px solid #fecaca}
.footer-link{text-align:center;margin-top:18px}
.footer-link a{color:#4f46e5;text-decoration:none;font-size:14px}
.footer-link a:hover{text-decoration:underline}
</style>
</head>
<body>
<div class="wrapper">
    <h1>Đăng ký tài khoản</h1>
    <p class="subtitle">Khoa An ninh điều tra - Quản lý công việc</p>
    
    <?php if (!$isOnline): ?>
        <div class="alert error">Hệ thống đang bảo trì: <?= e($dbError) ?><br>
        Vui lòng thử lại sau hoặc <a href="project/install.php" style="color:#991b1b;text-decoration:underline;">chạy cài đặt</a></div>
    <?php endif; ?>
    
    <?php foreach($errors as $er): ?>
        <div class="alert error"><?= e($er) ?></div>
    <?php endforeach; ?>
    
    <form method="post" novalidate <?= !$isOnline ? 'style="opacity:0.6;pointer-events:none;"' : '' ?>>
        <label for="username">Tên đăng nhập *</label>
        <input id="username" name="username" value="<?= e($_POST['username'] ?? '') ?>" maxlength="50" required>

        <label for="email">Email *</label>
        <input id="email" name="email" type="email" value="<?= e($_POST['email'] ?? '') ?>" maxlength="100" required>

        <label for="password">Mật khẩu *</label>
        <input id="password" name="password" type="password" required>

        <label for="confirm">Xác nhận mật khẩu *</label>
        <input id="confirm" name="confirm" type="password" required>

        <button type="submit" <?= !$isOnline ? 'disabled' : '' ?>>Tạo tài khoản</button>
    </form>
    
    <?php if (!$isOnline): ?>
        <div style="text-align:center;margin-top:15px;">
            <button onclick="location.reload()" style="padding:8px 16px;background:#22c55e;color:#fff;border:none;border-radius:8px;cursor:pointer;">🔄 Thử lại</button>
        </div>
    <?php endif; ?>
    
    <div class="footer-link">
        <a href="index.php">← Quay lại đăng nhập</a>
    </div>
</div>
</body>
</html>