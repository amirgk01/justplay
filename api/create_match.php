<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require_once __DIR__ . '/../config.php';

$data = json_decode(file_get_contents('php://input'), true);

$title     = trim($data['title'] ?? '');
$dateTime  = trim($data['date_time'] ?? '');
$creatorId = intval($data['creator_id'] ?? 1);
$players   = intval($data['players_needed'] ?? 10);
$skill     = trim($data['skill_level'] ?? 'intermediate');
$fee       = intval($data['fee'] ?? 0);
$type      = trim($data['type'] ?? 'public');
$code      = trim($data['code'] ?? '');

if (!$title || !$dateTime) {
    echo json_encode(['success' => false, 'message' => 'Title and date are required']);
    exit;
}

// Validate type
if (!in_array($type, ['public', 'private'], true)) {
    $type = 'public';
}

try {
    $pdo = getDB();

    $stmt = $pdo->prepare(
        "INSERT INTO matches (title, date_time, creator_id, players_needed, skill_level, fee, type, code, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'open')"
    );
    $stmt->execute([
        $title,
        $dateTime,
        $creatorId,
        $players,
        $skill,
        $fee,
        $type,
        $code ?: null
    ]);

    echo json_encode([
        'success' => true,
        'message' => 'Match created!',
        'id' => $pdo->lastInsertId()
    ]);

} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Server error: ' . $e->getMessage()
    ]);
}
