<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\modules\staff\add.php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

require_once __DIR__ . '/../../config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'OPTIONS') {
    exit(0);
}

if ($method !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

try {
    $conn = db();
    ensureSchema($conn);

    $data = json_decode(file_get_contents('php://input'), true);

    if (!$data) {
        throw new Exception('Invalid JSON data');
    }

    // Validation
    $required = ['staff_code', 'full_name', 'email'];
    foreach ($required as $field) {
        if (empty($data[$field])) {
            http_response_code(422);
            echo json_encode(['success' => false, 'error' => "Missing required field: $field"]);
            exit;
        }
    }

    // Sanitize and validate data
    $staffCode = trim($data['staff_code']);
    $fullName = trim($data['full_name']);
    $email = trim($data['email']);
    $phone = trim($data['phone'] ?? '');
    $username = trim($data['username'] ?? $staffCode); // Default username to staff_code
    $positionId = isset($data['position_id']) && is_numeric($data['position_id']) ? (int)$data['position_id'] : null;
    $departmentId = isset($data['department_id']) && is_numeric($data['department_id']) ? (int)$data['department_id'] : 1; // Default department
    $hireDate = $data['hire_date'] ?? date('Y-m-d');
    $salary = isset($data['salary']) && is_numeric($data['salary']) ? (float)$data['salary'] : null;
    $address = trim($data['address'] ?? '');
    $notes = trim($data['notes'] ?? '');

    // Check for duplicate staff code
    $checkSql = "SELECT id FROM staff WHERE staff_code = ? LIMIT 1";
    $checkStmt = $conn->prepare($checkSql);
    $checkStmt->bind_param('s', $staffCode);
    $checkStmt->execute();
    $checkResult = $checkStmt->get_result();

    if ($checkResult->num_rows > 0) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Staff code already exists']);
        exit;
    }

    // Check for duplicate email
    $emailCheckSql = "SELECT id FROM users WHERE email = ? LIMIT 1";
    $emailCheckStmt = $conn->prepare($emailCheckSql);
    $emailCheckStmt->bind_param('s', $email);
    $emailCheckStmt->execute();
    $emailCheckResult = $emailCheckStmt->get_result();

    if ($emailCheckResult->num_rows > 0) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Email already exists']);
        exit;
    }

    // Start transaction
    $conn->begin_transaction();

    try {
        // Create user account first
        $defaultPassword = password_hash('123456', PASSWORD_DEFAULT); // Default password
        $userSql = "INSERT INTO users (username, email, password, full_name, role, created_at, updated_at)
                   VALUES (?, ?, ?, ?, 'staff', NOW(), NOW())";
        $userStmt = $conn->prepare($userSql);
        $userStmt->bind_param('ssss', $username, $email, $defaultPassword, $fullName);

        if (!$userStmt->execute()) {
            throw new Exception('Failed to create user account');
        }

        $newUserId = $conn->insert_id;

        // Create staff record
        $staffSql = "INSERT INTO staff (
            user_id, staff_code, full_name, phone, email, position_id, department_id,
            hire_date, salary, address, notes, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())";

        $staffStmt = $conn->prepare($staffSql);
        $staffStmt->bind_param('issssiisdss',
            $newUserId,
            $staffCode,
            $fullName,
            $phone,
            $email,
            $positionId,
            $departmentId,
            $hireDate,
            $salary,
            $address,
            $notes
        );

        if (!$staffStmt->execute()) {
            throw new Exception('Failed to create staff record');
        }

        $newStaffId = $conn->insert_id;

        // Commit transaction
        $conn->commit();

        echo json_encode([
            'success' => true,
            'message' => 'Staff member created successfully',
            'staff_id' => $newStaffId,
            'user_id' => $newUserId,
            'default_password' => '123456'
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
