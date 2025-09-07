<?php
require_once __DIR__.'/config.php';
header('Content-Type: application/json; charset=utf-8');
$conn = db();
$isOnline = (defined('DB_ONLINE') && DB_ONLINE===true && $conn instanceof mysqli && empty($conn->connect_error));
$info = [
  'online' => $isOnline,
  'host' => DB_HOST,
  'db' => DB_NAME,
  'error' => $isOnline ? null : ($GLOBALS['DB_CONNECTION_ERROR'] ?? ($conn->connect_error ?? 'unknown')),
  'tables' => []
];
if ($isOnline) {
  try {
    $res = $conn->query("SHOW TABLES");
    while($res && ($row=$res->fetch_array())){ $info['tables'][] = $row[0]; }
  } catch (Throwable $e) {
    $info['tables_error']=$e->getMessage();
  }
}
echo json_encode($info, JSON_PRETTY_PRINT|JSON_UNESCAPED_UNICODE);
?>