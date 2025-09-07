<?php
// Hiển thị lỗi PHP để debug
error_reporting(E_ALL);
ini_set('display_errors', 1);
/**
 * register.php
 */
require_once __DIR__ . '/config.php';

$errors = [];
$success = false;
$debugInfo = [];

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim($_POST['username'] ?? '');
    $email    = trim($_POST['email'] ?? '');
    $password = $_POST['password'] ?? '';
    $password_confirm = $_POST['password_confirm'] ?? '';

    if ($username === '') $errors[] = 'Tên đăng nhập không được để trống';
    if ($username && !preg_match('/^[A-Za-z0-9_]{3,50}$/', $username)) $errors[] = 'Tên đăng nhập chỉ gồm chữ, số, gạch dưới (3-50)';
    if ($email === '') $errors[] = 'Email không được để trống';
    if ($email && !filter_var($email, FILTER_VALIDATE_EMAIL)) $errors[] = 'Email không hợp lệ';
    if ($password === '') $errors[] = 'Mật khẩu không được để trống';
    if ($password !== $password_confirm) $errors[] = 'Xác nhận mật khẩu không khớp';

    if (!$errors) {
        $conn = db();
        $debugInfo[] = 'Current DB: '. e($conn->query('SELECT DATABASE() AS db')->fetch_assoc()['db'] ?? 'NULL');

        // Kiểm tra trùng
        $stmt = $conn->prepare('SELECT id FROM users WHERE username = ? OR email = ? LIMIT 1');
        $stmt->bind_param('ss', $username, $email);
        $stmt->execute();
        $stmt->store_result();
        $debugInfo[] = 'Duplicate check rows: ' . $stmt->num_rows;
        if ($stmt->num_rows > 0) {
            $errors[] = 'Username hoặc email đã tồn tại';
        }
        $stmt->close();

        if (!$errors) {
            $hash = password_hash($password, PASSWORD_BCRYPT);
            $stmt = $conn->prepare('INSERT INTO users (username, email, password) VALUES (?, ?, ?)');
            $stmt->bind_param('sss', $username, $email, $hash);
            $ok = $stmt->execute();
            $debugInfo[] = 'Execute OK? ' . ($ok ? 'yes' : 'no');
            $debugInfo[] = 'Affected rows: ' . $stmt->affected_rows;
            $debugInfo[] = 'Insert ID: ' . $conn->insert_id;
            if ($ok && $stmt->affected_rows === 1) {
                $success = true;
            } else {
                $errors[] = 'Không thể thêm user (affected_rows=' . $stmt->affected_rows . ')';
            }
            $stmt->close();
        }
    }
}
?>
<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<title>Đăng ký User</title>
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
body { font-family: Arial, sans-serif; background:#f1f5f9; margin:0; padding:20px; }
.container { max-width:520px; margin:0 auto; background:#fff; padding:26px 30px 34px; border-radius:14px; box-shadow:0 4px 18px rgba(0,0,0,.08); }
h1 { margin-top:0; font-size:22px; }
label { display:block; margin:14px 0 6px; font-weight:600; }
input[type=text],input[type=email],input[type=password]{ width:100%; padding:10px 12px; border:1px solid #cbd5e1; border-radius:8px; font-size:14px; }
button{ background:#2563eb; color:#fff; padding:12px 18px; border:none; border-radius:8px; font-weight:600; cursor:pointer; font-size:15px; }
button:hover{ background:#1d4ed8; }
.alert{ padding:10px 14px; border-radius:8px; margin-bottom:12px; font-size:14px; }
.alert.error{ background:#fee2e2; color:#991b1b; border:1px solid #fecaca; }
.alert.success{ background:#dcfce7; color:#166534; border:1px solid #bbf7d0; }
.debug{ background:#f1f5f9; padding:8px 10px; border-left:4px solid #2563eb; font-size:12px; font-family:Consolas,monospace; white-space:pre-wrap; margin-top:18px; }
.link { text-decoration:none; color:#2563eb; }
.small{ font-size:12px; color:#64748b; }
</style>
</head>
<body>
<div class="container">
    <h1>Đăng ký tài khoản</h1>
    <?php if ($success): ?>
        <div class="alert success">
            Tạo tài khoản thành công (ID mới: <?= e((string)($conn->insert_id ?? '')) ?>).
            <a class="link" href="list_users.php">Xem danh sách</a>
        </div>
    <?php endif; ?>
    <?php foreach ($errors as $err): ?>
        <div class="alert error"><?= e($err) ?></div>
    <?php endforeach; ?>
    <form method="post" novalidate>
        <label for="username">Tên đăng nhập *</label>
        <input type="text" id="username" name="username" maxlength="50" value="<?= e($_POST['username'] ?? '') ?>" required />

        <label for="email">Email *</label>
        <input type="email" id="email" name="email" maxlength="100" value="<?= e($_POST['email'] ?? '') ?>" required />

        <label for="password">Mật khẩu *</label>
        <input type="password" id="password" name="password" required />

        <label for="password_confirm">Xác nhận mật khẩu *</label>
        <input type="password" id="password_confirm" name="password_confirm" required />

        <div style="margin-top:18px; display:flex; gap:10px; align-items:center;">
            <button type="submit">Đăng ký</button>
            <a class="link" href="list_users.php">Danh sách người dùng</a>
        </div>
        <p class="small" style="margin-top:16px;">Các trường có dấu * là bắt buộc.</p>
    </form>

    <?php if (!empty($debugInfo)): ?>
        <div class="debug"><?= e(implode("\n", $debugInfo)) ?></div>
    <?php endif; ?>
</div>
</body>
</html>
