<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\modules\reminders\add.php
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
    if (empty($data['title'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: title']);
        exit;
    }
    if (empty($data['description'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: description']);
        exit;
    }
    if (empty($data['due_datetime'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: due_datetime']);
        exit;
    }
    if (empty($data['priority'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: priority']);
        exit;
    }
    if (empty($data['status'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: status']);
        exit;
    }
    if (empty($data['assigned_to'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: assigned_to']);
        exit;
    }
    if (empty($data['created_by'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: created_by']);
        exit;
    }
    if (empty($data['category'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: category']);
        exit;
    }

    // Insert record
    $sql = "INSERT INTO `reminders` (title, description, due_datetime, priority, status, assigned_to, created_by, category, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())";

    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Prepare failed: ' . $conn->error);
    }

    $stmt->bind_param('sssssiis',
        $data['title'],
        $data['description'],
        $data['due_datetime'],
        $data['priority'],
        $data['status'],
        $data['assigned_to'],
        $data['created_by'],
        $data['category']);

    if ($stmt->execute()) {
        $newId = $conn->insert_id;
        echo json_encode([
            'success' => true,
            'message' => 'reminders record created successfully',
            'id' => $newId
        ]);
    } else {
        throw new Exception('Failed to create record: ' . $stmt->error);
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>