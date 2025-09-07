<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\modules\assets\update.php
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
        echo json_encode(['success' => false, 'error' => 'Asset ID is required']);
        exit;
    }

    $id = (int)$data['id'];

    // Check if asset exists
    $checkSql = "SELECT id FROM assets WHERE id = ? LIMIT 1";
    $checkStmt = $conn->prepare($checkSql);
    $checkStmt->bind_param('i', $id);
    $checkStmt->execute();
    $checkResult = $checkStmt->get_result();

    if ($checkResult->num_rows === 0) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'Asset not found']);
        exit;
    }

    // Build update query dynamically
    $updateFields = [];
    $params = [];
    $types = '';

    $allowedFields = [
        'asset_code' => 's',
        'name' => 's',
        'category_id' => 'i',
        'description' => 's',
        'purchase_date' => 's',
        'purchase_price' => 'd',
        'current_value' => 'd',
        'supplier' => 's',
        'location' => 's',
        'status' => 's',
        'assigned_to' => 'i',
        'warranty_expiry' => 's',
        'serial_number' => 's',
        'notes' => 's'
    ];

    foreach ($allowedFields as $field => $type) {
        if (isset($data[$field])) {
            // Special validation for certain fields
            if ($field === 'status' && !in_array($data[$field], ['active', 'inactive', 'maintenance', 'disposed'])) {
                continue;
            }
            if (in_array($field, ['category_id', 'assigned_to']) && $data[$field] !== null && !is_numeric($data[$field])) {
                continue;
            }
            if (in_array($field, ['purchase_price', 'current_value']) && !is_numeric($data[$field])) {
                continue;
            }

            $updateFields[] = "$field = ?";
            $params[] = $data[$field];
            $types .= $type;
        }
    }

    if (empty($updateFields)) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'No valid fields to update']);
        exit;
    }

    // Add updated_at
    $updateFields[] = "updated_at = NOW()";

    $sql = "UPDATE assets SET " . implode(', ', $updateFields) . " WHERE id = ?";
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
            'message' => 'Asset updated successfully',
            'affected_rows' => $stmt->affected_rows
        ]);
    } else {
        throw new Exception('Failed to update asset: ' . $stmt->error);
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>
