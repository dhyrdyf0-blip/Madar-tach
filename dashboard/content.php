<?php
declare(strict_types=1);
require_once __DIR__ . '/../app/session.php';
$role = requireDashboardRole(false);
?>
<!doctype html>
<html lang="ar" dir="rtl" data-theme="light">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="color-scheme" content="light dark" />
    <title>محتوى الموقع | مدار تك</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap"
      rel="stylesheet"
    />
    <link rel="stylesheet" href="../styles/shared/brand.css" />
    <link rel="stylesheet" href="../styles/dashboard/dashboard.css" />
    <script src="../scripts/shared/site-data.js" defer></script>
    <script src="../scripts/dashboard/language.js" defer></script>
    <script src="../scripts/dashboard/dashboard.js" defer></script>
  </head>
  <body data-role="<?= escape($role) ?>" data-page="content">
    <aside id="sidebar">
      <a class="logo" href="../index.html"
        ><img src="../shared/images/img.png" width="160" height="80" alt="مدار تك"
      /></a>
      <p class="workspace-label">مساحة الإدارة / MADAR TECH</p>
      <nav aria-label="صفحات لوحة التحكم">
        <a href="dashboard.php"><span aria-hidden="true">⌂</span>نظرة عامة</a
        ><a href="programs.php"><span aria-hidden="true">▤</span>البرامج التدريبية</a
        ><a href="content.php" aria-current="page"
          ><span aria-hidden="true">✳</span>محتوى الموقع</a
        ><?php if ($role === 'admin'): ?><a href="identity.php"><span aria-hidden="true">◈</span>الهوية والألوان</a
        ><?php endif; ?><?php if ($role === 'admin'): ?><a href="contact.php"><span aria-hidden="true">↗</span>معلومات التواصل</a
        ><?php endif; ?><?php if ($role === 'admin'): ?><a href="backup.php"><span aria-hidden="true">↓</span>النسخ الاحتياطية</a><?php endif; ?>
      </nav>
      <form method="post" action="../auth/logout.php">
        <input type="hidden" name="csrf" value="<?= escape(csrfToken()) ?>">
        <button class="small-button" type="submit">تسجيل الخروج</button>
      </form>
      <div class="sidebar-bottom">
        <p>راجع موقعك كما يراه زوارك.</p>
        <a href="../index.html" target="madar-preview">معاينة الموقع ↗</a>
      </div>
    </aside>
    <main>
      <header class="page-header">
        <div>
          <p class="crumb">لوحة التحكم / محتوى الموقع</p>
          <h1>محتوى الموقع</h1>
          <p>مساحة للتعلّم، التطور، وصناعة الفرص.</p>
        </div>
        <div class="header-tools">
          <button id="languageToggle" type="button" class="small-button" lang="en" aria-label="Switch to English">English</button>
          <button
            class="icon-button nav-toggle"
            id="navToggle"
            aria-controls="sidebar"
            aria-expanded="false"
            aria-label="فتح قائمة الإدارة"
          >
            ☰</button
          ><button
            class="icon-button"
            id="theme"
            aria-label="تبديل الوضع الفاتح والداكن"
            aria-pressed="false"
          >
            ◐</button
          ><a class="button" href="../index.html" target="madar-preview"
            >معاينة الموقع ↗</a
          >
        </div>
      </header>
      <div class="welcome">
        <div>
          <h2>قصتك، كما تريد أن تُروى.</h2>
          <p>
            عدّل الواجهة الرئيسية وأقسام الموقع وأضف البطاقات ورتّب المحتوى. البرامج لها
            صفحة مستقلة.
          </p>
        </div>
        <span class="welcome-mark" aria-hidden="true">✳</span>
      </div>
      <div class="save-bar">
        <strong id="status" role="status" aria-live="polite">جارٍ تحميل البيانات…</strong>
        <div class="save-tools">
          <button class="small-button" id="exportDraft">تصدير المسودة</button
          ><button class="small-button" id="saveNow">حفظ الآن</button>
        </div>
      </div>
      <p class="local-note">
        حفظ تلقائي في هذا المتصفح فقط. يتحدّث الموقع على عنوان Live Server نفسه؛ لا تُنشر
        التعديلات إلى بقية الزوار أو GitHub. اللوحة غير محمية بتسجيل دخول.
      </p>
      <p class="error" id="error" role="alert" hidden></p>
      <form id="editorForm"><fieldset id="editor"></fieldset></form>
      <footer>مدار تك · تعلّم. تواصل. انطلق.</footer>
      <noscript>يرجى تفعيل JavaScript لاستخدام لوحة التحكم.</noscript>
    </main>
  </body>
</html>
