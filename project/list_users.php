<?php
/**
 * list_users.php
 * Liệt kê toàn bộ user trong bảng users.
 */
require_once __DIR__ . '/config.php';

$conn = db();
$users = [];
$error = '';

$res = $conn->query('SELECT id, username, email, full_name, role, created_at FROM users ORDER BY id DESC');
if ($res) {
    while ($row = $res->fetch_assoc()) {
        $users[] = $row;
    }
    $res->free();
} else {
    $error = 'Lỗi truy vấn: ' . e($conn->error);
}
?>
<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8" />
<title>Danh sách người dùng</title>
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
body { font-family: Arial, sans-serif; background:#f8fafc; margin:0; padding:24px; }
.container { max-width:900px; margin:0 auto; background:#fff; padding:26px 30px 40px; border-radius:16px; box-shadow:0 6px 24px rgba(0,0,0,.06); }
h1 { margin-top:0; font-size:24px; }
.table-wrap{ overflow-x:auto; margin-top:14px; }
table { border-collapse:collapse; width:100%; }
th, td { padding:10px 12px; border-bottom:1px solid #e2e8f0; font-size:14px; text-align:left; }
th { background:#f1f5f9; font-weight:600; }
tr:last-child td { border-bottom:none; }
.badge { display:inline-block; padding:4px 8px; background:#eff6ff; color:#1d4ed8; border-radius:999px; font-size:11px; font-weight:600; letter-spacing:.5px; }
.actions { margin-top:18px; }
.btn { display:inline-block; padding:10px 16px; background:#2563eb; color:#fff; border-radius:8px; text-decoration:none; font-weight:600; }
.btn:hover { background:#1d4ed8; }
.link { color:#2563eb; text-decoration:none; }
.link:hover { text-decoration:underline; }
.alert { padding:10px 14px; border-radius:8px; margin-bottom:14px; font-size:14px; }
.alert.error { background:#fee2e2; color:#991b1b; border:1px solid #fecaca; }
.empty { text-align:center; padding:40px 10px; color:#64748b; }
</style>
</head>
<body>
<div class="container">
    <h1>Danh sách người dùng</h1>
    <div class="actions">
        <a class="btn" href="create_user.php">+ Thêm user</a>
        <a class="btn" href="../index.php" style="background:#6b7280;">← Đăng nhập</a>
    </div>

    <?php if ($error): ?>
        <div class="alert error"><?= e($error) ?></div>
    <?php endif; ?>

    <div class="table-wrap">
        <?php if (!$users): ?>
            <div class="empty">Chưa có user nào. <a class="link" href="create_user.php">Tạo người dùng đầu tiên</a>.</div>
        <?php else: ?>
        <table>
            <thead>
                <tr>
                    <th>ID</th>
                    <th>Username</th>
                    <th>Email</th>
                    <th>Tên đầy đủ</th>
                    <th>Quyền</th>
                    <th>Ngày tạo</th>
                </tr>
            </thead>
            <tbody>
                <?php foreach ($users as $u): ?>
                    <tr>
                        <td><?= e($u['id']) ?></td>
                        <td><span class="badge">@</span> <?= e($u['username']) ?></td>
                        <td><?= e($u['email']) ?></td>
                        <td><?= e($u['full_name'] ?? '') ?></td>
                        <td><span class="badge"><?= strtoupper(e($u['role'] ?? 'user')) ?></span></td>
                        <td><?= e($u['created_at']) ?></td>
                    </tr>
                <?php endforeach; ?>
            </tbody>
        </table>
        <?php endif; ?>
    </div>
</div>
</body>
</html>
