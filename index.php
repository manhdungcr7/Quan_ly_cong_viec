<?php
// filepath: d:\PHAN MEM\Quản lý công việc\index.php
session_start();
require_once __DIR__ . '/project/config.php';

// Kết nối và xác định trạng thái online/offline rõ ràng
$conn = db();
$isOnline = (defined('DB_ONLINE') && DB_ONLINE === true);
$offlineMsg = $isOnline ? '' : ($GLOBALS['DB_CONNECTION_ERROR'] ?? 'Không thể kết nối MySQL');

if (isset($_SESSION['user_id'])) {
    header('Location: pages/dashboard.php');
    exit;
}

$errors = [];
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if (!$isOnline) {
        $errors[] = 'Hệ thống đang bảo trì (DB offline)';
    } else {
        $identity = trim($_POST['identity'] ?? '');
        $password = $_POST['password'] ?? '';
        if ($identity === '' || $password === '') {
            $errors[] = 'Vui lòng nhập đầy đủ thông tin';
        } else {
            try {
                $stmt = $conn->prepare('SELECT id, username, email, password FROM users WHERE username = ? OR email = ? LIMIT 1');
                $stmt->bind_param('ss', $identity, $identity);
                $stmt->execute();
                $res  = $stmt->get_result();
                $user = $res ? $res->fetch_assoc() : null;
                $stmt->close();
                if (!$user) {
                    $errors[] = 'Tài khoản không tồn tại';
                } elseif (!password_verify($password, $user['password'])) {
                    $errors[] = 'Sai mật khẩu';
                } else {
                    $_SESSION['user_id']  = $user['id'];
                    $_SESSION['username'] = $user['username'];
                    $_SESSION['email']    = $user['email'];
                    header('Location: pages/dashboard.php');
                    exit;
                }
            } catch (Throwable $e) {
                $errors[] = 'Hệ thống đang bảo trì (DB offline)';
            }
        }
    }
}
?>
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <title>Đăng nhập - Khoa An ninh điều tra</title>
    <meta name="viewport" content="width=device-width,initial-scale=1.0">
    <link rel="icon" type="image/png" href="assets/images/logo-khoa-anninh.png">
    <style>
        body{font-family:Arial, sans-serif;background:linear-gradient(135deg,#6366f1,#9333ea);margin:0;padding:40px}
        .auth-wrapper{max-width:420px;margin:0 auto;background:#fff;padding:30px 34px 40px;border-radius:20px;box-shadow:0 10px 30px rgba(0,0,0,.15)}
        h1{margin:0 0 10px;font-size:24px;color:#111827;text-align:center}
        .subtitle{text-align:center;color:#6b7280;margin-bottom:20px;font-size:14px}
        form{margin-top:10px}
        label{display:block;margin:16px 0 6px;font-weight:600;color:#374151}
        input{width:100%;padding:11px 14px;border:1px solid #cbd5e1;border-radius:10px;font-size:14px;background:#f8fafc}
        input:focus{outline:none;border-color:#4f46e5;box-shadow:0 0 0 3px rgba(79,70,229,0.1)}
        button{width:100%;margin-top:22px;padding:13px 16px;font-size:15px;font-weight:600;border:none;border-radius:10px;background:#4f46e5;color:#fff;cursor:pointer;transition:background-color 0.2s}
        button:hover{background:#4338ca}
        .alert{margin-top:10px;padding:10px 14px;border-radius:10px;font-size:14px}
        .alert.error{background:#fee2e2;color:#991b1b;border:1px solid #fecaca}
        .links{margin-top:18px;text-align:center;font-size:14px}
        .links a{color:#4f46e5;text-decoration:none}
        .links a:hover{text-decoration:underline}
    </style>
</head>
<body>
    <div class="auth-wrapper">
        <h1>Đăng nhập hệ thống</h1>
        <p class="subtitle">Khoa An ninh điều tra - Quản lý công việc</p>
        <?php foreach($errors as $er): ?>
            <div class="alert error"><?= e($er) ?></div>
        <?php endforeach; ?>
        <?php if (!$isOnline): ?>
            <div class="alert error">Hệ thống đang ở chế độ offline: <?= e($offlineMsg) ?><br>Kiểm tra dịch vụ MySQL đã chạy (xampp/mysql/mariadb) rồi bấm "Thử lại".</div>
            <script>
                window.addEventListener('DOMContentLoaded', function(){
                    const form = document.querySelector('form');
                    if(form){
                        form.querySelectorAll('input,button').forEach(el=>el.disabled=true);
                    }
                });
            </script>
        <?php endif; ?>
        <?php if(!$isOnline): ?>
            <button type="button" style="width:100%;margin-top:10px;padding:10px 14px;border-radius:10px;border:1px solid #6366f1;background:#fff;color:#3730a3;font-weight:600;cursor:pointer" onclick="location.reload()">Thử lại kết nối</button>
        <?php endif; ?>
        <form method="post" novalidate>
            <label for="identity">Tên đăng nhập hoặc Email</label>
            <input type="text" id="identity" name="identity" value="<?= e($_POST['identity'] ?? '') ?>" required>

            <label for="password">Mật khẩu</label>
            <input type="password" id="password" name="password" required>

            <button type="submit">Đăng nhập</button>
        </form>
        <div class="links">
            <a href="register.php">Đăng ký tài khoản mới</a>
        </div>
    </div>
</body>
</html>
