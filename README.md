# SPEEDTEST PRO

Premium dark internet speed test interface built with HTML, CSS and vanilla JavaScript.

## Ishga tushirish
1. ZIP faylni oching.
2. `index.html` faylini Chrome yoki Edge brauzerida oching.
3. `TESTNI BOSHLASH` tugmasini bosing.

Tavsiya: mahalliy server orqali oching (VS Code Live Server yoki `python -m http.server 8000`), chunki ayrim brauzer sozlamalari `file://` rejimida tarmoq so‘rovlarini cheklashi mumkin.

## Test mexanizmi
Sayt Cloudflare Speed Test ommaviy endpointlaridan foydalanib ping, download va upload o‘lchovlarini bajarishga urinadi. Aloqa, CORS, brauzer siyosati yoki endpoint mavjudligiga qarab test ishlamasligi mumkin. O‘lchov natijalari Ookla kabi maxsus ilova natijalari bilan aynan bir xil bo‘lishi kafolatlanmaydi.

## Admin demo
- Login: `admin`
- Parol: `speed1234`

**Xavfsizlik:** bu faqat front-end demo. Login/parol JavaScript ichida ko‘rinadi, shu sabab haqiqiy maxfiy admin panel emas. Internetga ommaviy joylashtirishdan oldin server tomonida autentifikatsiya, ruxsat nazorati va ma'lumotlar bazasi qo‘shilishi kerak.

## Saqlash
Testlar tarixi va sayt nomi shu brauzerning `localStorage` xotirasida saqlanadi. Boshqa qurilmaga avtomatik sinxronlanmaydi.
