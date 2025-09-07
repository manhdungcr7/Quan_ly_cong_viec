<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\modules\legal_documents\get.php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

require_once __DIR__ . '/../../config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'OPTIONS') {
    exit(0);
}

if ($method !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

try {
    $conn = db();
    ensureSchema($conn);

    // Parameters
    $limit = (int)($_GET['limit'] ?? 100);
    $offset = (int)($_GET['offset'] ?? 0);
    $search = trim($_GET['search'] ?? '');

    $where = [];
    $params = [];
    $types = '';

    if ($search !== '') {
        $where[] = '(r.title LIKE ? OR r.document_number LIKE ? OR r.content LIKE ?)';
        $term = "%$search%";
        $params[] = $term; $types .= 's';$params[] = $term; $types .= 's';$params[] = $term; $types .= 's';
    }

    $whereSql = $where ? ('WHERE ' . implode(' AND ', $where)) : '';

    $sql = "SELECT r.* FROM `legal_documents` r $whereSql ORDER BY r.created_at DESC LIMIT ? OFFSET ?";

    $stmt = $conn->prepare($sql);
    if (!$stmt) {
        throw new Exception('Prepare failed: ' . $conn->error);
    }

    // Add limit/offset
    $params[] = $limit; $types .= 'i';
    $params[] = $offset; $types .= 'i';

    if ($types !== '') {
        $stmt->bind_param($types, ...$params);
    }

    $stmt->execute();
    $result = $stmt->get_result();
    $records = $result->fetch_all(MYSQLI_ASSOC);

    // Get total count for pagination
    $countSql = "SELECT COUNT(*) as total FROM `legal_documents` r $whereSql";
    $countStmt = $conn->prepare($countSql);
    if ($countStmt) {
        if ($types !== '') {
            // Remove limit/offset params for count
            $countParams = array_slice($params, 0, -2);
            $countTypes = substr($types, 0, -2);
            if ($countTypes !== '') {
                $countStmt->bind_param($countTypes, ...$countParams);
            }
        }
        $countStmt->execute();
        $countResult = $countStmt->get_result();
        $total = $countResult->fetch_assoc()['total'];
    } else {
        $total = count($records);
    }

    echo json_encode([
        'success' => true,
        'data' => $records,
        'total' => $total,
        'limit' => $limit,
        'offset' => $offset
    ]);

} catch (Exception $e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage()
    ]);
}
?>