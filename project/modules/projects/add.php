<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\modules\projects\add.php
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
    if (empty($data['name'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: name']);
        exit;
    }
    if (empty($data['description'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: description']);
        exit;
    }
    if (empty($data['manager_id'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: manager_id']);
        exit;
    }
    if (empty($data['start_date'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: start_date']);
        exit;
    }
    if (empty($data['end_date'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: end_date']);
        exit;
    }
    if (empty($data['budget'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: budget']);
        exit;
    }
    if (empty($data['status'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: status']);
        exit;
    }
    if (empty($data['priority'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: priority']);
        exit;
    }
    if (empty($data['progress'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: progress']);
        exit;
    }

    // Insert record
    $sql = "INSERT INTO `projects` (name, description, manager_id, start_date, end_date, budget, status, priority, progress, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())";

    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Prepare failed: ' . $conn->error);
    }

    $stmt->bind_param('ssissdssi',
        $data['name'],
        $data['description'],
        $data['manager_id'],
        $data['start_date'],
        $data['end_date'],
        $data['budget'],
        $data['status'],
        $data['priority'],
        $data['progress']);

    if ($stmt->execute()) {
        $newId = $conn->insert_id;
        echo json_encode([
            'success' => true,
            'message' => 'projects record created successfully',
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