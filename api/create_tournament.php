<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config.php';

$data = json_decode(file_get_contents('php://input'), true);

$owner_id   = intval($data['owner_id'] ?? $data['creator_id'] ?? 0);
$name       = trim($data['name'] ?? '');
$stadium_id = intval($data['stadium_id'] ?? 0);
$start      = trim($data['start_date'] ?? '');
$end        = trim($data['end_date'] ?? '');
$teams      = intval($data['max_teams'] ?? 8);
$prize      = trim($data['prize'] ?? '');
$fee        = intval($data['entry_fee'] ?? 0);
$desc       = trim($data['description'] ?? '');
$status     = trim($data['status'] ?? 'open');

if (!$owner_id || !$name) {
  echo json_encode(['success' => false, 'message' => 'Missing required fields']);
  exit;
}

try {
  $pdo = getDB();

  // Check owner role - only stadium_owner can create tournaments
  $check = $pdo->prepare("SELECT role FROM users WHERE id = ?");
  $check->execute([$owner_id]);
  $user = $check->fetch(PDO::FETCH_ASSOC);

  if (!$user || $user['role'] !== 'stadium_owner') {
    echo json_encode(['success' => false, 'message' => 'Only stadium owners can create tournaments']);
    exit;
  }

  $stmt = $pdo->prepare(
    "INSERT INTO tournaments (name, creator_id, stadium_id, start_date, end_date, max_teams, prize, entry_fee, status, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  );
  $stmt->execute([$name, $owner_id, $stadium_id ?: null, $start ?: null, $end ?: null, $teams, $prize, $fee, $status, $desc]);

  echo json_encode(['success' => true, 'message' => 'Tournament created!', 'id' => $pdo->lastInsertId()]);

} catch(Exception $e) {
  echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>
    'success' => false,
    'message' => $e->getMessage()
  ]);
}
?>