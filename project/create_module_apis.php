<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\create_module_apis.php
// Script to create API files for remaining modules

$modules = [
    'exams' => [
        'table' => 'exams',
        'fields' => [
            'exam_code' => 's',
            'title' => 's',
            'subject_id' => 'i',
            'exam_date' => 's',
            'duration' => 'i',
            'total_marks' => 'i',
            'passing_marks' => 'i',
            'status' => 's',
            'notes' => 's'
        ],
        'search_fields' => ['title', 'exam_code']
    ],
    'handbook' => [
        'table' => 'handbook',
        'fields' => [
            'title' => 's',
            'content' => 's',
            'category' => 's',
            'version' => 's',
            'status' => 's',
            'file_path' => 's',
            'tags' => 's'
        ],
        'search_fields' => ['title', 'content', 'category']
    ],
    'research' => [
        'table' => 'research_projects',
        'fields' => [
            'title' => 's',
            'description' => 's',
            'principal_investigator_id' => 'i',
            'level_id' => 'i',
            'field_id' => 'i',
            'start_date' => 's',
            'end_date' => 's',
            'budget' => 'd',
            'status' => 's',
            'progress' => 'i'
        ],
        'search_fields' => ['title', 'description']
    ],
    'projects' => [
        'table' => 'projects',
        'fields' => [
            'name' => 's',
            'description' => 's',
            'manager_id' => 'i',
            'start_date' => 's',
            'end_date' => 's',
            'budget' => 'd',
            'status' => 's',
            'priority' => 's',
            'progress' => 'i'
        ],
        'search_fields' => ['name', 'description']
    ],
    'schedule' => [
        'table' => 'schedules',
        'fields' => [
            'title' => 's',
            'description' => 's',
            'type_id' => 'i',
            'start_datetime' => 's',
            'end_datetime' => 's',
            'location' => 's',
            'organizer_id' => 'i',
            'attendees' => 's',
            'status' => 's',
            'priority' => 's'
        ],
        'search_fields' => ['title', 'description', 'location']
    ],
    'reminders' => [
        'table' => 'reminders',
        'fields' => [
            'title' => 's',
            'description' => 's',
            'due_datetime' => 's',
            'priority' => 's',
            'status' => 's',
            'assigned_to' => 'i',
            'created_by' => 'i',
            'category' => 's'
        ],
        'search_fields' => ['title', 'description']
    ],
    'legal_documents' => [
        'table' => 'legal_documents',
        'fields' => [
            'document_number' => 's',
            'title' => 's',
            'type' => 's',
            'issue_date' => 's',
            'effective_date' => 's',
            'expiry_date' => 's',
            'status' => 's',
            'content' => 's',
            'file_path' => 's',
            'tags' => 's'
        ],
        'search_fields' => ['title', 'document_number', 'content']
    ]
];

function createGetFile($moduleName, $config) {
    $table = $config['table'];
    $searchFields = $config['search_fields'];

    $searchConditions = [];
    foreach ($searchFields as $field) {
        $searchConditions[] = "r.$field LIKE ?";
    }
    $searchSql = implode(' OR ', $searchConditions);

    $content = "<?php
// filepath: d:\\PHAN MEM\\Quản lý công việc\\project\\modules\\{$moduleName}\\get.php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

require_once __DIR__ . '/../../config.php';

\$method = \$_SERVER['REQUEST_METHOD'];

if (\$method === 'OPTIONS') {
    exit(0);
}

if (\$method !== 'GET') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

try {
    \$conn = db();
    ensureSchema(\$conn);

    // Parameters
    \$limit = (int)(\$_GET['limit'] ?? 100);
    \$offset = (int)(\$_GET['offset'] ?? 0);
    \$search = trim(\$_GET['search'] ?? '');

    \$where = [];
    \$params = [];
    \$types = '';

    if (\$search !== '') {
        \$where[] = '($searchSql)';
        \$term = \"%\$search%\";
        " . str_repeat("\$params[] = \$term; \$types .= 's';", count($searchFields)) . "
    }

    \$whereSql = \$where ? ('WHERE ' . implode(' AND ', \$where)) : '';

    \$sql = \"SELECT r.* FROM `{$table}` r \$whereSql ORDER BY r.created_at DESC LIMIT ? OFFSET ?\";

    \$stmt = \$conn->prepare(\$sql);
    if (!\$stmt) {
        throw new Exception('Prepare failed: ' . \$conn->error);
    }

    // Add limit/offset
    \$params[] = \$limit; \$types .= 'i';
    \$params[] = \$offset; \$types .= 'i';

    if (\$types !== '') {
        \$stmt->bind_param(\$types, ...\$params);
    }

    \$stmt->execute();
    \$result = \$stmt->get_result();
    \$records = \$result->fetch_all(MYSQLI_ASSOC);

    // Get total count for pagination
    \$countSql = \"SELECT COUNT(*) as total FROM `{$table}` r \$whereSql\";
    \$countStmt = \$conn->prepare(\$countSql);
    if (\$countStmt) {
        if (\$types !== '') {
            // Remove limit/offset params for count
            \$countParams = array_slice(\$params, 0, -2);
            \$countTypes = substr(\$types, 0, -2);
            if (\$countTypes !== '') {
                \$countStmt->bind_param(\$countTypes, ...\$countParams);
            }
        }
        \$countStmt->execute();
        \$countResult = \$countStmt->get_result();
        \$total = \$countResult->fetch_assoc()['total'];
    } else {
        \$total = count(\$records);
    }

    echo json_encode([
        'success' => true,
        'data' => \$records,
        'total' => \$total,
        'limit' => \$limit,
        'offset' => \$offset
    ]);

} catch (Exception \$e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => \$e->getMessage()
    ]);
}
?>";

    return $content;
}

function createAddFile($moduleName, $config) {
    $table = $config['table'];
    $fields = $config['fields'];

    $requiredFields = array_keys($fields);
    $placeholders = str_repeat('?, ', count($fields) - 1) . '?';
    $typesStr = implode('', array_values($fields));

    $fieldList = implode(', ', array_keys($fields));
    $validationCode = '';
    foreach ($requiredFields as $field) {
        $validationCode .= "
    if (empty(\$data['$field'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Missing required field: $field']);
        exit;
    }";
    }

    $bindCode = '';
    foreach ($requiredFields as $field) {
        $bindCode .= "
        \$data['$field'],";
    }
    $bindCode = rtrim($bindCode, ',');

    $content = "<?php
// filepath: d:\\PHAN MEM\\Quản lý công việc\\project\\modules\\{$moduleName}\\add.php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

require_once __DIR__ . '/../../config.php';

\$method = \$_SERVER['REQUEST_METHOD'];

if (\$method === 'OPTIONS') {
    exit(0);
}

if (\$method !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

try {
    \$conn = db();
    ensureSchema(\$conn);

    \$data = json_decode(file_get_contents('php://input'), true);

    if (!\$data) {
        throw new Exception('Invalid JSON data');
    }

    // Validation{$validationCode}

    // Insert record
    \$sql = \"INSERT INTO `{$table}` ({$fieldList}, created_at, updated_at) VALUES ({$placeholders}, NOW(), NOW())\";

    \$stmt = \$conn->prepare(\$sql);
    if (!\$stmt) {
        throw new Exception('Prepare failed: ' . \$conn->error);
    }

    \$stmt->bind_param('{$typesStr}',{$bindCode});

    if (\$stmt->execute()) {
        \$newId = \$conn->insert_id;
        echo json_encode([
            'success' => true,
            'message' => '{$moduleName} record created successfully',
            'id' => \$newId
        ]);
    } else {
        throw new Exception('Failed to create record: ' . \$stmt->error);
    }

} catch (Exception \$e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => \$e->getMessage()
    ]);
}
?>";

    return $content;
}

function createUpdateFile($moduleName, $config) {
    $table = $config['table'];
    $fields = $config['fields'];

    $updateCode = '';
    foreach ($fields as $field => $type) {
        $updateCode .= "
            if (isset(\$data['$field'])) {
                \$updateFields[] = \"$field = ?\";
                \$params[] = \$data['$field'];
                \$types .= '$type';
            }";
    }

    $content = "<?php
// filepath: d:\\PHAN MEM\\Quản lý công việc\\project\\modules\\{$moduleName}\\update.php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

require_once __DIR__ . '/../../config.php';

\$method = \$_SERVER['REQUEST_METHOD'];

if (\$method === 'OPTIONS') {
    exit(0);
}

if (\$method !== 'PUT') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

try {
    \$conn = db();
    ensureSchema(\$conn);

    \$data = json_decode(file_get_contents('php://input'), true);

    if (!\$data) {
        throw new Exception('Invalid JSON data');
    }

    if (!isset(\$data['id']) || !is_numeric(\$data['id'])) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Record ID is required']);
        exit;
    }

    \$id = (int)\$data['id'];

    // Check if record exists
    \$checkSql = \"SELECT id FROM `{$table}` WHERE id = ? LIMIT 1\";
    \$checkStmt = \$conn->prepare(\$checkSql);
    \$checkStmt->bind_param('i', \$id);
    \$checkStmt->execute();
    \$checkResult = \$checkStmt->get_result();

    if (\$checkResult->num_rows === 0) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'Record not found']);
        exit;
    }

    // Build update query dynamically
    \$updateFields = [];
    \$params = [];
    \$types = '';

    {$updateCode}

    if (empty(\$updateFields)) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'No valid fields to update']);
        exit;
    }

    // Add updated_at
    \$updateFields[] = \"updated_at = NOW()\";

    \$sql = \"UPDATE `{$table}` SET \" . implode(', ', \$updateFields) . \" WHERE id = ?\";
    \$params[] = \$id;
    \$types .= 'i';

    \$stmt = \$conn->prepare(\$sql);
    if (!\$stmt) {
        throw new Exception('Prepare failed: ' . \$conn->error);
    }

    \$stmt->bind_param(\$types, ...\$params);

    if (\$stmt->execute()) {
        echo json_encode([
            'success' => true,
            'message' => '{$moduleName} record updated successfully',
            'affected_rows' => \$stmt->affected_rows
        ]);
    } else {
        throw new Exception('Failed to update record: ' . \$stmt->error);
    }

} catch (Exception \$e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => \$e->getMessage()
    ]);
}
?>";

    return $content;
}

function createDeleteFile($moduleName, $config) {
    $table = $config['table'];

    $content = "<?php
// filepath: d:\\PHAN MEM\\Quản lý công việc\\project\\modules\\{$moduleName}\\delete.php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

require_once __DIR__ . '/../../config.php';

\$method = \$_SERVER['REQUEST_METHOD'];

if (\$method === 'OPTIONS') {
    exit(0);
}

if (\$method !== 'DELETE') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

try {
    \$conn = db();
    ensureSchema(\$conn);

    // Get ID from query parameter
    \$id = isset(\$_GET['id']) ? (int)\$_GET['id'] : null;

    if (!\$id) {
        http_response_code(422);
        echo json_encode(['success' => false, 'error' => 'Record ID is required']);
        exit;
    }

    // Check if record exists
    \$checkSql = \"SELECT id FROM `{$table}` WHERE id = ? LIMIT 1\";
    \$checkStmt = \$conn->prepare(\$checkSql);
    \$checkStmt->bind_param('i', \$id);
    \$checkStmt->execute();
    \$checkResult = \$checkStmt->get_result();

    if (\$checkResult->num_rows === 0) {
        http_response_code(404);
        echo json_encode(['success' => false, 'error' => 'Record not found']);
        exit;
    }

    // Delete record
    \$sql = \"DELETE FROM `{$table}` WHERE id = ?\";
    \$stmt = \$conn->prepare(\$sql);
    if (!\$stmt) {
        throw new Exception('Prepare failed: ' . \$conn->error);
    }

    \$stmt->bind_param('i', \$id);

    if (\$stmt->execute()) {
        echo json_encode([
            'success' => true,
            'message' => '{$moduleName} record deleted successfully',
            'deleted_id' => \$id,
            'affected_rows' => \$stmt->affected_rows
        ]);
    } else {
        throw new Exception('Failed to delete record: ' . \$stmt->error);
    }

} catch (Exception \$e) {
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => \$e->getMessage()
    ]);
}
?>";

    return $content;
}

// Create API files for all modules
foreach ($modules as $moduleName => $config) {
    $moduleDir = __DIR__ . "/modules/$moduleName";

    if (!is_dir($moduleDir)) {
        mkdir($moduleDir, 0755, true);
    }

    // Create get.php
    file_put_contents("$moduleDir/get.php", createGetFile($moduleName, $config));

    // Create add.php
    file_put_contents("$moduleDir/add.php", createAddFile($moduleName, $config));

    // Create update.php
    file_put_contents("$moduleDir/update.php", createUpdateFile($moduleName, $config));

    // Create delete.php
    file_put_contents("$moduleDir/delete.php", createDeleteFile($moduleName, $config));

    echo "Created API files for module: $moduleName\n";
}

echo "All API files created successfully!\n";
?>
