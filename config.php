<?php
// =====================================================
//  config.php — Database connection
//  Edit DB_USER / DB_PASS before running
// =====================================================

// For WAMP / XAMPP on Windows, prefer 127.0.0.1 to avoid named pipe issues.
define('DB_HOST', '127.0.0.1');
define('DB_PORT', 3306);
define('DB_NAME', 'justplay_db');
define('DB_USER', 'root');       // ← change this if needed
define('DB_PASS', '');           // ← change this if needed
define('DB_CHARSET', 'utf8mb4');

function getDB(): PDO {
    static $pdo = null;
    if ($pdo !== null) return $pdo;

    $dsn = sprintf(
        'mysql:host=%s;port=%d;dbname=%s;charset=%s',
        DB_HOST, DB_PORT, DB_NAME, DB_CHARSET
    );

    try {
        $pdo = new PDO($dsn, DB_USER, DB_PASS, [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES   => false,
        ]);
        // NOTE: Schema changes belong in database.sql, not here.
        // Run database.sql once in phpMyAdmin to set up all tables.
    } catch (PDOException $e) {
        http_response_code(500);
        header('Content-Type: application/json');

        // Log the full error server-side for debugging, but never expose it to the browser.
        error_log('[JustPlay] DB connection failed: ' . $e->getMessage());

        echo json_encode(['error' => 'Database connection failed. Please check your server configuration.']);
        exit;
    }

    return $pdo;
}
