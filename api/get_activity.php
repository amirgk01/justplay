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
    "SELECT 
      'match' as type,
      m.title as title,
      s.name as sub,
      mp.joined_at as created_at
     FROM match_players mp
     JOIN matches m ON mp.match_id = m.id
     LEFT JOIN stadiums s 
       ON m.stadium_id = s.id
     WHERE mp.user_id = ?
     ORDER BY mp.joined_at DESC
     LIMIT 5"
  );
  $stmt->execute([$userId]);
  $activities = $stmt->fetchAll(
    PDO::FETCH_ASSOC);

  $result = array_map(function($a) {
    $icons = [
      'match' => '⚽',
      'tournament' => '🏆',
      'win' => '🥇'
    ];
    return [
      'icon'  => $icons[$a['type']] ?? '⚽',
      'title' => 'Match: ' . $a['title'],
      'sub'   => $a['sub'] ?? '',
      'time'  => date('M j', 
        strtotime($a['created_at']))
    ];
  }, $activities);

  echo json_encode($result ?: []);

} catch(Exception $e) {
  echo json_encode([]);
}
?>
