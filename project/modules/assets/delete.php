<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\modules\assets\delete.php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

require_once __DIR__ . '/../../config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'OPTIONS') {
    exit(0);
}

if ($method !== 'DELETE') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

try {
    $conn = db();
    ensureSchema($conn);

    // Get ID from query parameter
    $id = isset($_GET['id']) ? (int)$_GET['id'] : null;

    if (!$id) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Asset ID is required']);
        exit;
    }

    // Check if asset exists
    $checkSql = "SELECT id, asset_code, name FROM assets WHERE id = ? LIMIT 1";
    $checkStmt = $conn->prepare($checkSql);
    $checkStmt->bind_param('i', $id);
    $checkStmt->execute();
    $checkResult = $checkStmt->get_result();

    if ($checkResult->num_rows === 0) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'Asset not found']);
        exit;
    }

    $asset = $checkResult->fetch_assoc();

    // Delete asset
    $sql = "DELETE FROM assets WHERE id = ?";
    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Prepare failed: ' . $conn->error);
    }

    $stmt->bind_param('i', $id);

    if ($stmt->execute()) {
        echo json_encode([
            'success' => true,
            'message' => 'Asset deleted successfully',
            'deleted_id' => $id,
            'asset_code' => $asset['asset_code'],
            'asset_name' => $asset['name'],
            'affected_rows' => $stmt->affected_rows
        ]);
    } else {
        throw new Exception('Failed to delete asset: ' . $stmt->error);
    }

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>
