<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\modules\schedule\add.php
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
    if (empty($data['type_id'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: type_id']);
        exit;
    }
    if (empty($data['start_datetime'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: start_datetime']);
        exit;
    }
    if (empty($data['end_datetime'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: end_datetime']);
        exit;
    }
    if (empty($data['location'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: location']);
        exit;
    }
    if (empty($data['organizer_id'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: organizer_id']);
        exit;
    }
    if (empty($data['attendees'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: attendees']);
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

    // Insert record
    $sql = "INSERT INTO `schedules` (title, description, type_id, start_datetime, end_datetime, location, organizer_id, attendees, status, priority, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())";

    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Prepare failed: ' . $conn->error);
    }

    $stmt->bind_param('ssisssisss',
        $data['title'],
        $data['description'],
        $data['type_id'],
        $data['start_datetime'],
        $data['end_datetime'],
        $data['location'],
        $data['organizer_id'],
        $data['attendees'],
        $data['status'],
        $data['priority']);

    if ($stmt->execute()) {
        $newId = $conn->insert_id;
        echo json_encode([
            'success' => true,
            'message' => 'schedule record created successfully',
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