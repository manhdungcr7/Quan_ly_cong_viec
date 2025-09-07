<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\simple_test.php
header('Content-Type: text/html; charset=utf-8');

echo "<h1>🧪 Simple API Test</h1>";
echo "<style>body{font-family:Arial,sans-serif;margin:20px;} .test{margin:10px 0;padding:10px;border:1px solid #ddd;border-radius:4px;} .success{background:#e8f5e8;border-color:#4caf50;} .error{background:#ffebee;border-color:#f44336;} .info{background:#e3f2fd;border-color:#2196f3;} button{margin:5px;padding:8px 16px;border:none;border-radius:4px;cursor:pointer;} .success-btn{background:#4caf50;color:white;} .error-btn{background:#f44336;color:white;} .info-btn{background:#2196f3;color:white;}</style>";

$modules = ['documents', 'staff', 'assets', 'exams', 'handbook', 'research', 'projects', 'schedule', 'reminders', 'legal_documents'];

echo "<div class='test info'>";
echo "<h3>Test từng module:</h3>";
foreach ($modules as $module) {
    echo "<button class='info-btn' onclick='testModule(\"$module\")'>Test $module</button>";
}
echo "</div>";

echo "<div id='results'></div>";

echo "<script>
function testModule(module) {
    const resultsDiv = document.getElementById('results');
    resultsDiv.innerHTML = '<div class=\"test info\">Đang test module: ' + module + '...</div>';

    // Test GET
    fetch('/project/modules/' + module + '/get.php?limit=5')
        .then(response => response.json())
        .then(data => {
            let html = '<div class=\"test success\">';
            html += '<h4>✅ ' + module.toUpperCase() + ' - GET Success</h4>';
            html += '<p>Total records: ' + (data.total || data.data.length) + '</p>';
            if (data.data && data.data.length > 0) {
                html += '<details><summary>Xem sample data</summary><pre>' + JSON.stringify(data.data[0], null, 2) + '</pre></details>';
            }
            html += '</div>';
            resultsDiv.innerHTML = html;
        })
        .catch(error => {
            resultsDiv.innerHTML = '<div class=\"test error\">❌ ' + module.toUpperCase() + ' - GET Failed: ' + error.message + '</div>';
        });
}

// Test Documents specifically
function testDocuments() {
    testModule('documents');
}

// Auto test documents on load
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(() => testModule('documents'), 1000);
});
</script>";

// Test direct database connection
echo "<div class='test info'>";
echo "<h3>🔍 Test Database Connection:</h3>";
try {
    require_once __DIR__ . '/config.php';
    $conn = db();
    $result = $conn->query("SELECT COUNT(*) as count FROM documents");
    $row = $result->fetch_assoc();
    echo "<div class='test success'>✅ Database OK - Documents table has {$row['count']} records</div>";
} catch (Exception $e) {
    echo "<div class='test error'>❌ Database Error: " . $e->getMessage() . "</div>";
}
echo "</div>";
?>
