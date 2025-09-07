<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\api_test_page.php
header('Content-Type: text/html; charset=utf-8');

echo "<!DOCTYPE html>
<html lang='vi'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>API Test Page - Quản lý Công việc</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
        .container { max-width: 1200px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        h1 { color: #1d4ed8; text-align: center; }
        .module-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 15px; margin-top: 20px; }
        .module-card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; background: #fafafa; }
        .module-card h3 { color: #1d4ed8; margin-top: 0; font-size: 16px; }
        .status { padding: 3px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; display: inline-block; margin: 2px; }
        .status.success { background: #dcfce7; color: #166534; }
        .status.error { background: #fef2f2; color: #dc2626; }
        .status.warning { background: #fef3c7; color: #92400e; }
        .api-test { margin-top: 8px; }
        button { background: #3b82f6; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; margin: 2px; font-size: 12px; }
        button:hover { background: #2563eb; }
        button:disabled { background: #9ca3af; cursor: not-allowed; }
        .result { margin-top: 8px; padding: 8px; background: #f9fafb; border-radius: 4px; font-family: monospace; font-size: 11px; max-height: 150px; overflow-y: auto; display: none; }
        .summary { background: #eff6ff; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
        .summary h2 { margin-top: 0; color: #1d4ed8; }
        .test-controls { margin: 10px 0; }
        .test-controls button { margin-right: 10px; }
    </style>
</head>
<body>
    <div class='container'>
        <h1>🧪 API Test Page</h1>
        <p style='text-align: center; color: #64748b;'>Test trực tiếp các API endpoints của hệ thống Quản lý Công việc</p>

        <div class='summary'>
            <h2>📊 Tóm tắt hệ thống</h2>
            <div id='systemSummary'>Đang tải...</div>
        </div>

        <div class='test-controls'>
            <button onclick='testAllAPIs()'>Test All APIs</button>
            <button onclick='clearResults()'>Clear Results</button>
            <button onclick='showDatabaseInfo()'>Database Info</button>
        </div>

        <div class='module-grid' id='moduleGrid'>
            <!-- Modules will be loaded here -->
        </div>
    </div>

    <script>
        let modules = [];

        // Load system summary
        async function loadSystemSummary() {
            try {
                const response = await fetch('/project/test_apis.php');
                const data = await response.json();

                let html = `
                    <p><strong>🕒 Thời gian:</strong> ${data.timestamp}</p>
                    <p><strong>🗄️ Database:</strong> <span class='status ${data.database_connection ? 'success' : 'error'}'>${data.database_connection ? 'Kết nối thành công' : 'Kết nối thất bại'}</span></p>
                    <p><strong>📁 Modules:</strong> ${data.modules.length} modules</p>
                `;

                if (data.error) {
                    html += `<p><strong>❌ Lỗi:</strong> ${data.error}</p>`;
                }

                document.getElementById('systemSummary').innerHTML = html;
                modules = data.modules;
                renderModules();
            } catch (error) {
                document.getElementById('systemSummary').innerHTML = `<p class='status error'>Lỗi tải dữ liệu: ${error.message}</p>`;
            }
        }

        // Render modules
        function renderModules() {
            const grid = document.getElementById('moduleGrid');
            let html = '';

            modules.forEach(module => {
                const apiStatus = Object.values(module.api_endpoints).every(exists => exists);
                const tableStatus = module.table_exists;

                html += `
                    <div class='module-card'>
                        <h3>${module.name.charAt(0).toUpperCase() + module.name.slice(1).replace('_', ' ')}</h3>
                        <p><strong>Records:</strong> ${module.record_count}</p>
                        <p><strong>API:</strong> <span class='status ${apiStatus ? 'success' : 'error'}'>${apiStatus ? 'OK' : 'Error'}</span></p>
                        <p><strong>DB:</strong> <span class='status ${tableStatus ? 'success' : 'error'}'>${tableStatus ? 'OK' : 'Missing'}</span></p>

                        <div class='api-test'>
                            <button onclick='testAPI(\"${module.name}\", \"get\")'>GET</button>
                            <button onclick='testAPI(\"${module.name}\", \"add\")'>ADD</button>
                            <button onclick='testAPI(\"${module.name}\", \"update\")'>UPDATE</button>
                            <button onclick='testAPI(\"${module.name}\", \"delete\")'>DELETE</button>
                        </div>
                        <div id='result-${module.name}' class='result'></div>
                    </div>
                `;
            });

            grid.innerHTML = html;
        }

        // Test API endpoints
        async function testAPI(moduleName, action) {
            const resultDiv = document.getElementById(`result-${moduleName}`);
            const buttons = resultDiv.parentElement.querySelectorAll('button');
            buttons.forEach(btn => btn.disabled = true);

            resultDiv.style.display = 'block';
            resultDiv.innerHTML = 'Testing...';

            try {
                let url = `/project/modules/${moduleName}/${action}.php`;
                let options = { method: 'GET' };

                if (action === 'add') {
                    options.method = 'POST';
                    options.headers = { 'Content-Type': 'application/json' };
                    options.body = JSON.stringify(getSampleData(moduleName));
                } else if (action === 'update') {
                    options.method = 'PUT';
                    options.headers = { 'Content-Type': 'application/json' };
                    options.body = JSON.stringify({ id: 1, title: 'Updated Title' });
                } else if (action === 'delete') {
                    url += '?id=1';
                    options.method = 'DELETE';
                }

                const startTime = Date.now();
                const response = await fetch(url);
                const endTime = Date.now();

                const data = await response.json();

                resultDiv.innerHTML = `
                    <strong>${action.toUpperCase()} (${endTime - startTime}ms)</strong><br>
                    <strong>Status:</strong> ${response.status}<br>
                    <strong>Success:</strong> ${data.success ? '✅' : '❌'}<br>
                    <strong>Response:</strong><br>
                    <pre>${JSON.stringify(data, null, 2)}</pre>
                `;

            } catch (error) {
                resultDiv.innerHTML = `<strong class='status error'>Error: ${error.message}</strong>`;
            } finally {
                buttons.forEach(btn => btn.disabled = false);
            }
        }

        // Test all APIs
        async function testAllAPIs() {
            for (const module of modules) {
                await testAPI(module.name, 'get');
                await new Promise(resolve => setTimeout(resolve, 200)); // Small delay
            }
        }

        // Clear results
        function clearResults() {
            document.querySelectorAll('.result').forEach(div => {
                div.style.display = 'none';
                div.innerHTML = '';
            });
        }

        // Show database info
        function showDatabaseInfo() {
            fetch('/project/database_info.php')
                .then(response => response.json())
                .then(data => {
                    let info = 'Database Info:\\n\\n';
                    info += `Server: ${data.database_info.server}\\n`;
                    info += `Database: ${data.database_info.database}\\n`;
                    info += `Status: ${data.database_info.connection_status}\\n`;
                    info += `Version: ${data.database_info.version}\\n`;
                    info += `Tables: ${data.total_tables}\\n\\n`;

                    info += 'Tables:\\n';
                    data.tables.forEach(table => {
                        info += `- ${table.name}: ${table.record_count} records\\n`;
                    });

                    alert(info);
                })
                .catch(error => {
                    alert('Database Error: ' + error.message);
                });
        }

        // Sample data for testing
        function getSampleData(moduleName) {
            const samples = {
                documents: {
                    document_number: 'TEST/2025',
                    title: 'Văn bản test',
                    direction: 'incoming',
                    document_date: '2025-08-31'
                },
                staff: {
                    staff_code: 'TEST001',
                    full_name: 'Nguyễn Văn Test',
                    email: 'test@example.com'
                },
                assets: {
                    asset_code: 'TEST001',
                    name: 'Tài sản test',
                    category_id: 1
                }
            };

            return samples[moduleName] || { title: 'Test Record', description: 'This is a test record' };
        }

        // Load data on page load
        document.addEventListener('DOMContentLoaded', loadSystemSummary);
    </script>
</body>
</html>";
