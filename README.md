# مدار تك على XAMPP

1. فك ضغط أرشيف فرع `xampp`، وسمِّ المجلد الناتج `madar-tach` ثم انقله إلى `C:\xampp\htdocs`.
2. شغّل Apache وMySQL من XAMPP Control Panel.
3. افتح http://localhost/madar-tach/ للصفحة الرئيسية.
4. افتح http://localhost/madar-tach/auth/login.php لاختيار كلمتي مرور admin وeditor عند أول تشغيل.

يستخدم التطبيق PHP 8.0 أو أحدث مع pdo_mysql. ينشئ التطبيق قاعدة madar_tech_xampp في أول اتصال، ويحفظ كلمات المرور كتجزئات في جدول users.
إعدادات XAMPP الافتراضية هي 127.0.0.1 على المنفذ 3306، واسم المستخدم root، وكلمة مرور فارغة. إذا غيّرت إعدادات MySQL، اضبط MADAR_DB_HOST وMADAR_DB_PORT وMADAR_DB_USER وMADAR_DB_PASSWORD في إعدادات Apache أو عدّل قيم الاتصال في app/database.php.
حساب admin يتاح له كل صفحات اللوحة. حساب editor يتاح له عرض النظرة العامة والبرامج والمحتوى.
تُحفظ تعديلات محتوى الموقع محليًا في المتصفح. إذا كنت تنتقل من عنوان آخر، يمكنك تصدير المحتوى من النسخة السابقة واستيراده من صفحة النسخ الاحتياطية.
