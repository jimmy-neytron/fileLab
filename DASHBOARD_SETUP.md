# FileLab 0.2.1 — накопительное обновление (Supabase Dashboard)

Архив содержит изменения v0.2.0 и v0.2.1 относительно v0.1.8. Распакуйте в корень существующего FileLab (где package.json), разрешите замену файлов. Если уже установили v0.2.0/0.2.1, тоже можно применить. Не удаляйте свои .env.local и .env.telegram.local. Никаких реальных ключей в архиве нет.

## 1. SQL Editor

Откройте проект Supabase → SQL Editor → New query. Каждый файл из `supabase/migrations` копируйте целиком и выполняйте отдельно, по порядку, только если ещё не применяли:

1. `202612090001_filelab.sql` — базовые таблицы processing_history и presets. Только если базовая миграция ещё не применялась. **Не запускайте после миграции Telegram:** это восстановит прежние политики записи.
2. `202612100001_telegram.sql` — аккаунты Telegram, платежи, тарифы, права Pro. Если уже применена, пропустите.
3. `202612110001_support.sql` — обращения и сообщения. Если уже применена, пропустите.

Проверьте в Table Editor наличие processing_history, presets, telegram_accounts, filelab_plans, filelab_support_tickets и filelab_support_messages. Не запускайте reset-скрипты. Если есть сомнения, какие миграции выполнены, сначала проверьте таблицы и политики; не запускайте скрипты вслепую. Существующие данные сохраняются.

## 2. Edge Functions → Secrets

Заполните значения по `.env.telegram.example`. Можно скопировать заполненный локальный `.env.telegram.local` в интерфейс Secrets. Не меняйте ранее сохранённые токены и identity secret. `FILELAB_SUPPORT_URL` больше не требуется, удаляйте старый секрет только после обновления billing и telegram-webhook. `FILELAB_APP_URL=https://prismatic-cassata-66be9f.netlify.app` (если адрес сайта остался прежним). `FILELAB_ADMIN_TELEGRAM_IDS=0` временно, затем личный числовой ID. `TELEGRAM_TEST_ENV=false` для обычного бота; `true` только для отдельного тестового бота в тестовой среде Telegram. `FILELAB_OPERATOR` — реальные сведения об операторе. Остальные значения — из BotFather или ранее сгенерированные секреты.

Supabase автоматически предоставляет серверные SUPABASE_URL, SUPABASE_ANON_KEY и SUPABASE_SERVICE_ROLE_KEY. Не добавляйте service_role и Telegram secrets в Netlify или клиентский код.

Authentication → URL Configuration: Site URL — адрес сайта, Redirect URLs — точные разрешённые адреса сайта и localhost для разработки. Email provider оставьте включённым: сервер использует Supabase Auth для создания сессии Telegram. Обычные публичные регистрации можно отключить, если они не нужны.

## 3. Edge Functions — без CLI

Папка `supabase-dashboard` содержит четыре самостоятельных файла (общие модули уже встроены). В Dashboard → Edge Functions → Deploy a new function → Via Editor создайте функции с точными именами:

| Название функции | Код для копирования в index.ts |
| --- | --- |
| telegram-auth | supabase-dashboard/telegram-auth.ts |
| billing | supabase-dashboard/billing.ts |
| telegram-webhook | supabase-dashboard/telegram-webhook.ts |
| support | supabase-dashboard/support.ts |

Для каждой вставьте весь код вместо шаблона и нажмите Deploy function. Если функция уже существует, откройте Code, замените код и нажмите Deploy updates. В Details отключите Verify JWT / Verify JWT with legacy secret для всех четырёх: telegram-auth проверяет подпись Telegram/OIDC, webhook проверяет секрет, billing и support проверяют пользовательскую сессию для закрытых операций. Не удаляйте эти проверки из кода. Не нужно отдельно создавать `_shared` в Dashboard. Не копируйте туда `supabase/functions/.../index.ts` — в них относительные импорты.

Для подписанных офлайн-лицензий Pro перед обновлением `billing` настройте ключи по разделу «Подписанная офлайн-лицензия Pro» в [README.md](README.md). Закрытый ключ добавьте в Supabase Edge Functions → Secrets; открытый ключ используйте при сборке Netlify.

Документация: https://supabase.com/docs/guides/functions/quickstart-dashboard и https://supabase.com/kb/troubleshooting/edge-function-401-error-response.

## 4. BotFather и webhook

В BotFather → /mybots → ваш бот включите Main Mini App с HTTPS-адресом сайта. В Login Widget выберите OpenID Connect, внесите адрес сайта и точный callback с завершающим `/`, получите Client ID и Client Secret и сохраните в Secrets. Если уже настроено — повторять не нужно.

Webhook настраивается не в SQL Editor. Из PowerShell в корне проекта запустите существующий скрипт (это НЕ Supabase CLI):

```powershell
powershell -ExecutionPolicy Bypass -File scripts/setup-telegram.ps1 -ProjectRef ВАШ_PROJECT_REF
```

Скрипт читает ваш локальный `.env.telegram.local`, проверяет бота и запрашивает подтверждение YES. Project Ref — часть адреса `https://PROJECT_REF.supabase.co`. Секрет webhook в локальном файле должен совпадать с Supabase Secrets. Если webhook уже настроен на эту функцию и команды работают, этот шаг пропустите. Отправьте боту /start и /id; полученный числовой ID добавьте в Supabase Secrets → FILELAB_ADMIN_TELEGRAM_IDS (и в локальный файл).

## 5. Обновите сайт

```powershell
npm install
npm test
npm run typecheck
npm run build
git add .
git commit -m "feat: Telegram and built-in support"
git push
```

Netlify: прежние VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY, никаких Telegram-токенов. Проверьте новый деплой. Раздел поддержки — `/#support`, админ-панель — `/admin` → «Обращения». Бот /support и /paysupport ведут в приложение. Отдельная почта или личный Telegram в интерфейсе не требуются.

## 6. Проверка перед запуском продаж

Проверьте обычный вход и Mini App, создание обращения, ответ администратора, закрытие, изоляцию двух аккаунтов. В тестовой среде Telegram проверьте оплату, повтор webhook, отмену, возврат. Продажи держите выключенными до окончания этих проверок, проверки юридических документов и настройки резервного канала на случай проблем со входом. SQL smoke-тесты лежат в `supabase/tests`, запускать в тестовой БД после миграций.

Повторная локальная проверка собранного проекта: 29/29 Node unit-тестов прошли. В архиве проверены наличие всех трёх миграций, четырёх самостоятельных Edge Functions, пути файлов и целостность ZIP. Реальная БД, платежи, уведомления и production-сборка не проверены в этой среде. Это накопительная упаковка существующей версии, не новый функциональный релиз. Подробности: SUPPORT_SETUP.md и TELEGRAM_SETUP.md (их команды CLI можно пропустить при работе через Dashboard).
