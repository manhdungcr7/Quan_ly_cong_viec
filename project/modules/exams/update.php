<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\modules\exams\update.php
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
    $checkSql = "SELECT id FROM `exams` WHERE id = ? LIMIT 1";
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

    
            if (isset($data['exam_code'])) {
                $updateFields[] = "exam_code = ?";
                $params[] = $data['exam_code'];
                $types .= 's';
            }
            if (isset($data['title'])) {
                $updateFields[] = "title = ?";
                $params[] = $data['title'];
                $types .= 's';
            }
            if (isset($data['subject_id'])) {
                $updateFields[] = "subject_id = ?";
                $params[] = $data['subject_id'];
                $types .= 'i';
            }
            if (isset($data['exam_date'])) {
                $updateFields[] = "exam_date = ?";
                $params[] = $data['exam_date'];
                $types .= 's';
            }
            if (isset($data['duration'])) {
                $updateFields[] = "duration = ?";
                $params[] = $data['duration'];
                $types .= 'i';
            }
            if (isset($data['total_marks'])) {
                $updateFields[] = "total_marks = ?";
                $params[] = $data['total_marks'];
                $types .= 'i';
            }
            if (isset($data['passing_marks'])) {
                $updateFields[] = "passing_marks = ?";
                $params[] = $data['passing_marks'];
                $types .= 'i';
            }
            if (isset($data['status'])) {
                $updateFields[] = "status = ?";
                $params[] = $data['status'];
                $types .= 's';
            }
            if (isset($data['notes'])) {
                $updateFields[] = "notes = ?";
                $params[] = $data['notes'];
                $types .= 's';
            }

    if (empty($updateFields)) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'No valid fields to update']);
        exit;
    }

    // Add updated_at
    $updateFields[] = "updated_at = NOW()";

    $sql = "UPDATE `exams` SET " . implode(', ', $updateFields) . " WHERE id = ?";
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
            'message' => 'exams record updated successfully',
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