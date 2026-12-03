<?php
declare(strict_types=1);

header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

$script = $_SERVER['SCRIPT_NAME'];
$basePath = rtrim(str_replace('\\', '/', dirname($script, 2)), '/');
session_name('madar_xampp');
session_start([
    'use_strict_mode' => true,
    'cookie_path' => $basePath . '/',
    'cookie_httponly' => true,
    'cookie_samesite' => 'Strict',
    'cookie_secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
    'gc_maxlifetime' => 8 * 3600,
]);

function escape(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
}

function redirectTo(string $path): void
{
    header('Location: ' . $path, true, 303);
    exit;
}

function csrfToken(): string
{
    return $_SESSION['csrf'] ??= bin2hex(random_bytes(32));
}

function hasValidCsrfToken(): bool
{
    $token = $_POST['csrf'] ?? null;
    return is_string($token) && hash_equals(csrfToken(), $token);
}

function verifyCsrf(): void
{
    if (!hasValidCsrfToken()) {
        http_response_code(403);
        exit('الطلب غير صالح. أعد تحميل الصفحة.');
    }
}

function signedInRole(): ?string
{
    $role = $_SESSION['role'] ?? null;
    if (($_SESSION['expires'] ?? 0) <= time() || !in_array($role, ['admin', 'editor'], true)) {
        return null;
    }
    return $role;
}

function requireDashboardRole(bool $adminOnly): string
{
    $role = signedInRole();
    if ($role === null) {
        redirectTo('../auth/login.php');
    }
    if ($adminOnly && $role !== 'admin') {
        http_response_code(403);
        exit('يتطلب فتح هذه الصفحة حساب الأدمن.');
    }
    return $role;
}
