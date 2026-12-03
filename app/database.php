<?php
declare(strict_types=1);

function accountDatabase(): PDO
{
    $host = getenv('MADAR_DB_HOST') ?: '127.0.0.1';
    $port = getenv('MADAR_DB_PORT') ?: '3306';
    $user = getenv('MADAR_DB_USER') ?: 'root';
    $password = (string) getenv('MADAR_DB_PASSWORD');
    $dsn = "mysql:host={$host};port={$port};charset=utf8mb4";
    $options = [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_EMULATE_PREPARES => false];

    try {
        $db = new PDO($dsn . ';dbname=madar_tech_xampp', $user, $password, $options);
    } catch (PDOException $error) {
        if (($error->errorInfo[1] ?? null) !== 1049) {
            throw $error;
        }
        $db = new PDO($dsn, $user, $password, $options);
        $db->exec('CREATE DATABASE IF NOT EXISTS madar_tech_xampp CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
        $db->exec('USE madar_tech_xampp');
    }
    $db->exec("CREATE TABLE IF NOT EXISTS users (
        username VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
        password_hash VARCHAR(255) NOT NULL,
        role ENUM('admin', 'editor') NOT NULL
    ) ENGINE=InnoDB");
    return $db;
}

function hasAccounts(PDO $db): bool
{
    return $db->query('SELECT 1 FROM users LIMIT 1')->fetchColumn() !== false;
}

function createAccounts(PDO $db, string $adminPassword, string $editorPassword): void
{
    $insert = $db->prepare(
        "INSERT INTO users (username, password_hash, role) VALUES ('admin', ?, 'admin'), ('editor', ?, 'editor')
         ON DUPLICATE KEY UPDATE username = username"
    );
    $insert->execute([
        password_hash($adminPassword, PASSWORD_DEFAULT),
        password_hash($editorPassword, PASSWORD_DEFAULT),
    ]);
}

function authenticate(PDO $db, string $username, string $password): ?string
{
    if (!in_array($username, ['admin', 'editor'], true) || strlen($password) > 72 || str_contains($password, "\0")) {
        return null;
    }
    $query = $db->prepare('SELECT password_hash, role FROM users WHERE username = ?');
    $query->execute([$username]);
    $account = $query->fetch(PDO::FETCH_ASSOC);
    return $account && password_verify($password, $account['password_hash']) ? $account['role'] : null;
}
