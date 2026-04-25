<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once __DIR__ . '/../config.php';

$data = json_decode(file_get_contents('php://input'), true);

$email    = trim($data['email'] ?? '');
$password = trim($data['password'] ?? '');

if (!$email || !$password) {
  echo json_encode(['success' => false, 'message' => 'Email and password required']);
  exit;
}

try {
  $pdo = getDB();

  $stmt = $pdo->prepare("SELECT * FROM users WHERE email = ?");
  $stmt->execute([$email]);
  $dbUser = $stmt->fetch(PDO::FETCH_ASSOC);

  if (!$dbUser || !password_verify($password, $dbUser['password_hash'])) {
    echo json_encode(['success' => false, 'message' => 'Invalid email or password']);
    exit;
  }

  echo json_encode([
    'success' => true,
    'message' => 'Login successful!',
    'user' => [
      'id'       => $dbUser['id'],
      '_id'      => $dbUser['id'],
      'name'     => $dbUser['username'],
      'email'    => $dbUser['email'],
      'phone'    => $dbUser['phone'] ?? '',
      'role'     => $dbUser['role'],
      'position' => $dbUser['position'] ?? '',
      'job'      => $dbUser['job'] ?? '',
      'avatar'   => $dbUser['profile_picture'] ?? '',
      'bio'      => $dbUser['bio'] ?? '',
      'age'      => (int)($dbUser['age'] ?? 0),
      'skill_level' => $dbUser['skill_level'] ?? ''
    ]
  ]);

} catch(Exception $e) {
  echo json_encode(['success' => false, 'message' => 'Server error: ' . $e->getMessage()]);
}
?>
