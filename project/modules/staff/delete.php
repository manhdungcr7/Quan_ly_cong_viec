<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\modules\staff\delete.php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

require_once __DIR__ . '/../../config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'OPTIONS') {
    exit(0);
}

if ($method !== 'DELETE') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

try {
    $conn = db();
    ensureSchema($conn);

    // Get ID from query parameter
    $id = isset($_GET['id']) ? (int)$_GET['id'] : null;

    if (!$id) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Staff ID is required']);
        exit;
    }

    // Check if staff exists
    $checkSql = "SELECT s.id, s.staff_code, s.user_id, u.username FROM staff s LEFT JOIN users u ON s.user_id = u.id WHERE s.id = ? LIMIT 1";
    $checkStmt = $conn->prepare($checkSql);
    $checkStmt->bind_param('i', $id);
    $checkStmt->execute();
    $checkResult = $checkStmt->get_result();

    if ($checkResult->num_rows === 0) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'Staff member not found']);
        exit;
    }

    $staff = $checkResult->fetch_assoc();

    // Start transaction
    $conn->begin_transaction();

    try {
        // Delete staff record first
        $staffSql = "DELETE FROM staff WHERE id = ?";
        $staffStmt = $conn->prepare($staffSql);
        $staffStmt->bind_param('i', $id);

        if (!$staffStmt->execute()) {
            throw new Exception('Failed to delete staff record');
        }

        // Delete associated user account
        $userSql = "DELETE FROM users WHERE id = ?";
        $userStmt = $conn->prepare($userSql);
        $userStmt->bind_param('i', $staff['user_id']);

        if (!$userStmt->execute()) {
            throw new Exception('Failed to delete user account');
        }

        // Commit transaction
        $conn->commit();

        echo json_encode([
            'success' => true,
            'message' => 'Staff member deleted successfully',
            'deleted_staff_id' => $id,
            'deleted_user_id' => $staff['user_id'],
            'staff_code' => $staff['staff_code'],
            'username' => $staff['username']
        ]);

    } catch (Exception $e) {
        // Rollback transaction
        $conn->rollback();
        throw $e;
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>
