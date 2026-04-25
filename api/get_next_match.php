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

  $stmt = $pdo->prepare(
    "SELECT m.*, s.name as stadium_name
     FROM matches m
     LEFT JOIN stadiums s 
       ON m.stadium_id = s.id
     WHERE m.status = 'open'
     AND m.date_time > NOW()
     AND m.id IN (
       SELECT match_id FROM match_players
       WHERE user_id = ?
     )
     ORDER BY m.date_time ASC
     LIMIT 1"
  );
  $stmt->execute([$userId]);
  $match = $stmt->fetch(PDO::FETCH_ASSOC);

  if(!$match) {
    $stmt2 = $pdo->prepare(
      "SELECT m.*, s.name as stadium_name
       FROM matches m
       LEFT JOIN stadiums s 
         ON m.stadium_id = s.id
       WHERE m.status = 'open'
       AND m.date_time > NOW()
       ORDER BY m.date_time ASC
       LIMIT 1"
    );
    $stmt2->execute();
    $match = $stmt2->fetch(PDO::FETCH_ASSOC);
  }

  echo json_encode($match ?: null);

} catch(Exception $e) {
  echo json_encode(null);
}
?>
