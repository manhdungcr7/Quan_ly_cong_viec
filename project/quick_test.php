<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\quick_test.php
// Quick test for all API endpoints

echo "<h1>🚀 Quick API Test - Quản lý Công việc</h1>";
echo "<style>body{font-family:Arial,sans-serif;margin:20px;} .test-result{margin:10px 0;padding:10px;border-radius:4px;} .success{background:#dcfce7;color:#166534;} .error{background:#fef2f2;color:#dc2626;} .warning{background:#fef3c7;color:#92400e;} table{border-collapse:collapse;width:100%;} th,td{border:1px solid #ddd;padding:8px;text-align:left;} th{background:#f2f2f2;}</style>";

require_once __DIR__ . '/config.php';

try {
    $conn = db();
    ensureSchema($conn);
    echo "<div class='test-result success'>✅ Database connection: SUCCESS</div>";

    $modules = [
        'documents', 'staff', 'assets', 'exams', 'handbook',
        'research', 'projects', 'schedule', 'reminders', 'legal_documents'
    ];

    echo "<h2>📊 Module Status</h2>";
    echo "<table>";
    echo "<tr><th>Module</th><th>API Files</th><th>Database Table</th><th>Records</th><th>Status</th></tr>";

    foreach ($modules as $module) {
        $apiFiles = ['get.php', 'add.php', 'update.php', 'delete.php'];
        $apiExists = 0;
        foreach ($apiFiles as $file) {
            if (file_exists(__DIR__ . "/modules/$module/$file")) {
                $apiExists++;
            }
        }

        $tableExists = false;
        $recordCount = 0;
        $tableName = $module;
        if ($module === 'research') $tableName = 'research_projects';

        try {
            $result = $conn->query("SHOW TABLES LIKE '$tableName'");
            if ($result && $result->num_rows > 0) {
                $tableExists = true;
                $countResult = $conn->query("SELECT COUNT(*) as count FROM `$tableName`");
                if ($countResult) {
                    $countRow = $countResult->fetch_assoc();
                    $recordCount = $countRow['count'];
                }
            }
        } catch (Exception $e) {
            // Table might not exist
        }

        $apiStatus = $apiExists === 4 ? '✅ Complete' : "⚠️ Missing " . (4 - $apiExists);
        $tableStatus = $tableExists ? '✅ Exists' : '❌ Missing';
        $overallStatus = ($apiExists === 4 && $tableExists) ? 'success' : 'warning';

        echo "<tr>";
        echo "<td>$module</td>";
        echo "<td>$apiExists/4</td>";
        echo "<td>$tableStatus</td>";
        echo "<td>$recordCount</td>";
        echo "<td class='$overallStatus'>$apiStatus</td>";
        echo "</tr>";
    }

    echo "</table>";

    echo "<h2>🔗 Quick API Tests</h2>";

    // Test Documents API
    echo "<h3>Documents API Test</h3>";
    testEndpoint('/project/modules/documents/get.php', 'GET');
    testEndpoint('/project/modules/staff/get.php', 'GET');
    testEndpoint('/project/modules/assets/get.php', 'GET');

} catch (Exception $e) {
    echo "<div class='test-result error'>❌ Database connection: FAILED - " . $e->getMessage() . "</div>";
}

function testEndpoint($url, $method = 'GET', $data = null) {
    echo "<div class='test-result'>";
    echo "<strong>Testing: $method $url</strong><br>";

    $context = null;
    if ($method === 'POST' && $data) {
        $context = stream_context_create([
            'http' => [
                'method' => 'POST',
                'header' => 'Content-Type: application/json',
                'content' => json_encode($data)
            ]
        ]);
    }

    try {
        $result = @file_get_contents('http://localhost:8080' . $url, false, $context);
        if ($result) {
            $json = json_decode($result, true);
            if ($json && isset($json['success'])) {
                echo "✅ Response: " . ($json['success'] ? 'SUCCESS' : 'API Error') . "<br>";
                if (isset($json['total'])) {
                    echo "📊 Records: " . $json['total'] . "<br>";
                }
            } else {
                echo "⚠️ Invalid JSON response<br>";
            }
        } else {
            echo "❌ No response<br>";
        }
    } catch (Exception $e) {
        echo "❌ Error: " . $e->getMessage() . "<br>";
    }

    echo "</div>";
}

echo "<hr>";
echo "<p><strong>📝 Next Steps:</strong></p>";
echo "<ul>";
echo "<li>1. Truy cập <a href='/project/demo_database_integration.html' target='_blank'>Demo Page</a> để test chi tiết</li>";
echo "<li>2. Kiểm tra <a href='/project/test_apis.php' target='_blank'>API Status</a> để xem tình trạng tất cả modules</li>";
echo "<li>3. Mở dashboard và test các chức năng CRUD</li>";
echo "<li>4. Nếu có lỗi, kiểm tra PHP error logs và database connection</li>";
echo "</ul>";
?>
