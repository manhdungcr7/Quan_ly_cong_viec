<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\api.php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

session_start();
require_once __DIR__ . '/config.php';

// Kiểm tra authentication
if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['error' => 'Unauthorized']);
    exit;
}

$method = $_SERVER['REQUEST_METHOD'];
$path = $_GET['path'] ?? '';
$userId = $_SESSION['user_id'];

try {
    $conn = db();
    
    switch ($path) {
        case 'stats':
            if ($method === 'GET') {
                echo json_encode(getStats($conn));
            }
            break;
        case 'debug-db':
            if($method==='GET'){
                $dbName = DB_NAME;
                $tables=[]; $res=$conn->query('SHOW TABLES');
                while($row=$res->fetch_array()) $tables[]=$row[0];
                echo json_encode(['db'=>$dbName,'tables'=>$tables]);
            }
            break;
            
        case 'documents':
            handleDocuments($conn, $method, $userId);
            break;
            
        case 'staff':
            handleStaff($conn, $method, $userId);
            break;
            
        case 'assets':
            handleAssets($conn, $method, $userId);
            break;
            
        case 'research':
            handleResearch($conn, $method, $userId);
            break;
            
        case 'schedules':
            handleSchedules($conn, $method, $userId);
            break;
            
        case 'reminders':
            handleReminders($conn, $method, $userId);
            break;
            
        default:
            http_response_code(404);
            echo json_encode(['error' => 'Endpoint not found']);
    }
    
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => $e->getMessage()]);
}

// =====================================================
// HELPER FUNCTIONS
// =====================================================

function getStats($conn) {
    $stats = [];
    
    $tables = [
        'documents' => 'documents',
        'staff' => 'staff', 
        'assets' => 'assets',
        'research' => 'research_projects',
        'schedules' => 'schedules',
        'reminders' => 'reminders'
    ];
    
    foreach ($tables as $key => $table) {
        try {
            $result = $conn->query("SELECT COUNT(*) as count FROM `$table`");
            $row = $result->fetch_assoc();
            $stats[$key] = (int)$row['count'];
        } catch (Exception $e) {
            $stats[$key] = 0;
        }
    }
    
    return $stats;
}

function handleDocuments($conn, $method, $userId) {
    switch ($method) {
        case 'GET':
            $limit     = (int)($_GET['limit'] ?? 100);
            $offset    = (int)($_GET['offset'] ?? 0);
            $search    = trim($_GET['search'] ?? '');
            $direction = trim($_GET['direction'] ?? '');

            $where = [];
            $params = [];
            $types  = '';

            if ($search !== '') {
                $where[] = '(d.title LIKE ? OR d.document_number LIKE ? OR d.sender LIKE ?)';
                $term = "%$search%";
                $params[] = $term; $types .= 's';
                $params[] = $term; $types .= 's';
                $params[] = $term; $types .= 's';
            }
            if ($direction !== '' && in_array($direction, ['incoming','outgoing'])) {
                $where[] = 'd.direction = ?';
                $params[] = $direction; $types .= 's';
            }

            $whereSql = $where ? ('WHERE '.implode(' AND ',$where)) : '';

            $sql = "SELECT d.*, dt.name as type_name, u1.username as created_by_name, u2.username as assigned_to_name
                    FROM documents d
                    LEFT JOIN document_types dt ON d.type_id = dt.id
                    LEFT JOIN users u1 ON d.created_by = u1.id
                    LEFT JOIN users u2 ON d.assigned_to = u2.id
                    $whereSql
                    ORDER BY d.created_at DESC
                    LIMIT ? OFFSET ?";

            try {
                $stmt = $conn->prepare($sql);
            } catch (Exception $pe) {
                http_response_code(500);
                echo json_encode(['error'=>'Prepare failed','detail'=>$pe->getMessage(),'sql'=>$sql]);
                return;
            }
            // add limit/offset
            $params[] = $limit;   $types .= 'i';
            $params[] = $offset;  $types .= 'i';

            if ($types !== '') {
                $stmt->bind_param($types, ...$params);
            }

            $stmt->execute();
            $res = $stmt->get_result();
            $docs = $res->fetch_all(MYSQLI_ASSOC);
            echo json_encode($docs);
            break;
            
        case 'POST':
            $data = json_decode(file_get_contents('php://input'), true) ?: [];
            // Basic validation
            $required = ['document_number','title','direction','document_date'];
            foreach ($required as $f) {
                if (empty($data[$f])) {
                    http_response_code(422);
                    echo json_encode(['error' => "Missing field $f"]);
                    return;
                }
            }
            $typeId = isset($data['type_id']) && $data['type_id']!=='' ? (int)$data['type_id'] : null;
            $direction = $data['direction'] === 'outgoing' ? 'outgoing' : 'incoming';
            $receivedDate = ($direction === 'incoming') ? ($data['received_date'] ?? $data['document_date']) : null;
            $sender = $data['sender'] ?? '';
            $receiver = $data['receiver'] ?? '';
            $priority = in_array(($data['priority'] ?? 'normal'), ['low','normal','high','urgent']) ? $data['priority'] : 'normal';
            $content  = $data['content'] ?? '';

            $sql = "INSERT INTO documents (document_number,title,type_id,direction,sender,receiver,content,document_date,received_date,priority,created_by)
                    VALUES (?,?,?,?,?,?,?,?,?,?,?)";
            try {
                $stmt = $conn->prepare($sql);
            } catch (Exception $pe) {
                http_response_code(500);
                echo json_encode(['error'=>'Prepare failed','detail'=>$pe->getMessage(),'sql'=>$sql]);
                return;
            }
            $stmt->bind_param('ssisssssssi',
                $data['document_number'],
                $data['title'],
                $typeId,
                $direction,
                $sender,
                $receiver,
                $content,
                $data['document_date'],
                $receivedDate,
                $priority,
                $userId
            );
            if ($stmt->execute()) {
                echo json_encode(['success'=>true,'id'=>$conn->insert_id]);
            } else {
                http_response_code(500);
                echo json_encode(['error'=>'Failed to create document']);
            }
            break;
    }
}

function handleStaff($conn, $method, $userId) {
    switch ($method) {
        case 'GET':
            $sql = "SELECT * FROM v_staff_full ORDER BY full_name";
            $result = $conn->query($sql);
            $staff = $result->fetch_all(MYSQLI_ASSOC);
            echo json_encode($staff);
            break;
            
        case 'POST':
            $data = json_decode(file_get_contents('php://input'), true);
            
            // Tạo user trước
            $userSql = "INSERT INTO users (username, email, password, full_name, role) VALUES (?, ?, ?, ?, 'staff')";
            $userStmt = $conn->prepare($userSql);
            $defaultPassword = password_hash('123456', PASSWORD_DEFAULT);
            $userStmt->bind_param('ssss', $data['username'], $data['email'], $defaultPassword, $data['full_name']);
            
            if ($userStmt->execute()) {
                $newUserId = $conn->insert_id;
                
                // Tạo staff record
                $staffSql = "INSERT INTO staff (user_id, staff_code, full_name, phone, email, position_id, department_id, hire_date) 
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?)";
                $staffStmt = $conn->prepare($staffSql);
                $staffStmt->bind_param('issssiis',
                    $newUserId,
                    $data['staff_code'],
                    $data['full_name'],
                    $data['phone'],
                    $data['email'],
                    $data['position_id'],
                    $data['department_id'],
                    $data['hire_date']
                );
                
                if ($staffStmt->execute()) {
                    echo json_encode(['success' => true, 'id' => $conn->insert_id]);
                } else {
                    throw new Exception('Failed to create staff record');
                }
            } else {
                throw new Exception('Failed to create user account');
            }
            break;
    }
}

function handleAssets($conn, $method, $userId) {
    switch ($method) {
        case 'GET':
            $sql = "SELECT a.*, ac.name as category_name, u.username as assigned_to_name 
                    FROM assets a 
                    LEFT JOIN asset_categories ac ON a.category_id = ac.id
                    LEFT JOIN users u ON a.assigned_to = u.id
                    ORDER BY a.created_at DESC";
            $result = $conn->query($sql);
            $assets = $result->fetch_all(MYSQLI_ASSOC);
            echo json_encode($assets);
            break;
            
        case 'POST':
            $data = json_decode(file_get_contents('php://input'), true);
            
            $sql = "INSERT INTO assets (asset_code, name, category_id, description, purchase_date, purchase_price, current_value, supplier, location, created_by) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
            
            $stmt = $conn->prepare($sql);
            $stmt->bind_param('ssissddssi',
                $data['asset_code'],
                $data['name'],
                $data['category_id'],
                $data['description'],
                $data['purchase_date'],
                $data['purchase_price'],
                $data['purchase_price'], // current_value = purchase_price initially
                $data['supplier'],
                $data['location'],
                $userId
            );
            
            if ($stmt->execute()) {
                echo json_encode(['success' => true, 'id' => $conn->insert_id]);
            } else {
                throw new Exception('Failed to create asset');
            }
            break;
    }
}

function handleSchedules($conn, $method, $userId) {
    switch ($method) {
        case 'GET':
            $start = $_GET['start'] ?? date('Y-m-01');
            $end = $_GET['end'] ?? date('Y-m-t');
            
            $sql = "SELECT s.*, et.name as type_name, et.color, u.username as organizer_name 
                    FROM schedules s 
                    LEFT JOIN event_types et ON s.type_id = et.id
                    LEFT JOIN users u ON s.organizer_id = u.id
                    WHERE DATE(s.start_datetime) BETWEEN ? AND ?
                    ORDER BY s.start_datetime";
                    
            $stmt = $conn->prepare($sql);
            $stmt->bind_param('ss', $start, $end);
            $stmt->execute();
            $result = $stmt->get_result();
            $schedules = $result->fetch_all(MYSQLI_ASSOC);
            
            echo json_encode($schedules);
            break;
    }
}

function handleResearch($conn, $method, $userId) {
    switch ($method) {
        case 'GET':
            $sql = "SELECT rp.*, rl.name as level_name, rf.name as field_name, u.username as pi_name 
                    FROM research_projects rp 
                    LEFT JOIN research_levels rl ON rp.level_id = rl.id
                    LEFT JOIN research_fields rf ON rp.field_id = rf.id
                    LEFT JOIN users u ON rp.principal_investigator_id = u.id
                    ORDER BY rp.created_at DESC";
            $result = $conn->query($sql);
            $projects = $result->fetch_all(MYSQLI_ASSOC);
            echo json_encode($projects);
            break;
    }
}

function handleReminders($conn, $method, $userId) {
    switch ($method) {
        case 'GET':
            $sql = "SELECT r.*, u.username as assigned_to_name 
                    FROM reminders r 
                    LEFT JOIN users u ON r.assigned_to = u.id
                    WHERE r.assigned_to = ? OR r.created_by = ?
                    ORDER BY r.due_datetime ASC";
            $stmt = $conn->prepare($sql);
            $stmt->bind_param('ii', $userId, $userId);
            $stmt->execute();
            $result = $stmt->get_result();
            $reminders = $result->fetch_all(MYSQLI_ASSOC);
            echo json_encode($reminders);
            break;
    }
}
?>