<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\modules\staff\get.php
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
    $department = trim($_GET['department'] ?? '');
    $position = trim($_GET['position'] ?? '');
    $status = trim($_GET['status'] ?? 'active');

    $where = [];
    $params = [];
    $types = '';

    if ($search !== '') {
        $where[] = '(s.full_name LIKE ? OR s.staff_code LIKE ? OR s.email LIKE ? OR s.phone LIKE ?)';
        $term = "%$search%";
        $params[] = $term; $types .= 's';
        $params[] = $term; $types .= 's';
        $params[] = $term; $types .= 's';
        $params[] = $term; $types .= 's';
    }

    if ($department !== '') {
        $where[] = 's.department_id = ?';
        $params[] = (int)$department; $types .= 'i';
    }

    if ($position !== '') {
        $where[] = 's.position_id = ?';
        $params[] = (int)$position; $types .= 'i';
    }

    if ($status === 'active') {
        $where[] = 'u.is_active = 1';
    } elseif ($status === 'inactive') {
        $where[] = 'u.is_active = 0';
    }

    $whereSql = $where ? ('WHERE ' . implode(' AND ', $where)) : '';

    $sql = "SELECT s.*, u.username, u.email as user_email, u.is_active, u.last_login, u.created_at as user_created_at,
                   p.name as position_name, d.name as department_name
            FROM staff s
            LEFT JOIN users u ON s.user_id = u.id
            LEFT JOIN positions p ON s.position_id = p.id
            LEFT JOIN departments d ON s.department_id = d.id
            $whereSql
            ORDER BY s.full_name ASC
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
    $staff = $result->fetch_all(MYSQLI_ASSOC);

    // Get total count for pagination
    $countSql = "SELECT COUNT(*) as total FROM staff s
                 LEFT JOIN users u ON s.user_id = u.id
                 $whereSql";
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
        $total = count($staff);
    }

    echo json_encode([
        'success' => true,
        'data' => $staff,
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
