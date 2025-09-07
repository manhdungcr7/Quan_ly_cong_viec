<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\database_info.php
header('Content-Type: application/json; charset=utf-8');

try {
    // Include config
    require_once 'config.php';

    // Test connection
    $conn = new mysqli($servername, $username, $password, $dbname);

    if ($conn->connect_error) {
        echo json_encode([
            'success' => false,
            'error' => 'Connection failed: ' . $conn->connect_error,
            'timestamp' => date('Y-m-d H:i:s')
        ]);
        exit;
    }

    // Get database info
    $dbInfo = [
        'server' => $servername,
        'database' => $dbname,
        'connection_status' => 'Connected',
        'charset' => $conn->character_set_name(),
        'version' => $conn->server_info
    ];

    // Get table list
    $tables = [];
    $result = $conn->query("SHOW TABLES");
    if ($result) {
        while ($row = $result->fetch_array()) {
            $tableName = $row[0];

            // Get table info
            $tableInfo = $conn->query("DESCRIBE `$tableName`");
            $columns = [];
            if ($tableInfo) {
                while ($col = $tableInfo->fetch_assoc()) {
                    $columns[] = [
                        'name' => $col['Field'],
                        'type' => $col['Type'],
                        'null' => $col['Null'],
                        'key' => $col['Key'],
                        'default' => $col['Default']
                    ];
                }
            }

            // Get record count
            $countResult = $conn->query("SELECT COUNT(*) as count FROM `$tableName`");
            $recordCount = $countResult ? $countResult->fetch_assoc()['count'] : 0;

            $tables[] = [
                'name' => $tableName,
                'columns' => $columns,
                'record_count' => $recordCount
            ];
        }
    }

    echo json_encode([
        'success' => true,
        'database_info' => $dbInfo,
        'tables' => $tables,
        'total_tables' => count($tables),
        'timestamp' => date('Y-m-d H:i:s')
    ]);

    $conn->close();

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'timestamp' => date('Y-m-d H:i:s')
    ]);
}
?>
