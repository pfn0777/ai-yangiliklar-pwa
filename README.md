# AI yangiliklari (PWA)

Butun dunyodagi muhim AI yangiliklari lentasi: sana, rasmiy manba havolasi va "Sinab ko'ring" maslahati. Telefonga ilova sifatida o'rnatiladi va internetsiz ham oxirgi yuklangan yangiliklarni ko'rsatadi.

## Fayllar
- `news.json` — barcha yangiliklar (eng yangisi birinchi). Kunlik yangilash faqat shu faylni va `img/` papkasini o'zgartiradi.
- `img/` — yangilik rasmlari, nomi `YYYY-MM-DD-slug.jpg` (har bir rasm nomi takrorlanmas bo'lishi kerak).
- `index.html`, `styles.css`, `app.js` — ilova qobig'i.
- `sw.js` — service worker: qobiqni keshlaydi, `news.json` ni avval internetdan, bo'lmasa keshdan oladi.
- `manifest.webmanifest`, `icons/` — o'rnatish uchun manifest va ikonkalar.

## Kunlik yangilash
1. Yangi rasmlarni `img/` ga qo'shing (kengligi ~1000 px, JPEG).
2. Yangi yangiliklarni ro'yxat qilib `new.json` ga yozing va ishga tushiring:
   `python3 scripts/add_news.py new.json`
3. `news.json` va `img/` ni `main` ga commit qilib push qiling. GitHub Pages bir-ikki daqiqada yangilaydi.

Qobiq fayllari (`index.html`, `app.js`, `styles.css`) o'zgarsa, `sw.js` dagi `VERSION` ni oshiring.
