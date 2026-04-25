<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

require_once __DIR__ . '/../config.php';

try {
    $db = getDB();
    $stmt = $db->query('SELECT * FROM matches ORDER BY date_time ASC');
    $matches = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode($matches);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to fetch matches', 'details' => $e->getMessage()]);
}
