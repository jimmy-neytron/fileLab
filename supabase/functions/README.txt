FileLab v0.2.1 — Supabase Dashboard

Для каждой Edge Function скопируйте ВСЁ содержимое соответствующего файла *.index.ts в index.ts веб-редактора Supabase.
Названия функций: telegram-webhook, telegram-auth, billing, support.
Не используйте файлы supabase/functions/*/index.ts: это модульные исходники для CLI.
Локальных импортов нет. Импорты npm: сохраняются.
После деплоя отключите Verify JWT with legacy secret для этих четырёх функций (проверки выполняются внутри кода).
SQL, секреты и настройки Netlify не меняются.
Проверены синтаксис TypeScript, отсутствие локальных импортов, команды /start и /id на моках и отказ при неверном секрете. Реальный деплой и платежи не проверены.
