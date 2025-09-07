<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\modules\documents\add.php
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
    $required = ['document_number', 'title', 'direction', 'document_date'];
    foreach ($required as $field) {
        if (empty($data[$field])) {
            http_response_code(422);
            echo json_encode(['success' => false, 'error' => "Missing required field: $field"]);
            exit;
        }
    }

    // Sanitize and validate data
    $documentNumber = trim($data['document_number']);
    $title = trim($data['title']);
    $direction = in_array($data['direction'], ['incoming', 'outgoing']) ? $data['direction'] : 'incoming';
    $documentDate = $data['document_date'];
    $typeId = isset($data['type_id']) && is_numeric($data['type_id']) ? (int)$data['type_id'] : null;
    $sender = trim($data['sender'] ?? '');
    $receiver = trim($data['receiver'] ?? '');
    $content = trim($data['content'] ?? '');
    $receivedDate = ($direction === 'incoming') ? ($data['received_date'] ?? $documentDate) : null;
    $priority = in_array(($data['priority'] ?? 'normal'), ['low', 'normal', 'high', 'urgent']) ? $data['priority'] : 'normal';
    $status = in_array(($data['status'] ?? 'pending'), ['draft', 'pending', 'approved', 'rejected', 'archived']) ? $data['status'] : 'pending';
    $notes = trim($data['notes'] ?? '');
    $tags = trim($data['tags'] ?? '');
    $assignedTo = isset($data['assigned_to']) && is_numeric($data['assigned_to']) ? (int)$data['assigned_to'] : null;
    $createdBy = isset($data['created_by']) && is_numeric($data['created_by']) ? (int)$data['created_by'] : 1; // Default to admin

    // Check for duplicate document number
    $checkSql = "SELECT id FROM documents WHERE document_number = ? LIMIT 1";
    $checkStmt = $conn->prepare($checkSql);
    $checkStmt->bind_param('s', $documentNumber);
    $checkStmt->execute();
    $checkResult = $checkStmt->get_result();

    if ($checkResult->num_rows > 0) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Document number already exists']);
        exit;
    }

    // Insert document
    $sql = "INSERT INTO documents (
        document_number, title, type_id, direction, sender, receiver, content,
        document_date, received_date, priority, status, created_by, assigned_to,
        notes, tags, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())";

    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Prepare failed: ' . $conn->error);
    }

    $stmt->bind_param('ssissssssssssss',
        $documentNumber,
        $title,
        $typeId,
        $direction,
        $sender,
        $receiver,
        $content,
        $documentDate,
        $receivedDate,
        $priority,
        $status,
        $createdBy,
        $assignedTo,
        $notes,
        $tags
    );

    if ($stmt->execute()) {
        $newId = $conn->insert_id;
        echo json_encode([
            'success' => true,
            'message' => 'Document created successfully',
            'id' => $newId
        ]);
    } else {
        throw new Exception('Failed to create document: ' . $stmt->error);
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>
