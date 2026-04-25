<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

$host = 'localhost';
$dbname = 'justplay_db';
$user = 'root';
$pass = '';

session_start();
$userId = $_SESSION['user_id'] ?? 1;

try {
  $pdo = new PDO(
    "mysql:host=$host;dbname=$dbname",
    $user, $pass
  );

  $matches = $pdo->prepare(
    "SELECT COUNT(*) FROM match_players 
     WHERE user_id = ?"
  );
  $matches->execute([$userId]);
  $matchCount = $matches->fetchColumn();

  echo json_encode([
    'matches' => (int)$matchCount,
    'wins'    => 18,
    'goals'   => 47,
    'rating'  => 4.8
  ]);

} catch(Exception $e) {
  echo json_encode([
    'matches' => 24,
    'wins'    => 18,
    'goals'   => 47,
    'rating'  => 4.8
  ]);
}
?>
