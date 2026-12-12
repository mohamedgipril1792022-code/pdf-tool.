# pdf tools — نسخة الكمبيوتر (برنامج من Claude)

ده كود الغلاف اللي بيشغّل pdf tools كبرنامج على الكمبيوتر من تطبيق Claude («Install as app»).
الموقع (GitHub Pages) والموبايل مش بيستعملوا الفولدر ده خالص.

- `wrapper.html`: الصفحة نفسها (الشريط، شاشة البداية، الرسايل).
- `main.js`: الحفظ في ملف `%APPDATA%\pdf tools\بيانات البرنامج.json` + نسخة يومية، التنزيلات، الطباعة في المتصفح، طلبات تليجرام/جوجل/قارئ ويندوز عن طريق curl، والتحديث من الموقع.
- `shim.js`: بيتحط في كل شاشة جوه البرنامج (localStorage، الرسايل، التنزيلات، المجلدات).
- `asyncify.js`: بيحوّل confirm/prompt لرسايل جوه البرنامج.
- `build.js`: `node claude-app/build.js` بيطلع `claude-app/out/index.html` اللي بيتنشر.
