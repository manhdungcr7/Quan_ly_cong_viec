<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);
require_once __DIR__ . '/config.php';

$conn = db();
echo "<pre>";
echo "DATABASE(): ";
$r = $conn->query("SELECT DATABASE() db");
echo $r->fetch_assoc()['db'] . "\n";

echo "Autocommit: " . ($conn->autocommit(true) ? 'ON' : 'OFF (just turned ON)') . "\n";

$before = $conn->query("SELECT COUNT(*) c FROM users")->fetch_assoc()['c'];
echo "Users before: $before\n";

$username = 'dbg_' . time();
$email = $username . '@example.com';
$pass = password_hash('test123', PASSWORD_BCRYPT);

$stmt = $conn->prepare("INSERT INTO users (username,email,password) VALUES (?,?,?)");
$stmt->bind_param('sss', $username, $email, $pass);
$ok = $stmt->execute();
echo "Execute OK? " . ($ok ? 'yes' : 'no') . "\n";
echo "Affected rows: " . $stmt->affected_rows . "\n";
echo "Insert ID: " . $conn->insert_id . "\n";

$after = $conn->query("SELECT COUNT(*) c FROM users")->fetch_assoc()['c'];
echo "Users after: $after\n";

$last = $conn->query("SELECT id,username,email,created_at FROM users ORDER BY id DESC LIMIT 1")->fetch_assoc();
echo "Last row: " . print_r($last, true) . "\n";
echo "</pre>";