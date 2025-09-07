<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\modules\legal_documents\update.php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

require_once __DIR__ . '/../../config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'OPTIONS') {
    exit(0);
}

if ($method !== 'PUT') {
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

    if (!isset($data['id']) || !is_numeric($data['id'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Record ID is required']);
        exit;
    }

    $id = (int)$data['id'];

    // Check if record exists
    $checkSql = "SELECT id FROM `legal_documents` WHERE id = ? LIMIT 1";
    $checkStmt = $conn->prepare($checkSql);
    $checkStmt->bind_param('i', $id);
    $checkStmt->execute();
    $checkResult = $checkStmt->get_result();

    if ($checkResult->num_rows === 0) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'Record not found']);
        exit;
    }

    // Build update query dynamically
    $updateFields = [];
    $params = [];
    $types = '';

    
            if (isset($data['document_number'])) {
                $updateFields[] = "document_number = ?";
                $params[] = $data['document_number'];
                $types .= 's';
            }
            if (isset($data['title'])) {
                $updateFields[] = "title = ?";
                $params[] = $data['title'];
                $types .= 's';
            }
            if (isset($data['type'])) {
                $updateFields[] = "type = ?";
                $params[] = $data['type'];
                $types .= 's';
            }
            if (isset($data['issue_date'])) {
                $updateFields[] = "issue_date = ?";
                $params[] = $data['issue_date'];
                $types .= 's';
            }
            if (isset($data['effective_date'])) {
                $updateFields[] = "effective_date = ?";
                $params[] = $data['effective_date'];
                $types .= 's';
            }
            if (isset($data['expiry_date'])) {
                $updateFields[] = "expiry_date = ?";
                $params[] = $data['expiry_date'];
                $types .= 's';
            }
            if (isset($data['status'])) {
                $updateFields[] = "status = ?";
                $params[] = $data['status'];
                $types .= 's';
            }
            if (isset($data['content'])) {
                $updateFields[] = "content = ?";
                $params[] = $data['content'];
                $types .= 's';
            }
            if (isset($data['file_path'])) {
                $updateFields[] = "file_path = ?";
                $params[] = $data['file_path'];
                $types .= 's';
            }
            if (isset($data['tags'])) {
                $updateFields[] = "tags = ?";
                $params[] = $data['tags'];
                $types .= 's';
            }

    if (empty($updateFields)) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'No valid fields to update']);
        exit;
    }

    // Add updated_at
    $updateFields[] = "updated_at = NOW()";

    $sql = "UPDATE `legal_documents` SET " . implode(', ', $updateFields) . " WHERE id = ?";
    $params[] = $id;
    $types .= 'i';

    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Prepare failed: ' . $conn->error);
    }

    $stmt->bind_param($types, ...$params);

    if ($stmt->execute()) {
        echo json_encode([
            'success' => true,
            'message' => 'legal_documents record updated successfully',
            'affected_rows' => $stmt->affected_rows
        ]);
    } else {
        throw new Exception('Failed to update record: ' . $stmt->error);
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>