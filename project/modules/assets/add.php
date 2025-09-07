<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\modules\assets\add.php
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
    $required = ['asset_code', 'name', 'category_id'];
    foreach ($required as $field) {
        if (empty($data[$field])) {
            http_response_code(422);
            echo json_encode(['success' => false, 'error' => "Missing required field: $field"]);
            exit;
        }
    }

    // Sanitize and validate data
    $assetCode = trim($data['asset_code']);
    $name = trim($data['name']);
    $categoryId = (int)$data['category_id'];
    $description = trim($data['description'] ?? '');
    $purchaseDate = $data['purchase_date'] ?? date('Y-m-d');
    $purchasePrice = isset($data['purchase_price']) && is_numeric($data['purchase_price']) ? (float)$data['purchase_price'] : 0;
    $currentValue = isset($data['current_value']) && is_numeric($data['current_value']) ? (float)$data['current_value'] : $purchasePrice;
    $supplier = trim($data['supplier'] ?? '');
    $location = trim($data['location'] ?? '');
    $status = in_array(($data['status'] ?? 'active'), ['active', 'inactive', 'maintenance', 'disposed']) ? $data['status'] : 'active';
    $assignedTo = isset($data['assigned_to']) && is_numeric($data['assigned_to']) ? (int)$data['assigned_to'] : null;
    $warrantyExpiry = $data['warranty_expiry'] ?? null;
    $serialNumber = trim($data['serial_number'] ?? '');
    $notes = trim($data['notes'] ?? '');
    $createdBy = isset($data['created_by']) && is_numeric($data['created_by']) ? (int)$data['created_by'] : 1; // Default to admin

    // Check for duplicate asset code
    $checkSql = "SELECT id FROM assets WHERE asset_code = ? LIMIT 1";
    $checkStmt = $conn->prepare($checkSql);
    $checkStmt->bind_param('s', $assetCode);
    $checkStmt->execute();
    $checkResult = $checkStmt->get_result();

    if ($checkResult->num_rows > 0) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Asset code already exists']);
        exit;
    }

    // Insert asset
    $sql = "INSERT INTO assets (
        asset_code, name, category_id, description, purchase_date, purchase_price,
        current_value, supplier, location, status, assigned_to, warranty_expiry,
        serial_number, notes, created_by, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())";

    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Prepare failed: ' . $conn->error);
    }

    $stmt->bind_param('sisssddsssssssi',
        $assetCode,
        $name,
        $categoryId,
        $description,
        $purchaseDate,
        $purchasePrice,
        $currentValue,
        $supplier,
        $location,
        $status,
        $assignedTo,
        $warrantyExpiry,
        $serialNumber,
        $notes,
        $createdBy
    );

    if ($stmt->execute()) {
        $newId = $conn->insert_id;
        echo json_encode([
            'success' => true,
            'message' => 'Asset created successfully',
            'id' => $newId
        ]);
    } else {
        throw new Exception('Failed to create asset: ' . $stmt->error);
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>
