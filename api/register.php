<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config.php';

$data = json_decode(file_get_contents('php://input'), true);

$username = trim($data['name'] ?? $data['username'] ?? '');
$email    = trim($data['email'] ?? '');
$password = trim($data['password'] ?? '');
$role     = trim($data['role'] ?? 'player');  // 'player' or 'stadium_owner'
$job      = trim($data['job'] ?? '');         // For stadium owners only

if (!$username || !$email || !$password) {
  echo json_encode(['success' => false, 'message' => 'All fields are required']);
  exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
  echo json_encode(['success' => false, 'message' => 'Invalid email address']);
  exit;
}

if ($role === 'stadium_owner' && !$job) {
  echo json_encode(['success' => false, 'message' => 'Job title required for stadium owners']);
  exit;
}

try {
  $pdo = getDB();

  $exists = $pdo->prepare("SELECT id FROM users WHERE email = ?");
  $exists->execute([$email]);
  if ($exists->fetch()) {
    echo json_encode(['success' => false, 'message' => 'Email already registered']);
    exit;
  }

  $hash = password_hash($password, PASSWORD_DEFAULT);

  $stmt = $pdo->prepare(
    "INSERT INTO users (username, email, password_hash, role, job, created_at) VALUES (?, ?, ?, ?, ?, NOW())"
  );
  $stmt->execute([$username, $email, $hash, $role, $role === 'stadium_owner' ? $job : null]);

  $userId = $pdo->lastInsertId();

  echo json_encode([
    'success' => true,
    'message' => 'Account created!',
    'user' => [
      'id'    => $userId,
      '_id'   => $userId,
      'name'  => $username,
      'email' => $email,
      'role'  => $role,
      'job'   => $role === 'stadium_owner' ? $job : ''
    ]
  ]);

} catch(Exception $e) {
  echo json_encode(['success' => false, 'message' => 'Server error: ' . $e->getMessage()]);
}
?>
