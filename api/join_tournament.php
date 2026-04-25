<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config.php';

$data = json_decode(file_get_contents('php://input'), true);

$player_id     = intval($data['player_id'] ?? 0);
$tournament_id = intval($data['tournament_id'] ?? 0);
$team_id       = intval($data['team_id'] ?? 0);

if (!$player_id || !$tournament_id) {
  echo json_encode(['success' => false, 'message' => 'Missing required fields']);
  exit;
}

try {
  $pdo = getDB();

  // Check if already joined
  $already = $pdo->prepare("SELECT id FROM tournament_entries WHERE tournament_id = ? AND player_id = ?");
  $already->execute([$tournament_id, $player_id]);
  if ($already->fetch()) {
    echo json_encode(['success' => false, 'message' => 'Already joined this tournament']);
    exit;
  }

  // Check capacity
  $tourn = $pdo->prepare(
    "SELECT max_teams, (SELECT COUNT(*) FROM tournament_entries WHERE tournament_id = ?) as entries FROM tournaments WHERE id = ?"
  );
  $tourn->execute([$tournament_id, $tournament_id]);
  $t = $tourn->fetch(PDO::FETCH_ASSOC);

  if ($t && $t['entries'] >= $t['max_teams']) {
    echo json_encode(['success' => false, 'message' => 'Tournament is full']);
    exit;
  }

  $stmt = $pdo->prepare("INSERT INTO tournament_entries (tournament_id, player_id, team_id) VALUES (?, ?, ?)");
  $stmt->execute([$tournament_id, $player_id, $team_id ?: null]);

  echo json_encode(['success' => true, 'message' => 'Successfully joined!']);

} catch(Exception $e) {
  echo json_encode(['success' => false, 'message' => $e->getMessage()]);
}
?>