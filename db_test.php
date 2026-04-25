<?php
require_once __DIR__ . '/config.php';

try {
    $db = getDB();
    $stmt = $db->query('SELECT 1');
    $result = $stmt->fetch();
    echo "DB OK: " . json_encode($result) . "\n";
} catch (Exception $e) {
    echo "DB error: " . $e->getMessage() . "\n";
}
