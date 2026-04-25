<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

require_once __DIR__ . '/../config.php';

try {
  $pdo = getDB();

  $players  = $pdo->query("SELECT COUNT(*) FROM users")->fetchColumn();
  $matches  = $pdo->query("SELECT COUNT(*) FROM matches")->fetchColumn();
  $stadiums = $pdo->query("SELECT COUNT(*) FROM stadiums")->fetchColumn();
  $rating   = $pdo->query("SELECT AVG(rating) FROM stadiums WHERE rating > 0")->fetchColumn();

  echo json_encode([
    'players'  => (int)$players,
    'matches'  => (int)$matches,
    'stadiums' => (int)$stadiums,
    'rating'   => $rating ? round((float)$rating, 1) : 4.8
  ]);

} catch(Exception $e) {
  echo json_encode([
    'players'  => 0,
    'matches'  => 0,
    'stadiums' => 0,
    'rating'   => 4.8
  ]);
}
?>
