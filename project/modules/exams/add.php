<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\modules\exams\add.php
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
    if (empty($data['exam_code'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: exam_code']);
        exit;
    }
    if (empty($data['title'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: title']);
        exit;
    }
    if (empty($data['subject_id'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: subject_id']);
        exit;
    }
    if (empty($data['exam_date'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: exam_date']);
        exit;
    }
    if (empty($data['duration'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: duration']);
        exit;
    }
    if (empty($data['total_marks'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: total_marks']);
        exit;
    }
    if (empty($data['passing_marks'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: passing_marks']);
        exit;
    }
    if (empty($data['status'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: status']);
        exit;
    }
    if (empty($data['notes'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: notes']);
        exit;
    }

    // Insert record
    $sql = "INSERT INTO `exams` (exam_code, title, subject_id, exam_date, duration, total_marks, passing_marks, status, notes, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())";

    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Prepare failed: ' . $conn->error);
    }

    $stmt->bind_param('ssisiiiss',
        $data['exam_code'],
        $data['title'],
        $data['subject_id'],
        $data['exam_date'],
        $data['duration'],
        $data['total_marks'],
        $data['passing_marks'],
        $data['status'],
        $data['notes']);

    if ($stmt->execute()) {
        $newId = $conn->insert_id;
        echo json_encode([
            'success' => true,
            'message' => 'exams record created successfully',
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