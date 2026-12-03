<?php
declare(strict_types=1);

require_once __DIR__ . '/../app/session.php';
require_once __DIR__ . '/../app/database.php';

if (signedInRole() !== null) {
    redirectTo('../dashboard/dashboard.php');
}

$setup = false;
$available = false;
$message = '';
try {
    $db = accountDatabase();
    $setup = !hasAccounts($db);
    $available = !$setup || in_array($_SERVER['REMOTE_ADDR'], ['127.0.0.1', '::1', '::ffff:127.0.0.1'], true);
    if (!$available) {
        http_response_code(403);
        $message = 'افتح هذه الصفحة من الجهاز الذي يشغّل XAMPP لإعداد الحسابات.';
    } elseif ($_SERVER['REQUEST_METHOD'] === 'POST' && !hasValidCsrfToken()) {
        http_response_code(403);
        $message = 'الطلب غير صالح. أعد تحميل الصفحة.';
    } elseif ($_SERVER['REQUEST_METHOD'] === 'POST') {
        if ($setup) {
            $admin = $_POST['admin_password'] ?? null;
            $editor = $_POST['editor_password'] ?? null;
            foreach ([$admin, $editor] as $password) {
                if (!is_string($password) || strlen($password) < 8 || strlen($password) > 72 || str_contains($password, "\0")) {
                    http_response_code(422);
                    $message = 'اختر كلمة مرور بطول 8 إلى 72 بايت لكل حساب.';
                    break;
                }
            }
            if ($message === '') {
                createAccounts($db, $admin, $editor);
                redirectTo('login.php?setup=done');
            }
        } else {
            $attempts = $_SESSION['attempts'] ?? ['count' => 0, 'until' => 0];
            if ($attempts['until'] <= time()) {
                $attempts = ['count' => 0, 'until' => time() + 60];
            }
            if ($attempts['count'] >= 10) {
                http_response_code(429);
                $message = 'محاولات كثيرة. أعد المحاولة بعد دقيقة.';
            } else {
                $username = $_POST['username'] ?? null;
                $password = $_POST['password'] ?? null;
                $role = is_string($username) && is_string($password) ? authenticate($db, $username, $password) : null;
                if ($role !== null) {
                    session_regenerate_id(true);
                    $_SESSION = ['role' => $role, 'expires' => time() + 8 * 3600];
                    redirectTo('../dashboard/dashboard.php');
                }
                $attempts['count']++;
                $_SESSION['attempts'] = $attempts;
                http_response_code(401);
                $message = 'اسم المستخدم أو كلمة المرور غير صحيحة.';
            }
        }
    }
} catch (PDOException $error) {
    error_log($error->getMessage());
    http_response_code(503);
    $available = false;
    $message = 'تعذر الاتصال بقاعدة البيانات. شغّل MySQL من لوحة XAMPP وتحقق من إعدادات الاتصال.';
}
?>
<!doctype html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>تسجيل الدخول | مدار تك</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../styles/shared/brand.css">
  <link rel="stylesheet" href="../styles/login/login.css?v=2">
  <?php if ($available && !$setup): ?>
    <script src="../scripts/login/login.js?v=2" defer></script>
  <?php endif; ?>
</head>
<body>
  <main>
    <h1><?= $setup ? 'إعداد حسابات لوحة التحكم' : 'تسجيل الدخول' ?></h1>
    <?php if ($message !== ''): ?>
      <p class="login-notice login-notice--error" role="alert"><?= escape($message) ?></p>
    <?php elseif (!$setup && ($_GET['setup'] ?? '') === 'done'): ?>
      <p class="login-notice" role="status">تم إنشاء الحسابين. سجّل الدخول بكلمة المرور التي اخترتها.</p>
    <?php endif; ?>
    <?php if ($available): ?>
      <form method="post" action="login.php">
        <input type="hidden" name="csrf" value="<?= escape(csrfToken()) ?>">
        <?php if ($setup): ?>
          <label for="admin-password">كلمة مرور admin</label>
          <input id="admin-password" name="admin_password" type="password" autocomplete="new-password" minlength="8" maxlength="72" required>
          <label for="editor-password">كلمة مرور editor</label>
          <input id="editor-password" name="editor_password" type="password" autocomplete="new-password" minlength="8" maxlength="72" required>
          <button type="submit">إنشاء الحسابات</button>
        <?php else: ?>
          <label for="username">اسم المستخدم</label>
          <input id="username" name="username" autocomplete="username" maxlength="32" required>
          <label for="password">كلمة المرور</label>
          <div class="password-field">
            <input id="password" name="password" type="password" autocomplete="current-password" required>
            <button id="toggle-password" class="password-toggle" type="button" aria-controls="password" aria-label="إظهار كلمة المرور">
              <svg id="eye-open" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M2 12c2.4-4.2 5.7-6.5 10-6.5s7.6 2.3 10 6.5c-2.4 4.2-5.7 6.5-10 6.5S4.4 16.2 2 12Z" />
                <circle cx="12" cy="12" r="2.75" />
              </svg>
              <svg id="eye-closed" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" hidden>
                <path d="M5.5 7.5A16.8 16.8 0 0 0 2 12c2.4 4.2 5.7 6.5 10 6.5a10.4 10.4 0 0 0 4.4-.9M10 5.7a11.8 11.8 0 0 1 2-.2c4.3 0 7.6 2.3 10 6.5a17.8 17.8 0 0 1-2.4 3.3M3 3l18 18" />
              </svg>
            </button>
          </div>
          <button type="submit">دخول</button>
        <?php endif; ?>
      </form>
    <?php endif; ?>
    <a href="../">الصفحة الرئيسية</a>
  </main>
</body>
</html>
