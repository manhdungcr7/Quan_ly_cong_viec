<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\modules\handbook\add.php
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
    if (empty($data['content'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: content']);
        exit;
    }
    if (empty($data['category'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: category']);
        exit;
    }
    if (empty($data['version'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: version']);
        exit;
    }
    if (empty($data['status'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: status']);
        exit;
    }
    if (empty($data['file_path'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: file_path']);
        exit;
    }
    if (empty($data['tags'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: tags']);
        exit;
    }

    // Insert record
    $sql = "INSERT INTO `handbook` (title, content, category, version, status, file_path, tags, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())";

    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Prepare failed: ' . $conn->error);
    }

    $stmt->bind_param('sssssss',
        $data['title'],
        $data['content'],
        $data['category'],
        $data['version'],
        $data['status'],
        $data['file_path'],
        $data['tags']);

    if ($stmt->execute()) {
        $newId = $conn->insert_id;
        echo json_encode([
            'success' => true,
            'message' => 'handbook record created successfully',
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