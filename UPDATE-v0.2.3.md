# FileLab v0.2.3 — обновление

Архив содержит полную рабочую копию исходников, включая ранее удалённые модули. Распакуйте поверх проекта; сохраните локальные `.env.local`, `.env.telegram.local` и папку `.git`. Не публикуйте секреты.

1. В Supabase Dashboard обновите код всех четырёх Edge Functions (`telegram-auth`, `telegram-webhook`, `billing`, `support`) содержимым одноимённых файлов из `supabase-dashboard/`. Они самостоятельные, не требуют `_shared` в веб-редакторе. В локальном проекте папку `supabase/functions/_shared/` не удаляйте: она нужна тестам и модульным функциям. Сохраните выключенную legacy JWT-проверку только для этих четырёх функций, которые выполняют собственные проверки. Новых миграций и секретов нет относительно v0.2.1.
2. Выполните `npm install`, `npm test`, `npm run typecheck`, `npm run build`. После успешных проверок `git add .`, `git commit -m "fix: Telegram startup and clean routes"`, `git push`. Убедитесь, что `.env.telegram.local` не в индексе Git.
3. В PowerShell из корня проекта выполните `powershell -ExecutionPolicy Bypass -File scripts/setup-telegram.ps1 -ProjectRef idhvqadlweivmjrcjbse -StatusOnly`. Если webhook отсутствует или указывает на другой URL, запустите ту же команду без `-StatusOnly` и подтвердите `YES`. Локальные секреты должны совпадать с Supabase. Не передавайте токен в скриншотах.
4. Отправьте боту `/id`. Полученный ID сохраните в `FILELAB_ADMIN_TELEGRAM_IDS` в Supabase Secrets. Откройте Mini App из бота и проверьте профиль. При ошибке смотрите Invocations/Logs соответствующей функции, не публикуя секреты или данные авторизации.
5. Проверьте `/history`, `/settings`, `/support`, `/admin` с перезагрузкой страницы. Старые ссылки `/#history` и `/#support` поддерживаются. OAuth redirect URI остаётся `https://prismatic-cassata-66be9f.netlify.app/`.

Проверки в среде подготовки: 31/31 тестов Node успешно; все четыре Dashboard-функции присутствуют, локальных импортов нет. Полная сборка Vue, реальный webhook, вход из Telegram WebView и платежи на действующих сервисах не проверены. Не включайте продажи до проверки тестовых платежей и авторизации.
