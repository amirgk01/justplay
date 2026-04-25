<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');

require_once __DIR__ . '/../config.php';

try {
  $pdo = getDB();

  $stmt = $pdo->query(
    "SELECT t.*, u.username as owner_name,
     (SELECT COUNT(*) FROM tournament_entries WHERE tournament_id = t.id) as entries
     FROM tournaments t
     LEFT JOIN users u ON t.creator_id = u.id
     ORDER BY t.created_at DESC"
  );

  echo json_encode($stmt->fetchAll(PDO::FETCH_ASSOC));

} catch(Exception $e) {
  echo json_encode([]);
}
?>