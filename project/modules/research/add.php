<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\modules\research\add.php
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
    if (empty($data['principal_investigator_id'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: principal_investigator_id']);
        exit;
    }
    if (empty($data['level_id'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: level_id']);
        exit;
    }
    if (empty($data['field_id'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: field_id']);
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
    if (empty($data['progress'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: progress']);
        exit;
    }

    // Insert record
    $sql = "INSERT INTO `research_projects` (title, description, principal_investigator_id, level_id, field_id, start_date, end_date, budget, status, progress, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())";

    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Prepare failed: ' . $conn->error);
    }

    $stmt->bind_param('ssiiissdsi',
        $data['title'],
        $data['description'],
        $data['principal_investigator_id'],
        $data['level_id'],
        $data['field_id'],
        $data['start_date'],
        $data['end_date'],
        $data['budget'],
        $data['status'],
        $data['progress']);

    if ($stmt->execute()) {
        $newId = $conn->insert_id;
        echo json_encode([
            'success' => true,
            'message' => 'research record created successfully',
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