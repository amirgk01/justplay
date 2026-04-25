<?php
// =====================================================
//  api.php — JustPlay REST API
//  All endpoints in one file
//
//  Setup:
//  1. Place this file + config.php in your project root
//  2. Run database.sql in phpMyAdmin or MySQL CLI
//  3. Edit DB_USER / DB_PASS in config.php
//
//  Endpoints:
//  GET    /api/stadiums
//  POST   /api/stadiums
//  POST   /api/stadiums/:id/book
//  GET    /api/matches
//  POST   /api/matches
//  POST   /api/matches/:id/join
//  GET    /api/users
//  POST   /api/users
//  PUT    /api/users/:id
// =====================================================

require_once __DIR__ . '/config.php';

// ── CORS ──────────────────────────────────────────
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// ── HELPERS ───────────────────────────────────────

function respond(mixed $data, int $status = 200): never {
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function error(string $msg, int $status = 400): never {
    respond(['error' => $msg], $status);
}

function body(): array {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function decodeJson(?string $val): array {
    if (!$val) return [];
    $decoded = json_decode($val, true);
    return is_array($decoded) ? $decoded : [];
}

// Position limits per match format (both teams combined)
function getPositionLimits(int $maxPlayers): array {
    if ($maxPlayers <= 10) {
        // 5v5 → 2-1-1
        return ['goalkeeper' => 2, 'defender' => 4, 'midfielder' => 2, 'striker' => 2];
    } elseif ($maxPlayers <= 14) {
        // 7v7 → 3-2-1
        return ['goalkeeper' => 2, 'defender' => 6, 'midfielder' => 4, 'striker' => 2];
    } else {
        // 11v11 → 4-3-3
        return ['goalkeeper' => 2, 'defender' => 8, 'midfielder' => 6, 'striker' => 6];
    }
}

// Global exception handler for API safety
set_exception_handler(function(Throwable $e) {
    error('Server Error: ' . $e->getMessage(), 500);
});

// ── ROUTING ───────────────────────────────────────

$method = $_SERVER['REQUEST_METHOD'];

// Determine the API path. Works in subdirectories (e.g. /justplay/api/stadiums)
if (!empty($_SERVER['PATH_INFO'])) {
    $path = $_SERVER['PATH_INFO'];
} else {
    $uri  = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
    // Strip everything up to and including /api (handles /justplay/api/... or /api/...)
    $path = preg_replace('#^.*/api\.php#', '', $uri);
    $path = preg_replace('#^.*/api#', '', $path ?: $uri);
}
$path = rtrim($path, '/');
if ($path === '') $path = '/';

try {
    $db = getDB();

    // GET /health
    if ($method === 'GET' && $path === '/health') {
        respond(['status' => 'ok', 'database' => 'connected', 'timestamp' => date('c')]);
    }

    // ═══════════════════════════════════════════════════
    //  STADIUMS
    // ═══════════════════════════════════════════════════

    // GET /stadiums
    if ($method === 'GET' && $path === '/stadiums') {
        $stmt = $db->query('SELECT * FROM stadiums ORDER BY rating DESC');
        $rows = $stmt->fetchAll();

        $stadiums = array_map(function($s) use ($db) {
            $s['_id']              = $s['id'];
            $s['amenities']        = decodeJson($s['amenities']);
            $s['slots']            = decodeJson($s['slots']);
            $s['images']           = decodeJson($s['images'] ?? null);
            $s['unavailableSlots'] = decodeJson($s['unavailable_slots'] ?? null);

            // Get unavailable slots from bookings table
            $b = $db->prepare('SELECT slot_time FROM bookings WHERE stadium_id = ? AND status = "confirmed"');
            $b->execute([$s['id']]);
            $s['unavailableSlots'] = $b->fetchAll(PDO::FETCH_COLUMN);

            return $s;
        }, $rows);

        respond($stadiums);
    }

    // POST /stadiums
    if ($method === 'POST' && $path === '/stadiums') {
        $d = body();

        if (empty($d['name']))    error('Stadium name is required.');
        if (empty($d['address'])) error('Address is required.');
        if (empty($d['price']))   error('Price is required.');

        $stmt = $db->prepare('
            INSERT INTO stadiums (name, city, address, latitude, longitude, price, surface, capacity, image, amenities, slots, description)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ');
        $stmt->execute([
            $d['name'],
            $d['city']     ?? $d['address'],
            $d['address'],
            $d['latitude'] ?? 36.07,
            $d['longitude'] ?? 4.76,
            (int)($d['price']),
            $d['surface']  ?? 'Grass',
            (int)($d['capacity'] ?? 10000),
            $d['image']    ?? '',
            json_encode($d['amenities'] ?? ['💡 Floodlights', '🅿️ Parking']),
            json_encode($d['slots']     ?? ['09:00','11:00','13:00','15:00','17:00','19:00']),
            $d['description'] ?? ''
        ]);

        $id = $db->lastInsertId();
        
        $sQuery = $db->prepare("SELECT * FROM stadiums WHERE id = ?");
        $sQuery->execute([$id]);
        $new = $sQuery->fetch();
        
        $new['_id']             = $new['id'];
        $new['amenities']       = decodeJson($new['amenities']);
        $new['slots']           = decodeJson($new['slots']);
        $new['unavailableSlots'] = [];

        respond($new, 201);
    }

    // POST /stadiums/:id/book
    if ($method === 'POST' && preg_match('#^/stadiums/(\d+)/book$#', $path, $m)) {
        $stadiumId = (int)$m[1];
        $d         = body();
        $time      = trim($d['time'] ?? '');

        if (!$time) error('time is required.');

        // Check stadium exists
        $stmt = $db->prepare('SELECT id FROM stadiums WHERE id = ?');
        $stmt->execute([$stadiumId]);
        if (!$stmt->fetch()) error('Stadium not found.', 404);

        // Check if slot already booked
        $stmt = $db->prepare('SELECT id FROM bookings WHERE stadium_id = ? AND slot_time = ? AND status = "confirmed"');
        $stmt->execute([$stadiumId, $time]);
        if ($stmt->fetch()) error('This slot is already booked.');

        // Create booking with random code
        $code = 'JP-' . strtoupper(substr(md5(uniqid()), 0, 6));
        $stmt = $db->prepare('INSERT INTO bookings (stadium_id, slot_time, booking_date, code) VALUES (?, ?, CURDATE(), ?)');
        $stmt->execute([$stadiumId, $time, $code]);

        // Return updated stadium
        $stQuery = $db->prepare("SELECT * FROM stadiums WHERE id = ?");
        $stQuery->execute([$stadiumId]);
        $s = $stQuery->fetch();
        
        $s['_id']       = $s['id'];
        $s['amenities'] = decodeJson($s['amenities']);
        $s['slots']     = decodeJson($s['slots']);
        $stmt2 = $db->prepare('SELECT slot_time FROM bookings WHERE stadium_id = ? AND status = "confirmed"');
        $stmt2->execute([$stadiumId]);
        $s['unavailableSlots'] = $stmt2->fetchAll(PDO::FETCH_COLUMN);

        respond(['stadium' => $s, 'booking' => ['code' => $code, 'time' => $time]], 201);
    }

    // ═══════════════════════════════════════════════════
    //  MATCHES
    // ═══════════════════════════════════════════════════

    // GET /matches
    if ($method === 'GET' && $path === '/matches') {
        // Auto-delete matches where the time has ended
        $db->exec('DELETE FROM matches WHERE STR_TO_DATE(CONCAT(date, " ", time), "%Y-%m-%d %H:%i") < NOW()');

        $stmt = $db->query('SELECT * FROM matches ORDER BY date ASC, time ASC');
        $rows = $stmt->fetchAll();

        $result = array_map(function($match) use ($db) {
            // Get players for this match (with team info + user position/avatar)
            $p = $db->prepare('SELECT mp.player_name, mp.team_id, mp.user_id, t.name as team_name, u.position as user_position, u.profile_picture as user_avatar FROM match_players mp LEFT JOIN teams t ON mp.team_id = t.id LEFT JOIN users u ON mp.user_id = u.id WHERE mp.match_id = ? ORDER BY mp.id');
            $p->execute([$match['id']]);
            $playerRows = $p->fetchAll(PDO::FETCH_ASSOC);
            $match['players'] = array_column($playerRows, 'player_name');
            $match['playerDetails'] = $playerRows;

            $match['_id']      = $match['id'];
            $match['stadiumId'] = $match['stadium_id'];
            $match['maxPlayers'] = (int)$match['max_players'];
            $match['fee']      = (int)$match['fee'];
            $match['rules']    = decodeJson($match['rules']);

            // Auto-update status
            if ($match['status'] === 'open' && count($match['players']) >= $match['maxPlayers']) {
                $db->prepare('UPDATE matches SET status = "full" WHERE id = ?')->execute([$match['id']]);
                $match['status'] = 'full';
            }

            // Populate stadium name for display
            $s = $db->prepare('SELECT id, name, address, city, price, rating, image FROM stadiums WHERE id = ?');
            $s->execute([$match['stadium_id']]);
            $stadium = $s->fetch();
            if ($stadium) {
                $stadium['_id'] = $stadium['id'];
                $match['stadiumId'] = $stadium;
            }

            return $match;
        }, $rows);

        respond($result);
    }

    // POST /matches
    if ($method === 'POST' && $path === '/matches') {
        $d = body();

        if (empty($d['title']))     error('Match title is required.');
        if (empty($d['stadiumId'])) error('Stadium is required.');
        if (empty($d['date']))      error('Date is required.');
        if (empty($d['time']))      error('Time is required.');

        $stadiumId  = is_array($d['stadiumId']) ? ($d['stadiumId']['id'] ?? $d['stadiumId']['_id']) : $d['stadiumId'];
        $maxPlayers = (int)($d['maxPlayers'] ?? 10);
        $fee        = (int)($d['fee'] ?? 0);

        $requestedType = $d['type'] ?? 'public';
        $type = in_array($requestedType, ['public', 'private'], true) ? $requestedType : 'public';

        $code       = ($type === 'private' && !empty($d['code'])) ? strtoupper(trim($d['code'])) : null;

        $requestedSkill = $d['skillLevel'] ?? 'intermediate';
        $skillLevel = in_array($requestedSkill, ['beginner', 'intermediate', 'pro'], true) ? $requestedSkill : 'intermediate';
        $rules      = json_encode($d['rules'] ?? [
            "$maxPlayers players total",
            '30-minute halves',
            'Fair play rules apply',
            'Have fun!'
        ]);

        // Verify the stadium exists
        $checkStadium = $db->prepare('SELECT id FROM stadiums WHERE id = ?');
        $checkStadium->execute([$stadiumId]);
        if (!$checkStadium->fetch()) {
            error('Invalid stadium selected. Please choose a valid stadium.', 400);
        }

        $creatorId = !empty($d['creator_id']) ? (int)$d['creator_id'] : null;

        $stmt = $db->prepare('
            INSERT INTO matches (title, description, stadium_id, creator_id, date, time, max_players, fee, status, type, code, skill_level, rules)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, "open", ?, ?, ?, ?)
        ');
        $stmt->execute([
            $d['title'],
            $d['description'] ?? '',
            $stadiumId,
            $creatorId,
            $d['date'],
            $d['time'],
            $maxPlayers,
            $fee,
            $type,
            $code,
            $skillLevel,
            $rules
        ]);

        $matchId = (int)$db->lastInsertId();

        // Insert initial players
        if (!empty($d['players']) && is_array($d['players'])) {
            $ins = $db->prepare('INSERT INTO match_players (match_id, player_name) VALUES (?, ?)');
            foreach ($d['players'] as $name) {
                if ($name) $ins->execute([$matchId, $name]);
            }
        }

        // Return newly created match
        $mQuery = $db->prepare("SELECT * FROM matches WHERE id = ?");
        $mQuery->execute([$matchId]);
        $match = $mQuery->fetch();

        $p = $db->prepare('SELECT player_name FROM match_players WHERE match_id = ?');
        $p->execute([$matchId]);
        
        $match['players']    = $p->fetchAll(PDO::FETCH_COLUMN);
        $match['_id']        = $match['id'];
        $match['stadiumId']  = $match['stadium_id'];
        $match['maxPlayers'] = (int)$match['max_players'];
        $match['fee']        = (int)$match['fee'];
        $match['rules']      = decodeJson($match['rules']);

        respond($match, 201);
    }

    // DELETE /matches/:id
    if ($method === 'DELETE' && preg_match('#^/matches/(\d+)$#', $path, $m)) {
        $matchId = (int)$m[1];
        
        $stmt = $db->prepare('SELECT id FROM matches WHERE id = ?');
        $stmt->execute([$matchId]);
        if (!$stmt->fetch()) error('Match not found.', 404);

        $db->prepare('DELETE FROM matches WHERE id = ?')->execute([$matchId]);
        respond(['success' => true]);
    }

    // POST /matches/:id/leave
    if ($method === 'POST' && preg_match('#^/matches/(\d+)/leave$#', $path, $m)) {
        $matchId    = (int)$m[1];
        $d          = body();
        $playerName = trim($d['playerName'] ?? '');
        $userId     = !empty($d['user_id']) ? (int)$d['user_id'] : null;

        if (!$playerName && !$userId) error('playerName or user_id is required.');

        // Verify match exists
        $stmt = $db->prepare('SELECT * FROM matches WHERE id = ?');
        $stmt->execute([$matchId]);
        $match = $stmt->fetch();
        if (!$match) error('Match not found.', 404);

        // Remove the player
        if ($userId) {
            $db->prepare('DELETE FROM match_players WHERE match_id = ? AND user_id = ?')->execute([$matchId, $userId]);
        } else {
            $db->prepare('DELETE FROM match_players WHERE match_id = ? AND player_name = ?')->execute([$matchId, $playerName]);
        }

        // If match was full, reopen it
        if ($match['status'] === 'full') {
            $db->prepare('UPDATE matches SET status = "open" WHERE id = ?')->execute([$matchId]);
        }

        // Return updated match
        $stQuery = $db->prepare("SELECT * FROM matches WHERE id = ?");
        $stQuery->execute([$matchId]);
        $updated = $stQuery->fetch();

        $p = $db->prepare('SELECT mp.player_name, mp.team_id, mp.user_id, t.name as team_name, u.position as user_position, u.profile_picture as user_avatar FROM match_players mp LEFT JOIN teams t ON mp.team_id = t.id LEFT JOIN users u ON mp.user_id = u.id WHERE mp.match_id = ? ORDER BY mp.id');
        $p->execute([$matchId]);
        $playerRows = $p->fetchAll(PDO::FETCH_ASSOC);

        $updated['players']       = array_column($playerRows, 'player_name');
        $updated['playerDetails'] = $playerRows;
        $updated['_id']           = $updated['id'];
        $updated['stadiumId']     = $updated['stadium_id'];
        $updated['maxPlayers']    = (int)$updated['max_players'];
        $updated['fee']           = (int)$updated['fee'];
        $updated['rules']         = decodeJson($updated['rules']);

        respond($updated);
    }

    // POST /matches/:id/join
    if ($method === 'POST' && preg_match('#^/matches/(\d+)/join$#', $path, $m)) {
        $matchId    = (int)$m[1];
        $d          = body();
        $playerName = trim($d['playerName'] ?? '');
        $code       = strtoupper(trim($d['code'] ?? ''));
        $teamId     = !empty($d['team_id']) ? (int)$d['team_id'] : null;

        if (!$playerName) error('playerName is required.');

        // Get match
        $stmt = $db->prepare('SELECT * FROM matches WHERE id = ?');
        $stmt->execute([$matchId]);
        $match = $stmt->fetch();
        if (!$match) error('Match not found.', 404);
        if ($match['status'] === 'full')      error('Match is full.');
        if ($match['status'] === 'cancelled') error('Match is cancelled.');

        if ($match['type'] === 'private') {
            if ($code !== strtoupper(trim($match['code'] ?? ''))) {
                error('Invalid match code.');
            }
        }

        // Check if already joined
        $stmt = $db->prepare('SELECT id FROM match_players WHERE match_id = ? AND player_name = ?');
        $stmt->execute([$matchId, $playerName]);
        if ($stmt->fetch()) error('You already joined this match.');

        // Count current players
        $stmt = $db->prepare('SELECT COUNT(*) FROM match_players WHERE match_id = ?');
        $stmt->execute([$matchId]);
        $count = (int)$stmt->fetchColumn();

        if ($count >= (int)$match['max_players']) error('Match is full.');

        $userId     = !empty($d['user_id']) ? (int)$d['user_id'] : null;

        // ── Position check: ensure the player's position still has open slots ──
        if ($userId) {
            $stmtPos = $db->prepare('SELECT position FROM users WHERE id = ?');
            $stmtPos->execute([$userId]);
            $userPosition = strtolower(trim($stmtPos->fetchColumn() ?: ''));

            if ($userPosition) {
                $limits = getPositionLimits((int)$match['max_players']);
                if (isset($limits[$userPosition])) {
                    $stmtPosCount = $db->prepare(
                        'SELECT COUNT(*) FROM match_players mp
                         JOIN users u ON mp.user_id = u.id
                         WHERE mp.match_id = ? AND LOWER(TRIM(u.position)) = ?'
                    );
                    $stmtPosCount->execute([$matchId, $userPosition]);
                    $posCount = (int)$stmtPosCount->fetchColumn();

                    if ($posCount >= $limits[$userPosition]) {
                        $posLabel = ucfirst($userPosition);
                        error("No {$posLabel} spots left! ({$posCount}/{$limits[$userPosition]} filled)");
                    }
                }
            }
        }

        // Add player (with optional team_id and user_id)
        $db->prepare('INSERT INTO match_players (match_id, player_name, team_id, user_id) VALUES (?, ?, ?, ?)')
           ->execute([$matchId, $playerName, $teamId, $userId]);

        // Check if now full
        if ($count + 1 >= (int)$match['max_players']) {
            $db->prepare('UPDATE matches SET status = "full" WHERE id = ?')->execute([$matchId]);
        }

        // Return updated match with team info + user position/avatar
        $stQuery = $db->prepare("SELECT * FROM matches WHERE id = ?");
        $stQuery->execute([$matchId]);
        $updated = $stQuery->fetch();
        
        $p = $db->prepare('SELECT mp.player_name, mp.team_id, mp.user_id, t.name as team_name, u.position as user_position, u.profile_picture as user_avatar FROM match_players mp LEFT JOIN teams t ON mp.team_id = t.id LEFT JOIN users u ON mp.user_id = u.id WHERE mp.match_id = ? ORDER BY mp.id');
        $p->execute([$matchId]);
        $playerRows = $p->fetchAll(PDO::FETCH_ASSOC);
        
        $updated['players']     = array_column($playerRows, 'player_name');
        $updated['playerDetails'] = $playerRows;
        $updated['_id']        = $updated['id'];
        $updated['stadiumId']  = $updated['stadium_id'];
        $updated['maxPlayers'] = (int)$updated['max_players'];
        $updated['fee']        = (int)$updated['fee'];
        $updated['rules']      = decodeJson($updated['rules']);

        respond($updated);
    }

    // ═══════════════════════════════════════════════════
    //  MATCH CHAT
    // ═══════════════════════════════════════════════════

    // GET /matches/:id/chat
    if ($method === 'GET' && preg_match('#^/matches/(\d+)/chat$#', $path, $m)) {
        $matchId = (int)$m[1];

        $stmt = $db->prepare('
            SELECT mc.id, mc.match_id, mc.user_id, mc.sender_name, mc.message, mc.created_at,
                   u.profile_picture as sender_avatar
            FROM match_chat mc
            LEFT JOIN users u ON mc.user_id = u.id
            WHERE mc.match_id = ?
            ORDER BY mc.created_at ASC
        ');
        $stmt->execute([$matchId]);
        $messages = $stmt->fetchAll(PDO::FETCH_ASSOC);

        respond($messages);
    }

    // POST /matches/:id/chat
    if ($method === 'POST' && preg_match('#^/matches/(\d+)/chat$#', $path, $m)) {
        $matchId = (int)$m[1];
        $d       = body();
        $message = trim($d['message'] ?? '');
        $userId  = !empty($d['user_id']) ? (int)$d['user_id'] : null;
        $sender  = trim($d['sender_name'] ?? '');

        if (!$message) error('Message is required.');
        if (!$sender)  error('sender_name is required.');

        // Verify match exists
        $stmt = $db->prepare('SELECT id FROM matches WHERE id = ?');
        $stmt->execute([$matchId]);
        if (!$stmt->fetch()) error('Match not found.', 404);

        $stmt = $db->prepare('INSERT INTO match_chat (match_id, user_id, sender_name, message) VALUES (?, ?, ?, ?)');
        $stmt->execute([$matchId, $userId, $sender, $message]);

        $newId = $db->lastInsertId();
        $q = $db->prepare('
            SELECT mc.id, mc.match_id, mc.user_id, mc.sender_name, mc.message, mc.created_at,
                   u.profile_picture as sender_avatar
            FROM match_chat mc
            LEFT JOIN users u ON mc.user_id = u.id
            WHERE mc.id = ?
        ');
        $q->execute([$newId]);
        respond($q->fetch(PDO::FETCH_ASSOC), 201);
    }

    // ═══════════════════════════════════════════════════
    //  USERS
    // ═══════════════════════════════════════════════════

    // GET /users
    if ($method === 'GET' && $path === '/users') {
        $stmt = $db->query('SELECT id, username, phone, email, age, position, skill_level, bio, profile_picture, role, goals, wins, matches_played, rating FROM users ORDER BY id DESC');
        $users = $stmt->fetchAll();
        foreach ($users as &$u) {
            $u['_id']    = $u['id'];
            $u['name']   = $u['username'];
            $u['avatar'] = $u['profile_picture'];
        }
        respond($users);
    }

    // POST /users  (register via old endpoint, kept for compatibility if needed, but '/register' is better)
    if ($method === 'POST' && $path === '/users') {
        $d = body();

        $username = $d['name'] ?? $d['username'] ?? '';
        if (empty($username)) error('Name is required.');
        if (empty($d['phone'])) error('Phone is required.');

        // Check if phone already exists → return existing user
        $stmt = $db->prepare('SELECT * FROM users WHERE phone = ?');
        $stmt->execute([$d['phone']]);
        $existing = $stmt->fetch();

        if ($existing) {
            $existing['_id']    = $existing['id'];
            $existing['name']   = $existing['username'];
            $existing['avatar'] = $existing['profile_picture'];
            respond($existing);
        }

        // Hash a default password
        $passwordHash = password_hash($d['phone'], PASSWORD_DEFAULT);

        $stmt = $db->prepare('
            INSERT INTO users (username, phone, email, password_hash, age, position, skill_level, bio, profile_picture, role)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ');
        $stmt->execute([
            $username,
            $d['phone'],
            $d['email'] ?? '',
            $passwordHash,
            (int)($d['age'] ?? 0),
            $d['position']   ?? '',
            $d['skillLevel'] ?? $d['skill_level'] ?? '',
            $d['bio']        ?? '',
            $d['avatar']     ?? '',
            $d['role']       ?? 'player'
        ]);

        $id  = $db->lastInsertId();
        $uQuery = $db->prepare("SELECT * FROM users WHERE id = ?");
        $uQuery->execute([$id]);
        $new = $uQuery->fetch();
        
        $new['_id']    = $new['id'];
        $new['name']   = $new['username'];
        $new['avatar'] = $new['profile_picture'];

        respond($new, 201);
    }

    // PUT /users/:id  (update)
    if ($method === 'PUT' && preg_match('#^/users/(\d+)$#', $path, $m)) {
        $userId = (int)$m[1];
        $d      = body();

        // Check user exists
        $stmt = $db->prepare('SELECT id FROM users WHERE id = ?');
        $stmt->execute([$userId]);
        if (!$stmt->fetch()) error('User not found.', 404);

        $fields = [];
        $params = [];

        $allowed = ['username','phone','email','age','position','bio','profile_picture','role'];
        // Map frontend field names to DB columns
        $fieldMap = ['name' => 'username', 'avatar' => 'profile_picture'];
        foreach ($fieldMap as $from => $to) {
            if (array_key_exists($from, $d) && !array_key_exists($to, $d)) {
                $d[$to] = $d[$from];
            }
        }
        foreach ($allowed as $field) {
            if (array_key_exists($field, $d)) {
                $fields[] = "`$field` = ?";
                $params[] = ($field === 'age') ? (int)$d[$field] : $d[$field];
            }
        }
        // skill_level maps from skillLevel
        if (array_key_exists('skillLevel', $d)) {
            $fields[] = 'skill_level = ?';
            $params[] = $d['skillLevel'];
        }

        if (empty($fields)) error('No fields to update.');

        $params[] = $userId;
        $sql = 'UPDATE users SET ' . implode(', ', $fields) . ' WHERE id = ?';
        $db->prepare($sql)->execute($params);

        $uQuery = $db->prepare("SELECT * FROM users WHERE id = ?");
        $uQuery->execute([$userId]);
        $updated = $uQuery->fetch();
        
        $updated['_id']    = $updated['id'];
        $updated['name']   = $updated['username'];
        $updated['avatar'] = $updated['profile_picture'];
        respond($updated);
    }

    // ═══════════════════════════════════════════════════
    //  TEAMS
    // ═══════════════════════════════════════════════════

    // GET /teams?captain_id=X  — list teams for a user (with members)
    if ($method === 'GET' && $path === '/teams') {
        $captainId = (int)($_GET['captain_id'] ?? 0);
        if (!$captainId) error('captain_id is required.');

        $stmt = $db->prepare('SELECT * FROM teams WHERE captain_id = ? ORDER BY created_at DESC');
        $stmt->execute([$captainId]);
        $teams = $stmt->fetchAll();

        // Attach members to each team
        $memberStmt = $db->prepare('SELECT player_name FROM team_members WHERE team_id = ? ORDER BY id');
        foreach ($teams as &$t) {
            $memberStmt->execute([$t['id']]);
            $t['members'] = $memberStmt->fetchAll(PDO::FETCH_COLUMN);
            $t['_id'] = $t['id'];
        }
        respond($teams);
    }

    // POST /teams  — create a team with members
    if ($method === 'POST' && $path === '/teams') {
        $d = body();
        $name      = trim($d['name'] ?? '');
        $captainId = (int)($d['captain_id'] ?? 0);
        $members   = $d['members'] ?? []; // array of player name strings

        if (!$name)      error('Team name is required.');
        if (!$captainId) error('captain_id is required.');

        // Check if captain already has a team with this name
        $stmt = $db->prepare('SELECT id FROM teams WHERE captain_id = ? AND name = ?');
        $stmt->execute([$captainId, $name]);
        if ($stmt->fetch()) error('You already have a team named "' . $name . '".');

        $db->prepare('INSERT INTO teams (name, captain_id, emoji, color) VALUES (?, ?, ?, ?)')->execute([$name, $captainId, $d['emoji'] ?? '🛡️', $d['color'] ?? '#0f2420']);
        $teamId = (int)$db->lastInsertId();

        // Insert members
        if (!empty($members) && is_array($members)) {
            $ins = $db->prepare('INSERT INTO team_members (team_id, player_name) VALUES (?, ?)');
            foreach ($members as $memberName) {
                $memberName = trim($memberName);
                if ($memberName) $ins->execute([$teamId, $memberName]);
            }
        }

        // Return team with members
        $tQuery = $db->prepare("SELECT * FROM teams WHERE id = ?");
        $tQuery->execute([$teamId]);
        $team = $tQuery->fetch();
        
        $mStmt = $db->prepare('SELECT player_name FROM team_members WHERE team_id = ?');
        $mStmt->execute([$teamId]);
        $team['members'] = $mStmt->fetchAll(PDO::FETCH_COLUMN);
        $team['_id'] = $team['id'];

        respond($team, 201);
    }

    // ── POST /login ────────────────────────────────────
    if ($method === 'POST' && $path === '/login') {
        $d     = body();
        $email = trim($d['email'] ?? '');
        $pass  = trim($d['password'] ?? '');

        if (!$email || !$pass) error('Email and password required.');

        $stmt = $db->prepare('SELECT * FROM users WHERE email = ?');
        $stmt->execute([$email]);
        $u = $stmt->fetch();

        if (!$u || !password_verify($pass, $u['password_hash'])) {
            error('Invalid email or password.', 401);
        }

        respond([
            'success' => true,
            'message' => 'Login successful!',
            'user'    => [
                'id'     => $u['id'],
                '_id'    => $u['id'],
                'name'   => $u['username'],
                'email'  => $u['email'],
                'phone'  => $u['phone'] ?? '',
                'role'   => $u['role'],
                'avatar' => $u['profile_picture'] ?? '',
                'position' => $u['position'] ?? '',
                'bio'    => $u['bio'] ?? '',
                'skill_level' => $u['skill_level'] ?? '',
                'wins'   => (int)$u['wins'],
                'goals'  => (int)$u['goals'],
                'rating' => (float)$u['rating'],
                'matches_played' => (int)$u['matches_played'],
            ]
        ]);
    }

    // ── POST /register ─────────────────────────────────
    if ($method === 'POST' && $path === '/register') {
        $d        = body();
        $username = trim($d['name'] ?? $d['username'] ?? '');
        $email    = trim($d['email'] ?? '');
        $pass     = trim($d['password'] ?? '');
        $wilaya   = trim($d['wilaya'] ?? '');

        if (!$username || !$email || !$pass) error('Name, email and password are required.');
        if (!filter_var($email, FILTER_VALIDATE_EMAIL))  error('Invalid email address.');
        if (strlen($pass) < 6) error('Password must be at least 6 characters.');

        $chk = $db->prepare('SELECT id FROM users WHERE email = ?');
        $chk->execute([$email]);
        if ($chk->fetch()) error('Email already registered.', 409);

        // Standardizing default password hashing for registration
        $hash = password_hash($pass, PASSWORD_DEFAULT);
        $db->prepare('INSERT INTO users (username, email, password_hash, created_at) VALUES (?, ?, ?, NOW())')
           ->execute([$username, $email, $hash]);
        $userId = (int)$db->lastInsertId();

        respond([
            'success' => true,
            'message' => 'Account created!',
            'user'    => ['id' => $userId, '_id' => $userId, 'name' => $username, 'email' => $email, 'role' => 'player']
        ], 201);
    }

    // ── GET /tournaments ───────────────────────────────
    if ($method === 'GET' && $path === '/tournaments') {
        $stmt = $db->query(
            "SELECT t.*, u.username as owner_name,
             (SELECT COUNT(*) FROM tournament_entries WHERE tournament_id = t.id) as entries
             FROM tournaments t
             LEFT JOIN users u ON t.creator_id = u.id
             ORDER BY t.created_at DESC"
        );
        respond($stmt->fetchAll());
    }

    // ── POST /tournaments ──────────────────────────────
    if ($method === 'POST' && $path === '/tournaments') {
        $d      = body();
        $name   = trim($d['name'] ?? '');
        $creatorId = (int)($d['creator_id'] ?? $d['owner_id'] ?? 0);
        if (!$name || !$creatorId) error('Name and creator_id are required.');

        // Check owner role
        $check = $db->prepare("SELECT role FROM users WHERE id = ?");
        $check->execute([$creatorId]);
        $user = $check->fetch();

        if (!$user || !in_array($user['role'], ['owner', 'stadium_owner', 'admin'])) {
            error('Only stadium owners can create tournaments', 403);
        }

        $db->prepare(
            'INSERT INTO tournaments (name, creator_id, stadium_id, start_date, end_date, max_teams, prize, entry_fee, status, description)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        )->execute([
            $name, $creatorId,
            $d['stadium_id'] ?: null,
            $d['start_date'] ?: null,
            $d['end_date']   ?: null,
            (int)($d['max_teams'] ?? 8),
            trim($d['prize'] ?? ''),
            (int)($d['entry_fee'] ?? 0),
            trim($d['status'] ?? 'open'),
            trim($d['description'] ?? '')
        ]);
        respond(['success' => true, 'id' => (int)$db->lastInsertId()], 201);
    }

    // ── POST /tournaments/:id/join ─────────────────────
    if ($method === 'POST' && preg_match('#^/tournaments/(\d+)/join$#', $path, $m)) {
        $tournId  = (int)$m[1];
        $d        = body();
        $playerId = (int)($d['player_id'] ?? 0);
        $teamId   = (int)($d['team_id']   ?? 0);
        if (!$playerId) error('player_id is required.');

        $already = $db->prepare('SELECT id FROM tournament_entries WHERE tournament_id = ? AND player_id = ?');
        $already->execute([$tournId, $playerId]);
        if ($already->fetch()) error('Already joined this tournament.');

        $t = $db->prepare('SELECT max_teams, (SELECT COUNT(*) FROM tournament_entries WHERE tournament_id = ?) as entries FROM tournaments WHERE id = ?');
        $t->execute([$tournId, $tournId]);
        $row = $t->fetch();
        if ($row && $row['entries'] >= $row['max_teams']) error('Tournament is full.');

        $db->prepare('INSERT INTO tournament_entries (tournament_id, player_id, team_id) VALUES (?, ?, ?)')
           ->execute([$tournId, $playerId, $teamId ?: null]);
        respond(['success' => true, 'message' => 'Joined tournament!']);
    }

    // ── GET /stats ─────────────────────────────────────
    if ($method === 'GET' && $path === '/stats') {
        $players  = (int)$db->query('SELECT COUNT(*) FROM users')->fetchColumn();
        $matches  = (int)$db->query('SELECT COUNT(*) FROM matches')->fetchColumn();
        $stadiums = (int)$db->query('SELECT COUNT(*) FROM stadiums')->fetchColumn();
        $rating   = $db->query('SELECT AVG(rating) FROM stadiums WHERE rating > 0')->fetchColumn();
        respond([
            'players'  => $players,
            'matches'  => $matches,
            'stadiums' => $stadiums,
            'rating'   => $rating ? round((float)$rating, 1) : 4.8
        ]);
    }

    // ── GET /users/:id/stats ───────────────────────────
    if ($method === 'GET' && preg_match('#^/users/(\d+)/stats$#', $path, $m)) {
        $userId = (int)$m[1];

        $mStmt = $db->prepare('SELECT COUNT(*) FROM match_players WHERE user_id = ?');
        $mStmt->execute([$userId]);
        $matchCount = (int)$mStmt->fetchColumn();

        $u = $db->prepare('SELECT wins, goals, rating FROM users WHERE id = ?');
        $u->execute([$userId]);
        $row = $u->fetch();

        respond([
            'matches' => $matchCount,
            'wins'    => $row ? (int)$row['wins']    : 0,
            'goals'   => $row ? (int)$row['goals']   : 0,
            'rating'  => $row ? (float)$row['rating'] : 0,
        ]);
    }

    // ── GET /users/:id/activity ────────────────────────
    if ($method === 'GET' && preg_match('#^/users/(\d+)/activity$#', $path, $m)) {
        $userId = (int)$m[1];

        $stmt = $db->prepare(
            "SELECT m.title, s.name as stadium, mp.joined_at
             FROM match_players mp
             JOIN matches m ON mp.match_id = m.id
             LEFT JOIN stadiums s ON m.stadium_id = s.id
             WHERE mp.user_id = ?
             ORDER BY mp.joined_at DESC
             LIMIT 5"
        );
        $stmt->execute([$userId]);
        $rows = $stmt->fetchAll();

        $result = array_map(fn($r) => [
            'icon'  => '⚽',
            'title' => 'Match: ' . $r['title'],
            'sub'   => $r['stadium'] ?? '',
            'time'  => $r['joined_at'] ? date('M j', strtotime($r['joined_at'])) : ''
        ], $rows);

        respond($result);
    }

    // ── GET /users/:id/next-match ──────────────────────
    if ($method === 'GET' && preg_match('#^/users/(\d+)/next-match$#', $path, $m)) {
        $userId = (int)$m[1];

        $stmt = $db->prepare(
            "SELECT m.*, s.name as stadium_name
             FROM matches m
             LEFT JOIN stadiums s ON m.stadium_id = s.id
             WHERE m.status = 'open'
               AND (m.date > CURDATE() OR (m.date = CURDATE() AND m.time > CURTIME()))
               AND m.id IN (SELECT match_id FROM match_players WHERE user_id = ?)
             ORDER BY m.date ASC, m.time ASC
             LIMIT 1"
        );
        $stmt->execute([$userId]);
        $match = $stmt->fetch();

        if (!$match) {
            $match = $db->query(
                "SELECT m.*, s.name as stadium_name
                 FROM matches m
                 LEFT JOIN stadiums s ON m.stadium_id = s.id
                 WHERE m.status = 'open' AND (m.date > CURDATE() OR (m.date = CURDATE() AND m.time > CURTIME()))
                 ORDER BY m.date ASC LIMIT 1"
            )->fetch();
        }

        respond($match ?: null);
    }

    // ═══════════════════════════════════════════════════
    //  NOTIFICATIONS
    // ═══════════════════════════════════════════════════

    // GET /users/:id/notifications
    if ($method === 'GET' && preg_match('#^/users/(\d+)/notifications$#', $path, $m)) {
        $userId = (int)$m[1];

        $notifications = [];

        // Recent match joins (user joined a match)
        $stmt = $db->prepare(
            "SELECT mp.joined_at, m.title, s.name as stadium_name
             FROM match_players mp
             JOIN matches m ON mp.match_id = m.id
             LEFT JOIN stadiums s ON m.stadium_id = s.id
             WHERE mp.user_id = ?
             ORDER BY mp.joined_at DESC LIMIT 5"
        );
        $stmt->execute([$userId]);
        foreach ($stmt->fetchAll() as $r) {
            $notifications[] = [
                'type'  => 'success',
                'icon'  => '✅',
                'title' => 'Match Joined!',
                'desc'  => 'You joined "' . $r['title'] . '" at ' . ($r['stadium_name'] ?? 'Unknown'),
                'time'  => $r['joined_at'] ? timeAgo($r['joined_at']) : '',
                'raw_time' => $r['joined_at']
            ];
        }

        // Upcoming matches starting soon (within 2 hours)
        $stmt = $db->prepare(
            "SELECT m.title, m.date, m.time, s.name as stadium_name
             FROM matches m
             LEFT JOIN stadiums s ON m.stadium_id = s.id
             WHERE m.id IN (SELECT match_id FROM match_players WHERE user_id = ?)
               AND m.status = 'open'
               AND CONCAT(m.date, ' ', m.time) BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 2 HOUR)
             ORDER BY m.date ASC, m.time ASC LIMIT 3"
        );
        $stmt->execute([$userId]);
        foreach ($stmt->fetchAll() as $r) {
            $notifications[] = [
                'type'  => 'warning',
                'icon'  => '⚠️',
                'title' => 'Match Starting Soon',
                'desc'  => '"' . $r['title'] . '" is starting soon at ' . ($r['stadium_name'] ?? 'Unknown') . '. Don\'t forget your gear!',
                'time'  => 'Today at ' . substr($r['time'], 0, 5),
                'raw_time' => $r['date'] . ' ' . $r['time']
            ];
        }

        // Recent bookings
        $stmt = $db->prepare(
            "SELECT b.created_at, b.slot_time, b.booking_date, s.name as stadium_name
             FROM bookings b
             JOIN stadiums s ON b.stadium_id = s.id
             WHERE b.user_id = ?
             ORDER BY b.created_at DESC LIMIT 3"
        );
        $stmt->execute([$userId]);
        foreach ($stmt->fetchAll() as $r) {
            $notifications[] = [
                'type'  => 'success',
                'icon'  => '🏟️',
                'title' => 'Booking Successful',
                'desc'  => 'You\'ve booked "' . $r['stadium_name'] . '" for ' . $r['booking_date'] . ' at ' . substr($r['slot_time'], 0, 5),
                'time'  => $r['created_at'] ? timeAgo($r['created_at']) : '',
                'raw_time' => $r['created_at']
            ];
        }

        // Sort all notifications by raw_time descending
        usort($notifications, function($a, $b) {
            return strtotime($b['raw_time'] ?? '0') - strtotime($a['raw_time'] ?? '0');
        });

        // Remove raw_time before responding
        $notifications = array_map(function($n) { unset($n['raw_time']); return $n; }, $notifications);

        respond(array_slice($notifications, 0, 10));
    }

    // ═══════════════════════════════════════════════════
    //  OWNER STATS
    // ═══════════════════════════════════════════════════

    // GET /owner/:id/stats
    if ($method === 'GET' && preg_match('#^/owner/(\d+)/stats$#', $path, $m)) {
        $ownerId = (int)$m[1];

        // Count stadiums owned
        $stmt = $db->prepare('SELECT COUNT(*) FROM stadiums WHERE owner_id = ?');
        $stmt->execute([$ownerId]);
        $stadiumCount = (int)$stmt->fetchColumn();

        // Count reservations for owner's stadiums
        $stmt = $db->prepare('SELECT COUNT(*) FROM bookings WHERE stadium_id IN (SELECT id FROM stadiums WHERE owner_id = ?)');
        $stmt->execute([$ownerId]);
        $reservationCount = (int)$stmt->fetchColumn();

        // Revenue this month
        $stmt = $db->prepare(
            "SELECT COALESCE(SUM(s.price), 0)
             FROM bookings b
             JOIN stadiums s ON b.stadium_id = s.id
             WHERE s.owner_id = ?
               AND b.status = 'confirmed'
               AND MONTH(b.created_at) = MONTH(CURDATE())
               AND YEAR(b.created_at) = YEAR(CURDATE())"
        );
        $stmt->execute([$ownerId]);
        $revenue = (int)$stmt->fetchColumn();

        // Average rating of owner's stadiums
        $stmt = $db->prepare('SELECT AVG(rating) FROM stadiums WHERE owner_id = ? AND rating > 0');
        $stmt->execute([$ownerId]);
        $avgRating = $stmt->fetchColumn();

        respond([
            'stadiums'     => $stadiumCount,
            'reservations' => $reservationCount,
            'revenue'      => $revenue,
            'avg_rating'   => $avgRating ? round((float)$avgRating, 1) : 0
        ]);
    }

    // GET /owner/:id/reservations
    if ($method === 'GET' && preg_match('#^/owner/(\d+)/reservations$#', $path, $m)) {
        $ownerId = (int)$m[1];

        $stmt = $db->prepare(
            "SELECT b.id, b.booking_date, b.slot_time, b.status, b.code,
                    s.name as stadium_name,
                    u.username as user_name
             FROM bookings b
             JOIN stadiums s ON b.stadium_id = s.id
             LEFT JOIN users u ON b.user_id = u.id
             WHERE s.owner_id = ?
             ORDER BY b.booking_date DESC, b.slot_time ASC
             LIMIT 20"
        );
        $stmt->execute([$ownerId]);
        respond($stmt->fetchAll());
    }

    // ═══════════════════════════════════════════════════
    //  LEADERBOARD
    // ═══════════════════════════════════════════════════

    // GET /leaderboard
    if ($method === 'GET' && $path === '/leaderboard') {
        $stmt = $db->query(
            'SELECT id, username as name, rating, wins, goals, matches_played
             FROM users
             WHERE matches_played > 0 OR wins > 0 OR goals > 0
             ORDER BY rating DESC, wins DESC, goals DESC
             LIMIT 20'
        );
        respond($stmt->fetchAll());
    }

    // ═══════════════════════════════════════════════════
    //  RATE A PLAYER
    // ═══════════════════════════════════════════════════

    // POST /users/:id/rate
    if ($method === 'POST' && preg_match('#^/users/(\d+)/rate$#', $path, $m)) {
        $playerId = (int)$m[1];
        $d = body();
        $rating = isset($d['rating']) ? (float)$d['rating'] : 0;
        $review = trim($d['review'] ?? '');

        if ($rating < 1 || $rating > 5) error('Rating must be between 1 and 5.');

        // Verify player exists
        $check = $db->prepare('SELECT id, rating, matches_played FROM users WHERE id = ?');
        $check->execute([$playerId]);
        $player = $check->fetch();
        if (!$player) error('Player not found.', 404);

        // Store the review if reviews table exists, otherwise just update average
        // Simple weighted-average approach: new_rating = (old_rating * n + new) / (n + 1)
        $n = max((int)$player['matches_played'], 1);
        $oldRating = (float)$player['rating'];
        $newRating = round(($oldRating * $n + $rating) / ($n + 1), 2);

        $db->prepare('UPDATE users SET rating = ? WHERE id = ?')
           ->execute([$newRating, $playerId]);

        respond([
            'success' => true,
            'new_rating' => $newRating
        ]);
    }

    // ═══════════════════════════════════════════════════
    //  UPDATE TEAM MEMBERS
    // ═══════════════════════════════════════════════════

    // PUT /teams/:id
    if ($method === 'PUT' && preg_match('#^/teams/(\d+)$#', $path, $m)) {
        $teamId = (int)$m[1];
        $d = body();

        // Verify team exists
        $check = $db->prepare('SELECT id FROM teams WHERE id = ?');
        $check->execute([$teamId]);
        if (!$check->fetch()) error('Team not found.', 404);

        // Update name if provided
        if (isset($d['name'])) {
            $db->prepare('UPDATE teams SET name = ? WHERE id = ?')
               ->execute([trim($d['name']), $teamId]);
        }

        // Update members if provided
        if (isset($d['members']) && is_array($d['members'])) {
            // Delete old members then re-insert
            $db->prepare('DELETE FROM team_members WHERE team_id = ?')->execute([$teamId]);
            $ins = $db->prepare('INSERT INTO team_members (team_id, player_name) VALUES (?, ?)');
            foreach ($d['members'] as $memberName) {
                $memberName = trim($memberName);
                if ($memberName) $ins->execute([$teamId, $memberName]);
            }
        }

        // Return updated team
        $tQuery = $db->prepare('SELECT * FROM teams WHERE id = ?');
        $tQuery->execute([$teamId]);
        $team = $tQuery->fetch();

        $mStmt = $db->prepare('SELECT player_name FROM team_members WHERE team_id = ?');
        $mStmt->execute([$teamId]);
        $team['members'] = $mStmt->fetchAll(PDO::FETCH_COLUMN);
        $team['_id'] = $team['id'];

        respond($team);
    }

} catch (Throwable $e) {
    // Catch any DB exception or logic errors and respond cleanly
    error('Internal API Error: ' . $e->getMessage(), 500);
}

// Helper: time ago
function timeAgo(string $datetime): string {
    $now = new DateTime();
    $past = new DateTime($datetime);
    $diff = $now->diff($past);

    if ($diff->y > 0) return $diff->y . ' year' . ($diff->y > 1 ? 's' : '') . ' ago';
    if ($diff->m > 0) return $diff->m . ' month' . ($diff->m > 1 ? 's' : '') . ' ago';
    if ($diff->d > 0) return $diff->d . ' day' . ($diff->d > 1 ? 's' : '') . ' ago';
    if ($diff->h > 0) return $diff->h . 'h ago';
    if ($diff->i > 0) return $diff->i . ' min ago';
    return 'Just now';
}

// ═══════════════════════════════════════════════════
//  FALLBACK
// ═══════════════════════════════════════════════════
error("Endpoint not found: $method $path", 404);