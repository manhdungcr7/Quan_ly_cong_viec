<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\modules\documents\get.php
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
    $direction = trim($_GET['direction'] ?? '');
    $status = trim($_GET['status'] ?? '');
    $priority = trim($_GET['priority'] ?? '');

    $where = [];
    $params = [];
    $types = '';

    if ($search !== '') {
        $where[] = '(d.title LIKE ? OR d.document_number LIKE ? OR d.sender LIKE ? OR d.receiver LIKE ?)';
        $term = "%$search%";
        $params[] = $term; $types .= 's';
        $params[] = $term; $types .= 's';
        $params[] = $term; $types .= 's';
        $params[] = $term; $types .= 's';
    }

    if ($direction !== '' && in_array($direction, ['incoming', 'outgoing'])) {
        $where[] = 'd.direction = ?';
        $params[] = $direction; $types .= 's';
    }

    if ($status !== '' && in_array($status, ['draft', 'pending', 'approved', 'rejected', 'archived'])) {
        $where[] = 'd.status = ?';
        $params[] = $status; $types .= 's';
    }

    if ($priority !== '' && in_array($priority, ['low', 'normal', 'high', 'urgent'])) {
        $where[] = 'd.priority = ?';
        $params[] = $priority; $types .= 's';
    }

    $whereSql = $where ? ('WHERE ' . implode(' AND ', $where)) : '';

    $sql = "SELECT d.*, dt.name as type_name, u1.username as created_by_name, u2.username as assigned_to_name
            FROM documents d
            LEFT JOIN document_types dt ON d.type_id = dt.id
            LEFT JOIN users u1 ON d.created_by = u1.id
            LEFT JOIN users u2 ON d.assigned_to = u2.id
            $whereSql
            ORDER BY d.created_at DESC
            LIMIT ? OFFSET ?";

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
    $documents = $result->fetch_all(MYSQLI_ASSOC);

    // Get total count for pagination
    $countSql = "SELECT COUNT(*) as total FROM documents d $whereSql";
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
        $total = count($documents);
    }

    echo json_encode([
        'success' => true,
        'data' => $documents,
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
