<?php
/**
 * create_user.php - Tạo user mới cho hệ thống
 */
require_once __DIR__ . '/config.php';

$message = '';
$error = '';

// Xử lý form submit
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim($_POST['username'] ?? '');
    $email = trim($_POST['email'] ?? '');
    $password = $_POST['password'] ?? '';
    $full_name = trim($_POST['full_name'] ?? '');
    $role = $_POST['role'] ?? 'user';
    
    if ($username && $email && $password) {
        try {
            $conn = db();
            
            // Kiểm tra username đã tồn tại chưa
            $check = $conn->prepare("SELECT id FROM users WHERE username = ? OR email = ?");
            $check->bind_param('ss', $username, $email);
            $check->execute();
            $result = $check->get_result();
            
            if ($result->num_rows > 0) {
                $error = 'Username hoặc email đã tồn tại!';
            } else {
                // Tạo user mới
                $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
                $stmt = $conn->prepare("INSERT INTO users (username, email, password, full_name, role, department, is_active) VALUES (?, ?, ?, ?, ?, 'Khoa An ninh điều tra', 1)");
                $stmt->bind_param('sssss', $username, $email, $hashedPassword, $full_name, $role);
                
                if ($stmt->execute()) {
                    $message = "User '{$username}' đã được tạo thành công!";
                    // Reset form
                    $_POST = [];
                } else {
                    $error = 'Lỗi tạo user: ' . $stmt->error;
                }
                $stmt->close();
            }
            $check->close();
        } catch (Exception $e) {
            $error = 'Lỗi database: ' . $e->getMessage();
        }
    } else {
        $error = 'Vui lòng điền đầy đủ thông tin bắt buộc!';
    }
}

// Lấy danh sách users hiện tại
$users = [];
try {
    $conn = db();
    $result = $conn->query("SELECT id, username, email, full_name, role, created_at FROM users ORDER BY id DESC");
    if ($result) {
        while ($row = $result->fetch_assoc()) {
            $users[] = $row;
        }
    }
} catch (Exception $e) {
    $error = 'Lỗi lấy danh sách users: ' . $e->getMessage();
}
?>
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Tạo User - Quản lý công việc</title>
    <style>
        body { font-family: Arial, sans-serif; background: #f8fafc; margin: 0; padding: 20px; }
        .container { max-width: 800px; margin: 0 auto; background: #fff; padding: 30px; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
        h1 { color: #1f2937; margin-bottom: 20px; }
        .form-group { margin-bottom: 20px; }
        label { display: block; margin-bottom: 5px; font-weight: 600; color: #374151; }
        input, select, textarea { width: 100%; padding: 10px; border: 1px solid #d1d5db; border-radius: 6px; font-size: 14px; }
        input:focus, select:focus { outline: none; border-color: #3b82f6; box-shadow: 0 0 0 3px rgba(59,130,246,0.1); }
        .btn { background: #3b82f6; color: white; padding: 12px 24px; border: none; border-radius: 6px; cursor: pointer; font-weight: 600; }
        .btn:hover { background: #2563eb; }
        .alert { padding: 12px; border-radius: 6px; margin-bottom: 20px; }
        .alert.success { background: #dcfce7; color: #166534; border: 1px solid #bbf7d0; }
        .alert.error { background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; }
        .users-list { margin-top: 30px; }
        table { width: 100%; border-collapse: collapse; margin-top: 15px; }
        th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e5e7eb; }
        th { background: #f9fafb; font-weight: 600; }
        .badge { padding: 4px 8px; border-radius: 12px; font-size: 12px; font-weight: 600; }
        .badge.admin { background: #fef3c7; color: #92400e; }
        .badge.staff { background: #dbeafe; color: #1e40af; }
        .badge.user { background: #f3f4f6; color: #374151; }
        .nav { margin-bottom: 20px; }
        .nav a { color: #3b82f6; text-decoration: none; margin-right: 15px; }
        .nav a:hover { text-decoration: underline; }
    </style>
</head>
<body>
    <div class="container">
        <div class="nav">
            <a href="../index.php">← Về trang đăng nhập</a>
            <a href="../pages/dashboard.php">Dashboard</a>
            <a href="list_users.php">Danh sách users</a>
        </div>
        
        <h1>Tạo User Mới</h1>
        
        <?php if ($message): ?>
            <div class="alert success"><?= htmlspecialchars($message) ?></div>
        <?php endif; ?>
        
        <?php if ($error): ?>
            <div class="alert error"><?= htmlspecialchars($error) ?></div>
        <?php endif; ?>
        
        <form method="POST">
            <div class="form-group">
                <label for="username">Username *</label>
                <input type="text" id="username" name="username" value="<?= htmlspecialchars($_POST['username'] ?? '') ?>" required>
            </div>
            
            <div class="form-group">
                <label for="email">Email *</label>
                <input type="email" id="email" name="email" value="<?= htmlspecialchars($_POST['email'] ?? '') ?>" required>
            </div>
            
            <div class="form-group">
                <label for="password">Mật khẩu *</label>
                <input type="password" id="password" name="password" required>
            </div>
            
            <div class="form-group">
                <label for="full_name">Tên đầy đủ</label>
                <input type="text" id="full_name" name="full_name" value="<?= htmlspecialchars($_POST['full_name'] ?? '') ?>">
            </div>
            
            <div class="form-group">
                <label for="role">Quyền *</label>
                <select id="role" name="role" required>
                    <option value="user" <?= ($_POST['role'] ?? '') === 'user' ? 'selected' : '' ?>>User</option>
                    <option value="staff" <?= ($_POST['role'] ?? '') === 'staff' ? 'selected' : '' ?>>Staff</option>
                    <option value="admin" <?= ($_POST['role'] ?? '') === 'admin' ? 'selected' : '' ?>>Admin</option>
                </select>
            </div>
            
            <button type="submit" class="btn">Tạo User</button>
        </form>
        
        <div class="users-list">
            <h2>Danh sách Users hiện tại (<?= count($users) ?>)</h2>
            
            <?php if (empty($users)): ?>
                <p style="color: #6b7280; text-align: center; padding: 20px;">Chưa có user nào trong hệ thống</p>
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
                        <?php foreach ($users as $user): ?>
                            <tr>
                                <td><?= $user['id'] ?></td>
                                <td><strong><?= htmlspecialchars($user['username']) ?></strong></td>
                                <td><?= htmlspecialchars($user['email']) ?></td>
                                <td><?= htmlspecialchars($user['full_name'] ?? '') ?></td>
                                <td><span class="badge <?= $user['role'] ?>"><?= strtoupper($user['role']) ?></span></td>
                                <td><?= date('d/m/Y H:i', strtotime($user['created_at'])) ?></td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
            <?php endif; ?>
        </div>
        
        <div style="margin-top: 30px; padding: 20px; background: #f9fafb; border-radius: 8px;">
            <h3>Gợi ý users mặc định:</h3>
            <p><strong>Admin:</strong> username: <code>admin</code>, password: <code>admin123</code></p>
            <p><strong>Staff:</strong> username: <code>locB2</code>, password: <code>123456</code></p>
            <p><strong>User:</strong> username: <code>user1</code>, password: <code>password</code></p>
        </div>
    </div>
</body>
</html>
