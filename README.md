# تعريبات الألعاب العربية — wessam alghamdy63

منصة ويب مجانية بالكامل ومفتوحة للمجتمع العربي لعرض ونشر تعريبات ألعاب الفيديو العربية مع دعم كامل للوضع الداكن واللغة العربية (`RTL`)، ومستضافة مباشرة عبر **GitHub Pages**.

---

## إضافة لعبة جديدة عبر `games.json`

1. ضع صورة غلاف اللعبة داخل المجلد `assets/covers/` (بصيغة `.png` أو `.jpg` أو `.webp` أو `.svg`).
2. افتح ملف `games.json` وأضف عنصراً جديداً داخل المصفوفة بالشكل التالي:

```json
{
  "id": "game-slug",
  "titleEn": "Game Name",
  "titleAr": "اسم اللعبة بالعربية",
  "cover": "assets/covers/game-slug.jpg",
  "status": "completed",
  "statusLabel": "مكتمل 100%",
  "progress": 100,
  "engine": "Unreal Engine 5",
  "platform": "PC (Windows)",
  "version": "v1.0.0",
  "fileSize": "45 MB",
  "releaseDate": "2026-12-01",
  "downloadUrl": "https://github.com/USERNAME/arabic-game-localizations/releases/download/v1.0.0/mod.zip",
  "description": "وصف مختصر للتعريب وما يغطيه.",
  "features": [
    "دعم كامل للخط العربي",
    "تعريب القوائم والحوارات"
  ],
  "installSteps": [
    "حمّل الملف وفك الضغط.",
    "انسخ الملف إلى مجلد اللعبة."
  ]
}
```

- القيم المتاحة لحقل `status`:
  - `"completed"` (يظهر ضمن فلتر **مكتمل**)
  - `"in_progress"` (يظهر ضمن فلتر **قيد التطوير**)

---

## رفع ملفات التعريب الكبيرة (`.pak` / `.zip`) عبر GitHub Releases

يفرض GitHub حداً أقصى **100MB** للملف الواحد داخل المستودع العادي، لذلك **لا ترفع ملفات التعريب الكبيرة داخل مجلدات الكود**. بدلاً من ذلك:

1. انتقل إلى صفحة المستودع على GitHub ثم اختر **Releases** → **Draft a new release**.
2. أنشئ Tag جديداً (مثل `v1.0.0` أو `pbz-v0.4.0`) واكتب عنوان الإصدار.
3. اسحب ملف التعريب المضغوط (`.zip` / `.rar` / `.pak`) وأفلته في خانة **Attach binaries** (يدعم GitHub Releases حتى **2GB** للملف الواحد مجاناً).
4. اضغط **Publish release**.
5. انسخ رابط التحميل المباشر للملف المرفق وضعه في حقل `"downloadUrl"` داخل `games.json`.

---

جميع التعريبات مجانية بالكامل للمجتمع العربي — تطوير وإشراف: **wessam alghamdy63**.
