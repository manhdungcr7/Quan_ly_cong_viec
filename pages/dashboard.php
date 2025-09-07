<?php
session_start();
require_once __DIR__ . '/../project/config.php';
if (!isset($_SESSION['user_id'])) {
    header('Location: /index.php');
    exit;
}

// Lấy thông tin user từ database thay vì chỉ dựa vào session
$userId = (int)($_SESSION['user_id'] ?? 0);
$conn = db();

// Truy vấn thông tin user mới nhất từ database
$stmt = $conn->prepare('SELECT id, username, email FROM users WHERE id = ? LIMIT 1');
$stmt->bind_param('i', $userId);
$stmt->execute();
$result = $stmt->get_result();
$user = $result->fetch_assoc();
$stmt->close();

if (!$user) {
    // User không tồn tại, logout
    session_destroy();
    header('Location: /index.php');
    exit;
}

// Cập nhật session với thông tin mới nhất
$_SESSION['username'] = $user['username'];
$_SESSION['email'] = $user['email'];

$username = $user['username'];
$userEmail = $user['email'];

mysqli_report(MYSQLI_REPORT_OFF);

function safe_count(mysqli $c, string $table): int {
    try {
        $res = $c->query("SELECT COUNT(*) c FROM `$table`");
        if ($res) { $row = $res->fetch_assoc(); return (int)$row['c']; }
    } catch (Throwable $e) {
        return 0;
    }
    return 0;
}

$stats = [
    'documents' => safe_count($conn,'documents'),
    'staff'     => safe_count($conn,'staff'),
    'assets'    => safe_count($conn,'assets'),
    'research'  => safe_count($conn,'research_projects'),
    'schedules' => safe_count($conn,'schedules')
];
?>
<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="backend-enabled" content="1">
    <title>Dashboard - Khoa An ninh điều tra</title>
    <link rel="icon" type="image/png" href="../assets/images/logo-khoa-anninh.png">
    <link rel="stylesheet" href="../assets/css/vendor/fontawesome.min.css">
    <link rel="stylesheet" href="../assets/css/main.css">
    <link rel="stylesheet" href="../assets/css/tw-shim.css">
    <link rel="stylesheet" href="../assets/css/dashboard.css">
    <link rel="stylesheet" href="../assets/css/assets.css">
    <link rel="stylesheet" href="../assets/css/documents.css">
    <link rel="stylesheet" href="../assets/css/staff.css">
    <link rel="stylesheet" href="../assets/css/schedules.css">
    <link rel="stylesheet" href="../assets/css/staff-modal.css">
    <link rel="stylesheet" href="../dist/style.css">
    <script src="../assets/js/vendor/xlsx/xlsx.full.min.js"></script>
    <script src="../assets/js/idb.js"></script>
    <script src="../assets/js/vendor/react/react18.production.min.js" data-react-official defer></script>
    <script src="../assets/js/vendor/react/react-dom18.production.min.js" data-react-official defer></script>
    <script src="../assets/js/vendor/react/react.production.min.js"></script>
    <script src="../assets/js/vendor/react/react-dom.production.min.js"></script>
    <script src="../assets/js/vendor/react/react-loader.js"></script>
    <script>
        // Set user data từ PHP để JavaScript có thể sử dụng
        window.USER_DATA = {
            id: <?= $userId ?>,
            username: <?= json_encode($username, JSON_HEX_TAG | JSON_HEX_AMP) ?>,
            email: <?= json_encode($userEmail, JSON_HEX_TAG | JSON_HEX_AMP) ?>,
            avatar: <?= json_encode(strtoupper(substr($username,0,1)), JSON_HEX_TAG | JSON_HEX_AMP) ?>
        };
        
        (function(){
            var VER='20250823-6';
            if(window.__DASHBOARD_REQUESTED_VERSION && window.__DASHBOARD_REQUESTED_VERSION>=VER){
                console.log('[DashboardLoader] Existing or newer request '+window.__DASHBOARD_REQUESTED_VERSION+' ≥ '+VER+'; skip inject');
                return;
            }
            window.__DASHBOARD_REQUESTED_VERSION = VER;
            var already = Array.from(document.scripts).some(s=>/dashboard\.js\?v=20250823-6/.test(s.src));
            if(!already){
                var tag=document.createElement('script');
                tag.src='../assets/js/dashboard.js?v='+VER+'&loader=' + Date.now();
                tag.setAttribute('data-dashboard-build', VER);
                document.head.appendChild(tag);
                console.log('[DashboardLoader] Injected dashboard.js '+VER);

                // Load documents.js after dashboard.js
                var docsTag = document.createElement('script');
                docsTag.src='../assets/js/documents.js?v=' + Date.now();
                document.head.appendChild(docsTag);
                console.log('[DashboardLoader] Injected documents.js');

                // Load staff.js after documents.js
                var staffTag = document.createElement('script');
                staffTag.src='../assets/js/staff.js?v=' + Date.now();
                document.head.appendChild(staffTag);
                console.log('[DashboardLoader] Injected staff.js');

                // Add test button after staff.js loads
                staffTag.onload = function() {
                    setTimeout(() => {
                        const testBtn = document.createElement('button');
                        testBtn.textContent = '🧪 TEST DOCUMENTS';
                        testBtn.style.cssText = 'position:fixed;bottom:50px;left:20px;z-index:10000;padding:10px 15px;background:#ff6b35;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:14px;font-weight:600;';
                        testBtn.onclick = () => {
                            console.log('Testing DocumentsManager...');
                            if (typeof DocumentsManager !== 'undefined') {
                                console.log('✅ DocumentsManager found');
                                try {
                                    if (!window.documentsManager) {
                                        window.documentsManager = new DocumentsManager();
                                        console.log('✅ DocumentsManager instance created');
                                    }
                                    window.documentsManager.initialize();
                                    console.log('✅ DocumentsManager initialized');
                                } catch (error) {
                                    console.error('❌ Error initializing DocumentsManager:', error);
                                }
                            } else {
                                console.error('❌ DocumentsManager not found');
                            }
                        };
                        document.body.appendChild(testBtn);
                        console.log('[DashboardLoader] Test button added');
                    }, 1000);
                };
            }
        })();
    </script>
</head>
<body>
    <div class="dashboard-container">
        <header class="dashboard-header">
            <div class="header-content">
                <div class="header-left">
                    <div class="header-logo">
                        <img src="../assets/images/logo-khoa-anninh.png" alt="Logo Khoa An ninh điều tra" width="40" height="40" />
                        <div>
                            <h1>Khoa An ninh điều tra</h1>
                            <p class="subtitle">Quản lý công việc</p>
                        </div>
                    </div>
                </div>
                <div class="header-right">
                    <div class="header-notifications">
                        <button id="notifBell" class="notif-bell" aria-label="Thông báo" title="Thông báo" aria-expanded="false">
                            <i class="fas fa-bell" aria-hidden="true"></i>
                            <span id="notifBadge" class="notif-badge" hidden>0</span>
                        </button>
                        <div id="notifDropdown" class="notif-dropdown" hidden>
                            <div class="notif-head">Thông báo</div>
                            <ul id="notifList" class="notif-list"></ul>
                            <div class="notif-actions">
                                <button id="notifMarkAll" class="btn btn-sm">Đánh dấu đã đọc</button>
                                <button id="notifClear" class="btn btn-sm btn-outline">Xóa tất cả</button>
                            </div>
                        </div>
                    </div>
                    <div class="user-info">
                        <div class="user-avatar"><?= htmlspecialchars(strtoupper(substr($username,0,1)), ENT_QUOTES,'UTF-8') ?></div>
                        <div class="user-details">
                            <strong id="userName" data-php-user="<?= htmlspecialchars($username,ENT_QUOTES,'UTF-8') ?>">Xin chào, <?= htmlspecialchars($username,ENT_QUOTES,'UTF-8') ?></strong>
                            <span id="userEmail" data-php-email="<?= htmlspecialchars($userEmail,ENT_QUOTES,'UTF-8') ?>"><?= htmlspecialchars($userEmail,ENT_QUOTES,'UTF-8') ?></span>
                        </div>
                    </div>
                    <button class="logout-btn" onclick="logout()">
                        <i class="fas fa-sign-out-alt"></i>
                        Đăng xuất
                    </button>
                </div>
            </div>
        </header>

        <main class="dashboard-main">
            <!-- Sidebar Navigation (giữ nguyên như cũ) -->
            <aside class="dashboard-sidebar">
                <button id="sidebarToggle" class="sidebar-toggle" aria-label="Thu hẹp thanh điều hướng" title="Thu hẹp">
                    <svg id="sidebarToggleIcon" width="18" height="18" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                        <rect x="3" y="4" width="8" height="16" rx="2" fill="#fff" opacity="0.9"/>
                        <rect x="13" y="4" width="8" height="16" rx="2" fill="#fff" opacity="0.55"/>
                    </svg>
                </button>
                <div class="sidebar-search">
                    <input type="text" id="sidebarSearch" placeholder="Tìm nhanh (văn bản, cán bộ, tài sản, dự án)" aria-label="Tìm nhanh" autocomplete="off" />
                    <div id="sidebarSearchEmpty" class="sidebar-search-empty" style="display:none"></div>
                    <div id="sidebarSearchSuggest" class="sidebar-suggest" style="display:none"></div>
                </div>
                <nav class="nav-menu">
                    <div class="nav-section">
                        <h3 class="nav-section-title">Tổng quan</h3>
                        <ul class="nav-links">
                            <li>
                                <a href="#" class="nav-link active" data-module="dashboard">
                                    <i class="fas fa-home"></i>
                                    <span class="nav-text">Trang chủ</span>
                                </a>
                            </li>
                        </ul>
                    </div>
                    <div class="nav-section">
                        <h3 class="nav-section-title">Quản lý hành chính</h3>
                        <ul class="nav-links">
                            <li>
                                <a href="#" class="nav-link" data-module="documents">
                                    <i class="fas fa-file-text"></i>
                                    <span class="nav-text">Quản lý văn bản</span>
                                </a>
                            </li>
                            <li>
                                <a href="#" class="nav-link" data-module="van-ban-phap-ly">
                                    <i class="fas fa-scale-balanced"></i>
                                    <span class="nav-text">Văn bản pháp lý</span>
                                </a>
                            </li>
                            <li>
                                <a href="#" class="nav-link" data-module="staff">
                                    <i class="fas fa-users"></i>
                                    <span class="nav-text">Quản lý cán bộ</span>
                                </a>
                            </li>
                            <li>
                                <a href="#" class="nav-link" data-module="assets">
                                    <i class="fas fa-laptop"></i>
                                    <span class="nav-text">Quản lý tài sản</span>
                                </a>
                            </li>
                        </ul>
                    </div>
                    <div class="nav-section">
                        <h3 class="nav-section-title">Nghiệp vụ giảng dạy</h3>
                        <ul class="nav-links">
                            <li>
                                <a href="#" class="nav-link" data-module="khao-thi">
                                    <i class="fas fa-clipboard-check"></i>
                                    <span class="nav-text">Công tác khảo thí</span>
                                </a>
                            </li>
                            <li>
                                <a href="#" class="nav-link" data-module="danh-muc">
                                    <i class="fas fa-book-open"></i>
                                    <span class="nav-text">Sổ tay công tác</span>
                                </a>
                            </li>
                        </ul>
                    </div>
                    <div class="nav-section">
                        <h3 class="nav-section-title">Nghiên cứu & Dự án</h3>
                        <ul class="nav-links">
                            <li>
                                <a href="#" class="nav-link" data-module="research">
                                    <i class="fas fa-microscope"></i>
                                    <span class="nav-text">Nghiên cứu khoa học</span>
                                </a>
                            </li>
                            <li>
                                <a href="#" class="nav-link" data-module="projects">
                                    <i class="fas fa-diagram-project"></i>
                                    <span class="nav-text">Quản lý dự án</span>
                                </a>
                            </li>
                        </ul>
                    </div>
                    <div class="nav-section">
                        <h3 class="nav-section-title">Công cụ hỗ trợ</h3>
                        <ul class="nav-links">
                            <li>
                                <a href="#" class="nav-link" data-module="schedules">
                                    <i class="fas fa-calendar"></i>
                                    <span class="nav-text">Lịch công tác</span>
                                </a>
                            </li>
                            <li>
                                <a href="#" class="nav-link" data-module="reminders">
                                    <i class="fas fa-bell"></i>
                                    <span class="nav-text">Nhắc việc</span>
                                </a>
                            </li>
                            <li>
                                <a href="#" class="nav-link" data-module="reports">
                                    <i class="fas fa-chart-line"></i>
                                    <span class="nav-text">Báo cáo tổng hợp</span>
                                </a>
                            </li>
                        </ul>
                    </div>
                </nav>
            </aside>

            <section class="dashboard-content">
                <nav id="breadcrumbs" class="breadcrumbs" aria-label="breadcrumbs"></nav>
                <div id="dashboard-overview">
                    <!-- Content sẽ được load dynamically -->
                </div>
                <div id="reminders-root" style="display:none"></div>
            </section>
        </main>
    </div>

    <!-- Modal containers (giữ nguyên) -->
    <div id="modalContainer"></div>
    <div id="importPreviewModal" style="display:none;position:fixed;inset:0;background:rgba(15,23,42,0.35);z-index:9999;align-items:center;justify-content:center;">
        <div style="background:#fff;border-radius:14px;box-shadow:0 10px 30px rgba(0,0,0,0.18);padding:18px 18px 12px;max-width:880px;width:92vw;max-height:86vh;overflow:auto;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                <div style="font-weight:700;color:#0f172a;font-size:18px">Xem trước dữ liệu nhập</div>
                <button id="importPreviewClose" style="border:none;background:transparent;font-size:22px;color:#64748b;cursor:pointer">×</button>
            </div>
            <div id="importPreviewBody"></div>
            <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:12px;">
                <button id="importPreviewCancel" style="padding:8px 14px;border-radius:8px;border:1px solid #e2e8f0;background:#f8fafc;color:#0f172a;font-weight:600">Hủy</button>
                <button id="importPreviewConfirm" style="padding:8px 14px;border-radius:8px;border:none;background:#22c55e;color:#fff;font-weight:700">Lưu vào bộ nhớ</button>
            </div>
        </div>
    </div>

    <!-- Scripts (giữ nguyên thứ tự) -->
    <script src="../assets/js/idb.js"></script>
    <script src="../assets/js/database.js"></script>
    <script src="../assets/js/storage.js"></script>
    <script src="../assets/js/vendor/chart.js/chart.umd.min.js"></script>
    <script src="../assets/js/research.js"></script>
    <script src="../assets/js/schedules.js"></script>
    <script>
        document.addEventListener('DOMContentLoaded', function() {
            try {
                if (window.ScheduleManager) {
                    window._scheduleManager = new window.ScheduleManager();
                }
            } catch (err) {
                console.error('Failed to init ScheduleManager', err);
            }
        });
    </script>
    <script src="../assets/js/assets.js"></script>
    <!-- documents.js and staff.js are dynamically injected above -->
    <script>
        // Add debug button
        document.addEventListener('DOMContentLoaded', function() {
            setTimeout(() => {
                const btn = document.createElement('button');
                btn.textContent = '🐛 FORCE SHOW TABLE';
                btn.style.cssText = 'position:fixed;bottom:20px;left:20px;z-index:10000;padding:10px 15px;background:#ff0000;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:14px;font-weight:600;';
                btn.onclick = () => {
                    console.log('Force showing debug table');
                    window.forceShowTable();
                };
                document.body.appendChild(btn);
            }, 1000);
        });
    </script>
    <script src="../assets/js/staff.js"></script>
    <script>
        document.addEventListener('DOMContentLoaded', function () {
            try {
                document.querySelectorAll('.dashboard-sidebar [data-module="hoso-bai"]').forEach(function (el) {
                    var li = el.closest('li') || el;
                    if (li && li.parentNode) li.parentNode.removeChild(li);
                });
            } catch (e) { console.warn('Prune deprecated menu failed', e); }
        });
    </script>
    <script src="../assets/js/reminders-react.js?v=20250821-1"></script>
    <script src="../assets/js/legal-docs-react.js?v=20250821-1"></script>
    <script src="../assets/js/exams-react.js?v=20250823-1"></script>
    <script>
        window.__ensureExamsModule = function(){
            if(window.ExamsModule?.renderInto) return true;
            var s=document.createElement('script');
            s.src='../assets/js/exams-react.js?v=20250822-2&reload=' + Date.now();
            document.body.appendChild(s);
            return false;
        };
    </script>
    <script>
        (function(){
            var warn = [];
            var reactOk = !!(window.React && (React.createElement) && window.ReactDOM && (ReactDOM.createRoot || ReactDOM.render));
            if (!reactOk) warn.push('React/ReactDOM');
            if (warn.length) console.warn('Thiếu thư viện bắt buộc:', warn.join(', '));
            if (!reactOk) {
                var s1 = document.createElement('script');
                s1.src = '../assets/js/vendor/react/react.production.min.js?fallback=' + Date.now();
                s1.onload = function(){
                    var s2 = document.createElement('script');
                    s2.src = '../assets/js/vendor/react/react-dom.production.min.js?fallback=' + Date.now();
                    s2.onload = function(){
                        if (window.__mountRemindersReact) { try { window.__mountRemindersReact(); } catch(e){ console.warn('Late mount reminders failed', e); } }
                    };
                    document.head.appendChild(s2);
                };
                document.head.appendChild(s1);
            }
        })();
    </script>
    <script>
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', function() {
                navigator.serviceWorker.register('../sw.js').then(function(reg){
                    console.log('[SW] registered', reg.scope);
                    function tryActivateNewWorker() {
                        if (!reg) return;
                        if (reg.waiting) {
                            reg.waiting.postMessage({ type: 'SKIP_WAITING' });
                            return;
                        }
                    }

                    fetch('/app-version.json', { cache: 'no-cache' }).then(function(r){
                        if (!r.ok) return null; return r.json();
                    }).then(function(remote){
                        if (!remote) return;
                        fetch('/app-version.json').then(function(r){
                            if (!r.ok) return null; return r.json();
                        }).then(function(local){
                            var remoteVer = remote && remote.version;
                            var localVer = local && local.version;
                            if (remoteVer && localVer && remoteVer !== localVer) {
                                console.log('[SW] Version mismatch', localVer, '→', remoteVer);
                                tryActivateNewWorker();
                                setTimeout(function(){
                                    if (confirm('Có phiên bản giao diện mới. Tải lại trang để cập nhật?')) location.reload(true);
                                }, 300);
                            }
                        }).catch(()=>{});
                    }).catch(()=>{});

                }).catch(function(err){ console.warn('SW registration failed', err); });
            });
        }
    </script>
    <script src="../assets/js/version-check.js"></script>
    <script>
        // Đảm bảo user info được cập nhật từ PHP, không dùng localStorage/cache cũ
        document.addEventListener('DOMContentLoaded', () => {
            // Override logout function
            window.logout = function() {
                if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
                    window.location.href = '/logout.php';
                }
            };

            // Cập nhật user info từ PHP data thay vì localStorage
            if (window.USER_DATA) {
                const userNameEl = document.getElementById('userName');
                const userEmailEl = document.getElementById('userEmail');
                const userAvatarEl = document.querySelector('.user-avatar');
                
                if (userNameEl) userNameEl.textContent = 'Xin chào, ' + window.USER_DATA.username;
                if (userEmailEl) userEmailEl.textContent = window.USER_DATA.email;
                if (userAvatarEl) userAvatarEl.textContent = window.USER_DATA.avatar;
            }

            // Merge storage counts with database
            if (window.StorageManager) {
                const sm = new StorageManager();
                function mergeCount(localKey){
                    const el = document.getElementById(localKey+'-count');
                    if(!el) return;
                    const dbVal = parseInt(el.textContent||'0',10);
                    const localVal = sm.count(localKey);
                    if(localVal > dbVal) el.textContent = localVal;
                }
                ['documents','schedules','assets','staff','research'].forEach(k=>mergeCount(k));
            }
        });
    </script>
    <script>
        // Force override user data từ PHP, không cho localStorage/cache ghi đè
        document.addEventListener('DOMContentLoaded', () => {
            // Override logout function
            window.logout = function() {
                if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
                    window.location.href = '/logout.php';
                }
            };

            // Force update user info từ PHP data - không thể bị override
            if (window.USER_DATA) {
                console.log('Forcing user data update:', window.USER_DATA);
                
                // Update DOM elements với force
                const updateUserInfo = () => {
                    const userNameEl = document.getElementById('userName');
                    const userEmailEl = document.getElementById('userEmail');
                    const userAvatarEls = document.querySelectorAll('.user-avatar');
                    
                    if (userNameEl) {
                        userNameEl.textContent = 'Xin chào, ' + window.USER_DATA.username;
                        userNameEl.setAttribute('data-user-id', window.USER_DATA.id);
                    }
                    if (userEmailEl) {
                        userEmailEl.textContent = window.USER_DATA.email;
                    }
                    userAvatarEls.forEach(el => {
                        if (el) el.textContent = window.USER_DATA.avatar;
                    });
                };

                // Gọi ngay lập tức
                updateUserInfo();
                
                // Gọi lại sau 100ms để đảm bảo override mọi script khác
                setTimeout(updateUserInfo, 100);
                
                // Gọi lại sau 500ms để đảm bảo override dashboard.js
                setTimeout(updateUserInfo, 500);
                
                // Override bất kỳ hàm nào cố gắng set user info từ localStorage
                const originalSetItem = localStorage.setItem;
                localStorage.setItem = function(key, value) {
                    if (key === 'currentUser' || key === 'userInfo') {
                        console.warn('Blocked localStorage override for user data');
                        return;
                    }
                    return originalSetItem.call(this, key, value);
                };
                
                // Clear bất kỳ user data cũ nào trong localStorage
                localStorage.removeItem('currentUser');
                localStorage.removeItem('userInfo');
                localStorage.removeItem('userData');
                
                // Set user data mới từ PHP
                localStorage.setItem('authenticatedUser', JSON.stringify(window.USER_DATA));
            }

            // Merge storage counts with database (giữ nguyên)
            if (window.StorageManager) {
                const sm = new StorageManager();
                function mergeCount(localKey){
                    const el = document.getElementById(localKey+'-count');
                    if(!el) return;
                    const dbVal = parseInt(el.textContent||'0',10);
                    const localVal = sm.count(localKey);
                    if(localVal > dbVal) el.textContent = localVal;
                }
                ['documents','schedules','assets','staff','research'].forEach(k=>mergeCount(k));
            }
        });

        // Override window load event để force update user info
        window.addEventListener('load', () => {
            if (window.USER_DATA) {
                setTimeout(() => {
                    const userNameEl = document.getElementById('userName');
                    const userEmailEl = document.getElementById('userEmail');
                    
                    if (userNameEl && !userNameEl.textContent.includes(window.USER_DATA.username)) {
                        userNameEl.textContent = 'Xin chào, ' + window.USER_DATA.username;
                    }
                    if (userEmailEl && userEmailEl.textContent !== window.USER_DATA.email) {
                        userEmailEl.textContent = window.USER_DATA.email;
                    }
                }, 1000); // Đợi tất cả script load xong
            }
        });

        // Override bất kỳ mutation nào cố gắng thay đổi user info
        if (window.MutationObserver && window.USER_DATA) {
            const observer = new MutationObserver((mutations) => {
                mutations.forEach((mutation) => {
                    if (mutation.type === 'childList' || mutation.type === 'characterData') {
                        const userNameEl = document.getElementById('userName');
                        const userEmailEl = document.getElementById('userEmail');
                        
                        if (userNameEl && !userNameEl.textContent.includes(window.USER_DATA.username)) {
                            userNameEl.textContent = 'Xin chào, ' + window.USER_DATA.username;
                        }
                        if (userEmailEl && userEmailEl.textContent !== window.USER_DATA.email) {
                            userEmailEl.textContent = window.USER_DATA.email;
                        }
                    }
                });
            });
            
            // Observer DOM changes
            observer.observe(document.body, {
                childList: true,
                subtree: true,
                characterData: true
            });
        }
    </script>
    <script>
        // API utility
        window.API = {
            baseUrl: '/project/api.php',
            
            async request(path, options = {}) {
                const url = `${this.baseUrl}?path=${path}`;
                const response = await fetch(url, {
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    ...options
                });
                
                if (!response.ok) {
                    throw new Error(`API Error: ${response.status}`);
                }
                
                return response.json();
            },
            
            get(path, params = {}) {
                const query = new URLSearchParams(params).toString();
                const fullPath = query ? `${path}&${query}` : path;
                return this.request(fullPath, { method: 'GET' });
            },
            
            post(path, data) {
                return this.request(path, {
                    method: 'POST',
                    body: JSON.stringify(data)
                });
            }
        };

        // Update stats from database
        async function updateStatsFromDB() {
            try {
                const stats = await window.API.get('stats');
                Object.entries(stats).forEach(([key, value]) => {
                    const element = document.getElementById(`${key}-count`);
                    if (element) {
                        element.textContent = value;
                    }
                });
            } catch (error) {
                console.warn('Failed to load stats from DB:', error);
                // Fallback to localStorage
                if (window.StorageManager) {
                    const sm = new StorageManager();
                    ['documents','schedules','assets','staff','research'].forEach(key => {
                        const el = document.getElementById(key+'-count');
                        if (el) el.textContent = sm.count(key);
                    });
                }
            }
        }

        document.addEventListener('DOMContentLoaded', () => {
            // Force update user info từ PHP data
            if (window.USER_DATA) {
                const updateUserInfo = () => {
                    const userNameEl = document.getElementById('userName');
                    const userEmailEl = document.getElementById('userEmail');
                    const userAvatarEls = document.querySelectorAll('.user-avatar');
                    
                    if (userNameEl) {
                        userNameEl.textContent = 'Xin chào, ' + window.USER_DATA.username;
                    }
                    if (userEmailEl) {
                        userEmailEl.textContent = window.USER_DATA.email;
                    }
                    userAvatarEls.forEach(el => {
                        if (el) el.textContent = window.USER_DATA.avatar;
                    });
                };
                
                updateUserInfo();
                setTimeout(updateUserInfo, 100);
            }

            // Update stats from database
            updateStatsFromDB();

            // Override logout function
            window.logout = function() {
                if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
                    window.location.href = '/logout.php';
                }
            };
        });
    </script>
</body>
</html>