<?php
// filepath: d:\PHAN MEM\Quản lý công việc\project\system_status.php
header('Content-Type: text/html; charset=utf-8');

echo "<!DOCTYPE html>
<html lang='vi'>
<head>
    <meta charset='UTF-8'>
    <meta name='viewport' content='width=device-width, initial-scale=1.0'>
    <title>System Status - Quản lý Công việc</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
        .container { max-width: 1000px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
        h1 { color: #1d4ed8; text-align: center; }
        .status-card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 15px; margin: 10px 0; }
        .status { padding: 3px 8px; border-radius: 4px; font-size: 12px; font-weight: bold; display: inline-block; margin: 2px; }
        .status.success { background: #dcfce7; color: #166534; }
        .status.error { background: #fef2f2; color: #dc2626; }
        .status.warning { background: #fef3c7; color: #92400e; }
        .metric { display: inline-block; margin: 5px 10px 5px 0; }
        .metric strong { color: #1d4ed8; }
        .refresh-btn { background: #3b82f6; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; margin: 10px 0; }
        .refresh-btn:hover { background: #2563eb; }
        .section { margin: 20px 0; }
        .section h2 { color: #1d4ed8; border-bottom: 2px solid #e2e8f0; padding-bottom: 5px; }
        table { width: 100%; border-collapse: collapse; margin: 10px 0; }
        th, td { border: 1px solid #e2e8f0; padding: 8px; text-align: left; }
        th { background: #f8fafc; font-weight: bold; }
        .summary { background: #eff6ff; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
    </style>
</head>
<body>
    <div class='container'>
        <h1>📊 System Status Dashboard</h1>
        <p style='text-align: center; color: #64748b;'>Trạng thái tổng quan hệ thống Quản lý Công việc</p>

        <button class='refresh-btn' onclick='location.reload()'>🔄 Refresh Status</button>

        <div class='summary'>
            <h2>📈 Tóm tắt hệ thống</h2>
            <div id='summaryContent'>Đang tải...</div>
        </div>

        <div class='section'>
            <h2>🗄️ Database Status</h2>
            <div id='dbStatus'>Đang kiểm tra...</div>
        </div>

        <div class='section'>
            <h2>🔗 API Endpoints</h2>
            <div id='apiStatus'>Đang kiểm tra...</div>
        </div>

        <div class='section'>
            <h2>📋 Modules Overview</h2>
            <div id='modulesStatus'>Đang tải...</div>
        </div>
    </div>

    <script>
        let systemData = {};

        // Load all status data
        async function loadSystemStatus() {
            try {
                // Load API test data
                const apiResponse = await fetch('/project/test_apis.php');
                const apiData = await apiResponse.json();

                // Load database info
                const dbResponse = await fetch('/project/database_info.php');
                const dbData = await dbResponse.json();

                systemData = { api: apiData, db: dbData };
                renderStatus();

            } catch (error) {
                document.getElementById('summaryContent').innerHTML = `<p class='status error'>Lỗi tải dữ liệu: ${error.message}</p>`;
            }
        }

        // Render status
        function renderStatus() {
            renderSummary();
            renderDatabaseStatus();
            renderAPIStatus();
            renderModulesStatus();
        }

        // Render summary
        function renderSummary() {
            const api = systemData.api;
            const db = systemData.db;

            let html = `
                <div class='metric'><strong>🕒 Thời gian:</strong> ${api.timestamp}</div>
                <div class='metric'><strong>🗄️ Database:</strong> <span class='status ${db.success ? 'success' : 'error'}'>${db.success ? 'OK' : 'Error'}</span></div>
                <div class='metric'><strong>🔗 API Modules:</strong> ${api.modules.length}</div>
                <div class='metric'><strong>📊 Tables:</strong> ${db.total_tables}</div>
            `;

            if (api.error) {
                html += `<div class='metric'><strong>❌ API Error:</strong> <span class='status error'>${api.error}</span></div>`;
            }

            document.getElementById('summaryContent').innerHTML = html;
        }

        // Render database status
        function renderDatabaseStatus() {
            const db = systemData.db;

            if (!db.success) {
                document.getElementById('dbStatus').innerHTML = `<p class='status error'>Database Error: ${db.error}</p>`;
                return;
            }

            let html = `
                <div class='status-card'>
                    <h3>Database Connection</h3>
                    <div class='metric'><strong>Server:</strong> ${db.database_info.server}</div>
                    <div class='metric'><strong>Database:</strong> ${db.database_info.database}</div>
                    <div class='metric'><strong>Status:</strong> <span class='status success'>${db.database_info.connection_status}</span></div>
                    <div class='metric'><strong>Version:</strong> ${db.database_info.version}</div>
                    <div class='metric'><strong>Charset:</strong> ${db.database_info.charset}</div>
                    <div class='metric'><strong>Total Tables:</strong> ${db.total_tables}</div>
                </div>

                <h3>Tables Detail</h3>
                <table>
                    <thead>
                        <tr>
                            <th>Table Name</th>
                            <th>Columns</th>
                            <th>Records</th>
                            <th>Status</th>
                        </tr>
                    </thead>
                    <tbody>
            `;

            db.tables.forEach(table => {
                const status = table.record_count > 0 ? 'success' : 'warning';
                const statusText = table.record_count > 0 ? 'Has Data' : 'Empty';

                html += `
                    <tr>
                        <td>${table.name}</td>
                        <td>${table.columns.length}</td>
                        <td>${table.record_count}</td>
                        <td><span class='status ${status}'>${statusText}</span></td>
                    </tr>
                `;
            });

            html += '</tbody></table>';
            document.getElementById('dbStatus').innerHTML = html;
        }

        // Render API status
        function renderAPIStatus() {
            const api = systemData.api;

            if (api.error) {
                document.getElementById('apiStatus').innerHTML = `<p class='status error'>API Error: ${api.error}</p>`;
                return;
            }

            let html = '<div class=\"status-card\"><h3>API Endpoints Status</h3>';

            api.modules.forEach(module => {
                const apiStatus = Object.values(module.api_endpoints).every(exists => exists);
                const tableStatus = module.table_exists;

                html += `
                    <div style='margin: 10px 0; padding: 10px; background: #f9fafb; border-radius: 4px;'>
                        <strong>${module.name.charAt(0).toUpperCase() + module.name.slice(1).replace('_', ' ')}</strong><br>
                        <span class='metric'>API: <span class='status ${apiStatus ? "success" : "error"}'>${apiStatus ? "OK" : "Error"}</span></span>
                        <span class='metric'>Table: <span class='status ${tableStatus ? "success" : "error"}'>${tableStatus ? "OK" : "Missing"}</span></span>
                        <span class='metric'>Records: ${module.record_count}</span>
                    </div>
                `;
            });

            html += '</div>';
            document.getElementById('apiStatus').innerHTML = html;
        }

        // Render modules status
        function renderModulesStatus() {
            const api = systemData.api;

            if (api.error) {
                document.getElementById('modulesStatus').innerHTML = `<p class='status error'>Modules Error: ${api.error}</p>`;
                return;
            }

            let totalEndpoints = 0;
            let workingEndpoints = 0;
            let totalRecords = 0;

            api.modules.forEach(module => {
                totalEndpoints += 4; // 4 endpoints per module
                if (Object.values(module.api_endpoints).every(exists => exists)) {
                    workingEndpoints += 4;
                }
                totalRecords += module.record_count;
            });

            let html = `
                <div class='status-card'>
                    <div class='metric'><strong>Total Modules:</strong> ${api.modules.length}</div>
                    <div class='metric'><strong>Total Endpoints:</strong> ${totalEndpoints}</div>
                    <div class='metric'><strong>Working Endpoints:</strong> <span class='status ${workingEndpoints === totalEndpoints ? 'success' : 'warning'}'>${workingEndpoints}/${totalEndpoints}</span></div>
                    <div class='metric'><strong>Total Records:</strong> ${totalRecords}</div>
                    <div class='metric'><strong>System Health:</strong> <span class='status ${workingEndpoints === totalEndpoints ? 'success' : 'warning'}'>${Math.round((workingEndpoints/totalEndpoints)*100)}%</span></div>
                </div>
            `;

            document.getElementById('modulesStatus').innerHTML = html;
        }

        // Load data on page load
        document.addEventListener('DOMContentLoaded', loadSystemStatus);
    </script>
</body>
</html>";
