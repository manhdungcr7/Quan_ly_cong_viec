<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\test_apis.php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

require_once __DIR__ . '/config.php';

$results = [
    'timestamp' => date('Y-m-d H:i:s'),
    'database_connection' => false,
    'modules' => []
];

try {
    $conn = db();
    ensureSchema($conn);
    $results['database_connection'] = true;

    $modules = [
        'documents' => 'documents',
        'staff' => 'staff',
        'assets' => 'assets',
        'exams' => 'exams',
        'handbook' => 'handbook',
        'research' => 'research_projects',
        'projects' => 'projects',
        'schedule' => 'schedules',
        'reminders' => 'reminders',
        'legal_documents' => 'legal_documents'
    ];

    foreach ($modules as $moduleName => $tableName) {
        $moduleResult = [
            'name' => $moduleName,
            'table' => $tableName,
            'api_endpoints' => [],
            'table_exists' => false,
            'record_count' => 0
        ];

        // Check if table exists
        try {
            $checkResult = $conn->query("SHOW TABLES LIKE '$tableName'");
            $moduleResult['table_exists'] = $checkResult && $checkResult->num_rows > 0;
        } catch (Exception $e) {
            $moduleResult['table_error'] = $e->getMessage();
        }

        // Check API endpoints
        $endpoints = ['get.php', 'add.php', 'update.php', 'delete.php'];
        foreach ($endpoints as $endpoint) {
            $filePath = __DIR__ . "/modules/$moduleName/$endpoint";
            $moduleResult['api_endpoints'][$endpoint] = file_exists($filePath);
        }

        // Get record count if table exists
        if ($moduleResult['table_exists']) {
            try {
                $countResult = $conn->query("SELECT COUNT(*) as count FROM `$tableName`");
                if ($countResult) {
                    $countRow = $countResult->fetch_assoc();
                    $moduleResult['record_count'] = (int)$countRow['count'];
                }
            } catch (Exception $e) {
                $moduleResult['count_error'] = $e->getMessage();
            }
        }

        $results['modules'][] = $moduleResult;
    }

} catch (Exception $e) {
    $results['error'] = $e->getMessage();
}

echo json_encode($results, JSON_PRETTY_PRINT);
?>
