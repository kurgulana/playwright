# Склонировать репо и зайти в папку
git clone <ссылка-на-репо>
cd playwright

# Установить зависимости и браузер
npm ci
npx playwright install chromium

# Создать .env и вписать свои креды, креды из файла или из тестового
cp .env.example .env
nano .env

В `nano` вместо example-значений вставьте креды, затем `Ctrl+O` → `Enter` → `Ctrl+X`.

## Запуск

```sh
npm test


## Файлы

- `tests/liked.spec.js` — основной сценарий; 
- `pages/LoginPage.js`, `pages/LikedPage.js`, `pages/VideoPage.js` — локаторы, действия и проверки соответствующих экранов.
- `playwright.config.js` — Chromium, английский интерфейс, один поток, без повторов, записи экрана и трассировки.
- `package-lock.json` — зафиксированные версии для `npm ci`.

Тесты работают на живом сайте.  
