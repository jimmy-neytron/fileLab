# FileLab 3.0 — дорожная карта

Ветка: `feature/filelab-platform-v3`. Следующий пункт: **3.12** (3.6 требует расширения поддержки стандарта).

[x] означает, что код добавлен, но не обязательно проверен. CI №76: 134/134 модульных тестов прошли, typecheck завершился TS2589. CI №83: 141/142, регрессия CSV; исправление внесено, повторная проверка требуется. Существующие модули необходимо сначала проаудировать, не переписывая рабочий функционал без необходимости.

## 1. Архитектура и дизайн

- [x] 1.1 — Создание ветки
- [x] 1.2 — Цветовая палитра Nuxt
- [ ] 1.3 — Архитектура модулей
- [ ] 1.4 — Общие UI-компоненты
- [ ] 1.5 — Категории и меню
- [ ] 1.6 — Глобальный поиск
- [ ] 1.7 — Избранное и недавние
- [ ] 1.8 — Главная страница
- [ ] 1.9 — Адаптивность и доступность

## 2. TextLab

- [x] 2.1 — Базовые операции
- [x] 2.2 — Интерфейс и навигация
- [x] 2.3 — Написание модульных тестов
- [ ] 2.4 — Сравнение текстов
- [ ] 2.5 — Транслитерация и регистр
- [ ] 2.6 — Очистка форматирования и Markdown
- [ ] 2.7 — Regex и поиск
- [ ] 2.8 — Импорт и экспорт
- [ ] 2.9 — Сборка и тестирование

## 3. DevLab

- [x] 3.1 — Ядро JSON, YAML, JWT, UUID, Base64, SHA-256
- [x] 3.2 — Интерфейс и интеграция
- [x] 3.3 — JSON Diff
- [x] 3.4 — JSON/YAML/XML/CSV
- [x] 3.5 — Генерация TypeScript
- [ ] 3.6 — JSON Schema (генерация и базовая валидация реализованы; полная поддержка стандарта и проверки остаются)
- [x] 3.7 — Regex Tester
- [x] 3.8 — Тестовые данные
- [x] 3.9 — CRON
- [x] 3.10 — OpenAPI (просмотр и базовая проверка структуры)
- [x] 3.11 — URL и Unix Timestamp
- [ ] 3.12 — Тестирование (исправления внесены; требуется подтверждение CI и браузерные проверки)

## 4. DocLab

- [x] 4.1 — Аудит PDF
- [x] 4.2 — Объединение, разделение, извлечение
- [x] 4.3 — Перестановка, поворот, удаление страниц
- [ ] 4.4 — Нумерация и водяные знаки
- [ ] 4.5 — Изображения и PDF
- [ ] 4.6 — Извлечение текста
- [ ] 4.7 — OCR
- [ ] 4.8 — Сравнение документов
- [ ] 4.9 — Безопасная редакция данных
- [ ] 4.10 — Оптимизация PDF
- [ ] 4.11 — Сканы
- [ ] 4.12 — Тестирование

## 5. DataLab

- [ ] 5.1 — Аудит данных
- [ ] 5.2 — CSV/XLSX/JSON/YAML
- [ ] 5.3 — Просмотр таблиц
- [ ] 5.4 — Сортировка и фильтры
- [ ] 5.5 — Дубли и пустые строки
- [ ] 5.6 — Объединение и сравнение
- [ ] 5.7 — Замена и преобразование столбцов
- [ ] 5.8 — Статистика и графики
- [ ] 5.9 — DuckDB-Wasm SQL
- [ ] 5.10 — Экспорт
- [ ] 5.11 — Тестирование

## 6. MediaLab

- [ ] 6.1 — Аудит
- [ ] 6.2 — Сжатие видео
- [ ] 6.3 — Конвертация видео и аудио
- [ ] 6.4 — Визуальная обрезка
- [ ] 6.5 — Кадры и аудиодорожки
- [ ] 6.6 — GIF
- [ ] 6.7 — Скорость и громкость
- [ ] 6.8 — Субтитры
- [ ] 6.9 — Пакетная обработка изображений
- [ ] 6.10 — Кадрирование и размеры
- [ ] 6.11 — Оптимизация FFmpeg
- [ ] 6.12 — Тестирование

## 7. PrivacyLab

- [ ] 7.1 — Просмотр метаданных
- [ ] 7.2 — EXIF и GPS
- [ ] 7.3 — Метаданные документов
- [ ] 7.4 — Размытие лиц и номеров
- [ ] 7.5 — Редакция изображений
- [ ] 7.6 — Пароли
- [ ] 7.7 — Шифрование файлов
- [ ] 7.8 — Контрольные суммы
- [ ] 7.9 — Очистка URL
- [ ] 7.10 — Проверка безопасности

## 8. DesignLab

- [ ] 8.1 — Палитры
- [ ] 8.2 — Цвета из изображений
- [ ] 8.3 — Конвертер цветов
- [ ] 8.4 — CSS-градиенты
- [ ] 8.5 — WCAG
- [ ] 8.6 — SVG
- [ ] 8.7 — Favicon и иконки
- [ ] 8.8 — Мокапы и скриншоты
- [ ] 8.9 — QR
- [ ] 8.10 — CSS и дизайн-токены
- [ ] 8.11 — Тестирование

## 9. CalcLab

- [ ] 9.1 — Архитектура
- [ ] 9.2 — Зарплата и налоговые условия
- [ ] 9.3 — Кредиты и ипотека
- [ ] 9.4 — Досрочное погашение
- [ ] 9.5 — Разделение расходов
- [ ] 9.6 — Ремонт
- [ ] 9.7 — Топливо
- [ ] 9.8 — Рабочее время
- [ ] 9.9 — Даты
- [ ] 9.10 — Единицы измерения
- [ ] 9.11 — Проверка расчётов

## 10. SchemaLab

- [ ] 10.1 — Архитектура редактора
- [ ] 10.2 — ER
- [ ] 10.3 — SQL из ER
- [ ] 10.4 — ER из SQL
- [ ] 10.5 — Sequence Diagram
- [ ] 10.6 — Архитектурные схемы
- [ ] 10.7 — Mermaid
- [ ] 10.8 — PlantUML
- [ ] 10.9 — Визуализация API
- [ ] 10.10 — Экспорт SVG/PNG/исходников
- [ ] 10.11 — Тестирование

## 11. TransferLab

- [ ] 11.1 — WebRTC и сигналинг
- [ ] 11.2 — Сессии устройств
- [ ] 11.3 — QR-подключение
- [ ] 11.4 — Передача файлов
- [ ] 11.5 — Прогресс и отмена
- [ ] 11.6 — Безопасность
- [ ] 11.7 — Разные сети и NAT
- [ ] 11.8 — Тестирование

## 12. Инфраструктура

- [ ] 12.1 — Ленивая загрузка
- [ ] 12.2 — Web Workers
- [ ] 12.3 — Прогресс и отмена
- [ ] 12.4 — Ошибки
- [ ] 12.5 — История и пресеты
- [ ] 12.6 — FileLab Pro
- [ ] 12.7 — PWA и офлайн
- [ ] 12.8 — Telegram Mini App
- [ ] 12.9 — SEO и ссылки
- [ ] 12.10 — Размер сборки
- [ ] 12.11 — GitHub Actions

## 13. Релиз

- [ ] 13.1 — Аудит кода
- [ ] 13.2 — TypeScript
- [ ] 13.3 — Модульные тесты
- [ ] 13.4 — Playwright
- [ ] 13.5 — Адаптивность
- [ ] 13.6 — Производительность и память
- [ ] 13.7 — Безопасность
- [ ] 13.8 — Авторизация и подписки
- [ ] 13.9 — Исправления
- [ ] 13.10 — README
- [ ] 13.11 — Production-сборка
- [ ] 13.12 — Pull Request
- [ ] 13.13 — Согласование слияния и релиза

## Журнал состояния

- 70ce342 — глобальная палитра.
- e0f0797 — ядро TextLab.
- caa248f, 8463699, c638b6e, 7502248 — интерфейс и интеграция TextLab.
- add96d0 — написаны тесты TextLab; запуск не подтверждён.
- e0be333 — ядро DevLab; интерфейс и тесты отсутствуют.

- 29447d5, d699eb5, 6317a50, 09a7819 — интерфейс DevLab, маршрут, меню, каталог, копирование и экспорт; сборка и тесты не запускались.

- f058d02, b52b409, 211dab9 — JSON Diff: структурное сравнение, JSON Pointer, фильтры, значения до/после, JSON-экспорт и 7 модульных тестов. Массивы сравниваются по индексам. Сборка и тесты не запускались.

- c17cab9, 17c3009, c303a28, dab00e0 — конвертер JSON/YAML/XML/CSV, выбор форматов и разделителя, экспорт, 9 тестов. XML использует DOMParser; браузерные тесты XML и общая сборка не запускались. CSV хранит строки, XML не гарантирует сохранение типов и смешанного содержимого; DTD запрещён.

- e303b7a, 134e00a, 4363732, c36958f — генератор TypeScript из JSON: вложенные структуры, объединения типов, nullable, optional, имя корневого типа, interface/type, экспорт TS и 9 тестов. Вывод типов основан только на образцах; вложенные типы inline. Сборка и тесты не запускались.

- 1f31459, 707d950, 982b53f, 0e8331e — генерация JSON Schema, ограниченная валидация Draft 2020-12, JSON Pointer, интерфейс и экспорт, 10 тестов. Неподдерживаемые ключевые слова отклоняются. Полная поддержка стандарта, сборка и запуск тестов остаются.

- e87f24b, 896679f, 7b3189e, f87243f, 2beb100, 46668cb — Regex Tester: Web Worker, таймаут 2 с, отмена, debounce, подсветка, группы, флаги, замена, 8 тестов. Сборка, тесты и проверка таймаута в браузере не запускались; поддержка флагов зависит от браузера.

- e56d7c6, b76aee8, c60863d, a3ce739, da15235 — генератор тестовых данных: 14 типов, плоская структура до 50 полей, до 10 000 записей, RU/EN, seed, JSON/CSV/YAML, 8 тестов. Словари небольшие, генерация синхронная; сборка, тесты и нагрузочная проверка не запускались.

- 6538939, 9587ea9, 477126d, 50783a6, f365655, aa8d63e — CRON Builder: пять числовых полей, шаблоны, объяснение RU, IANA, ближайшие 5 запусков, Worker и 9 тестов. Горизонт 366 дней, таймаут 15 с, повторные минуты DST учитываются дважды; Quartz и именованные месяцы/дни не поддерживаются. Сборка и тесты не запускались.

- c728dbb, 490465f, 5a45c58, 236b29a, 3e2ffc8 — OpenAPI Viewer: импорт JSON/YAML, 3.0/3.1, группировка по тегам, поиск, методы, параметры, тела, ответы, схемы, локальные ссылки и базовая проверка, 8 тестов. Полная проверка стандарта и рекурсивное раскрытие схем не реализованы; внешние ссылки не загружаются. Сборка и тесты не запускались.

- 4870141, e28cc1d, 092805a, 5cbfac3, b07a3b6 — URL Encoder/Decoder, form encoding, разбор HTTP/HTTPS URL, редактор повторяющихся query-параметров, Unix Timestamp в секундах/миллисекундах, ISO с явным смещением, IANA для отображения, копирование, 13 тестов. Query нормализуется, ввод локальной даты без смещения не поддерживается. Сборка и тесты не запускались.

- 2514ac0, 2eeb85b, fca29ae, 91959d7, 3c2658f, 40542f7, 89f7e1b — частичный аудит DevLab: shallowRef для JSON Diff, явные TS-импорты, лимит YAML aliases, CSV пустая ячейка, конфликт имён Array/Record, JSON Schema allOf/oneOf/not/if/then/else, 8 регрессионных тестов. CI №76 (52557216176): 134/134, typecheck TS2589, E2E пропущены. CI №83 (52557641433) запущен, итог не подтверждён. Требуются проверка сборки, Worker, UI, безопасность и дальнейшее расширение JSON Schema ($ref, pattern и другие правила). Пункт 3.12 не закрыт.

- 5b7f71f, 40d87d2, d696930, 5040ad2, 9815d5e — исправлена регрессия CSV (кавычки пустого значения только для одного столбца), добавлены 5 браузерных тестов DevLab (JSON, Schema, XML, Regex Worker и таймаут, мобильный URL), расширены числовые и объектные ограничения JSON Schema, ограничена глубина генерации, добавлены 2 unit-теста. CI №83: 141/142, typecheck и E2E пропущены. Новый CI должен подтвердить исправления; production build и браузерные тесты ещё не подтверждены. 3.6 и 3.12 остаются открытыми.

- CI №90 (52557955907): 144/144 unit-тестов, TS2589 устранена; typecheck выявил TS2353 (лимит YAML ошибочно передан JSON.parse). Исправлено размещение maxAliasCount. Добавлены propertyNames, проверка корректности новых границ схемы, бюджет 100000 вызовов валидации и два теста. Новые изменения требуют CI; сборка и E2E пропущены. 3.12 остаётся открытым.

- b8e5b1e, 92d2181, c9e529b, fbd9900 — локальные $ref/$defs (JSON Pointer, собственные свойства, без сетевых запросов), pattern в отдельном Worker с таймаутом 3 секунды и отменой при изменении данных/уходе со страницы, 3 unit-теста. Ограничение глубины действует и для рекурсивных ссылок; полная совместимость Draft 2020-12 не достигнута. CI №95 (52558141613) ожидает результата; новые тесты и сборка не подтверждены. 3.12 открыт.

- CI №95 (52558141613): 146/146 unit, TypeScript успешно, Deno check не нашёл npm:jose@5.10.0. CI №100 (52558273709): 148/149, устаревшее ожидание текста ошибки внешнего $ref. a4a1603 исправляет тест без ослабления проверки; ef6022c добавляет явный build и Deno global cache; ab06d7c добавляет два E2E Schema Worker; ffdb69a добавляет prefixItems. Новые проверки не подтверждены; полная совместимость и аудит остаются открытыми. 3.12 не закрыт.

- CI №107 (52558488916): 150/150 unit, TypeScript и production build успешно; Deno check 14 TS18047, E2E пропущен. eba5dd7 и 5a5ad2f добавляют проверки отсутствующих результатов БД без отключения строгой типизации. Добавлены dependentRequired/dependentSchemas и два теста. Повторный CI, E2E и полный аудит не подтверждены. 3.12 открыт.

- CI №112 (52558967445), 4dcb3c1: unit, TypeScript, production build, Deno check успешно; Playwright запущен, итог ожидается. 0123d5c ограничивает объём захватов и потенциальное расширение замен Regex; dabeee8 добавляет contains/minContains/maxContains, 652a7d5 обновляет подсказку, a40e606 добавляет тест. Новые тесты и изменения не подтверждены CI. 3.12 открыт, полный аудит и Draft 2020-12 не завершены.

- CI №112: unit/typecheck/build/Deno успешно, E2E ещё выполняется. CI №118 (52559344948, cc6de6d) начат, результат не подтверждён. 260a751 ограничивает глубину и размер раскрытого YAML графа OpenAPI, отклоняет циклы; 2b127f9 добавляет uniqueItems с каноническим сравнением объектов и бюджетом; 21cba1b и 7a4b59e добавляют регрессионные тесты. 156 unit-тестов ожидают подтверждения. 3.12 открыт.

- CI №112/118/124 завершены: 152/154/156 unit без ошибок, typecheck/build/Deno успешно; каждый E2E 40 passed, 1 skipped, 1 failed (WebM FFmpeg, Target crashed). DevLab E2E включая оба Worker прошли. Внесены ограничения VP9 threads/row-mt/tiles/lookahead и освобождение FFmpeg Worker после задачи; причина падения браузера не доказана, требуется повторный CI. Конвертер данных ограничивает размер и раскрытие YAML, отклоняет циклы. 3.12 открыт.

- CI №128 (52568977718): 156 unit, typecheck/build/Deno успешно; E2E 40 passed, 1 skipped, WebM Target crashed повторяется. VP9 переведён на realtime/cpu-used 6 и yuv420p без смены кодека; добавлены тесты параметров FFmpeg и ограничений конвертера, лимит генерации схемы и бюджет ошибок. 160 unit ожидают CI. Возможный пропуск — cloud integration без конфигурации, точное имя требует подробного репортера. 3.12 открыт.

- CI №135 (52570990930, 09d53cb): 160/160 unit, TypeScript/build/Deno успешно, все 7 DevLab E2E прошли; WebM VP9 снова Target crashed через 4.6 с. Пропуск №41 — cloud account reconnect, облачная интеграция отсутствует в тестовой сборке. Upstream https://github.com/ffmpegwasm/ffmpeg.wasm/issues/679 описывает аналогичный сбой VP9 WASM; точная причина локального краха не доказана. WebM переведён на VP8/Opus (смена кодека, не контейнера), native и browser тесты проверяют реальный VP8 и декодирование. Добавлена диагностика page crash/pageerror, аннотации JSON Schema и тест. 161 unit и новый E2E ожидают CI. 3.12 открыт.

- CI №142 (52572804752, 52b2973): unit/typecheck/build/Deno успешно, E2E выполняется; итоговый лог пока недоступен. README приведён к VP8/Opus, добавлен patternProperties с совместным применением properties/additionalProperties, лимитом сложности и обязательным Worker для regex. Добавлен тест, обновлена подсказка. 162 unit ожидают подтверждения. 3.12 открыт.

- CI №142 (52572804752, 52b2973) SUCCESS: 161/161 unit, typecheck/build/Deno, 41 E2E passed, 1 cloud skip. WebM VP8/Opus успешно кодируется и декодируется (1.9 с). CI №147 (52573165282, 38d8e18): unit/typecheck/build/Deno прошли, E2E выполняется. Добавлены multipleOf с десятичной арифметикой BigInt и бюджет рекурсивного сравнения enum/const, тест и подсказка. 163 unit ожидают CI; полная совместимость Draft и аудит не завершены. 3.12 открыт.

- CI №147 SUCCESS: 162/162 unit, typecheck/build/Deno, 41 E2E + 1 cloud skip. №151 (52573682262): unit/typecheck/build/Deno прошли, E2E выполняется. Аудит Draft: unevaluatedProperties/Items требуют учёта аннотаций успешных ветвей, $id/$anchor/$dynamicRef — графа ресурсов и динамической области. Ajv 2020 предпочтительнее самостоятельного расширения, но netlify.toml запрещает JS unsafe-eval (wasm-unsafe-eval не разрешает new Function). Не ослаблять глобальную CSP; исследовать отдельный worker с ограниченной CSP и connect-src none, тестировать production headers. Пока сохраняется явно обозначенное подмножество. Добавлен ограниченный разбор JSON с отклонением Infinity и глубины даже при true schema. 164 unit ожидают CI. 3.12 открыт.

- CI №151 SUCCESS: 163 unit, 41 E2E + 1 cloud skip, typecheck/build/Deno. №154 (52574313633) выполняется. Ajv 8.17.1 подключён к schema.worker, синхронная компиляция без loadSchema, ограниченный JSON, прежний таймаут. Выделенный путь schema-engine и CSP только для worker; глобальная CSP неизменна. Требуется проверить фактическое имя bundle, заголовки Netlify (пересечение правил), offline precache и браузерный CSP; не считать интеграцию подтверждённой. 5 новых unit (169 ожидаются), 3.12 открыт.

- CI №154 SUCCESS 164 unit, 41 E2E + 1 cloud skip; №163 168/169, strict mode unknown keyword $anchor. Зарегистрирован $anchor без отключения strictSchema. Preview получает CSP по пути worker и документа; добавлен E2E advanced rules + headers + remote ref. prepare-pwa рекурсивно включает schema-engine, фактическая offline проверка ещё нужна. Netlify headers в реальном deployment не проверены. 3.12 открыт.

- 29.12.2026: CI 52577787733 (29200c9): npm test, typecheck, production build и Deno check успешно; E2E: in_progress. Точное число тестов по итоговому логу не подтверждено. 8c5b4ca — добавлен отдельный PWA E2E: наличие schema-engine в кеше, отключение сети до открытия DevLab, успешная и неуспешная валидация unevaluatedProperties. Новый тест не подтверждён CI. Далее: итоговые логи CI, реальные заголовки Netlify, аудит безопасности Ajv. 3.12 открыт; main не изменять.

- CI №169 (52578272782, dd7cc41): unit/typecheck/build/Deno успешно, E2E выполняется (включая новый offline Ajv). 95178bc — усилен CSP E2E: обязательное наличие CSP документа, проверка блокировки new Function через EvalError, проверка unsafe-eval и connect-src none в заголовке Worker. Новый вариант ожидает CI; фактические заголовки Netlify и аудит остаются открытыми. 3.12 открыт.

- CI №171 (52578598986, 3e55d53) FAILURE: 169/169 unit, typecheck/build/Deno успешно; 30 E2E passed, 13 failed, 1 skip. Offline Ajv passed (1.5 s), bundle schema-engine/schema.worker-BvoHPN5x.js подтверждён. CSP probe через page.evaluate вернул false (CDP может обходить CSP); c2a14da использует Runtime.evaluate с allowUnsafeEvalBlockedByCSP:false. Регрессия FFmpeg/WOFF2 и общего offline E2E: гипотеза блокировки локальных blob fetch политикой connect-src; 95d2a5d и a28f04f добавляют blob: в connect-src Preview/Netlify, не разрешая JS unsafe-eval в документе и не меняя connect-src none Worker Ajv. Причина WOFF2 отдельно не доказана. Исправления ожидают CI; реальные Netlify headers и аудит открыты. 3.12 открыт.

- CI №175 (52603634722, 34326ae): 169/169 unit, typecheck/build/Deno успешно; 39 E2E passed, 4 failed, 1 skip. CSP Ajv, offline Ajv и FFmpeg прошли. Остались WOFF2 (TTF/OTF, preview) и общий offline E2E. 981ebaf — добавлена диагностика browser console/pageerror/requestfailed и явного error-status в fonts matrix; причина WOFF2 пока не доказана, диагностика ожидает CI. Этап 1 восстановления CI открыт; этапы 2 Netlify, 3 расширенные Ajv тесты, 4 аудит DevLab после него. 3.12 открыт.

- WOFF2: исходники itskyedo/woff2-encoder v2.0.0, build/woff2-wasm.js: craftInvokerFunction вызывает newFunc(Function,args1).apply(null,args2); wasm декодируется из встроенного base64, fetch не нужен. Это несовместимо с wasm-unsafe-eval без JS unsafe-eval. 4be7ebc/7c0291d/a836f16 — отдельный font.worker и удаление кодека из общего worker; fd32b4b/fe55ae3 — путь font-engine и CSP script-src self unsafe-eval, connect-src none, worker-src none, object-src none в Preview/Netlify. Глобальная CSP и Ajv не ослаблены. CI №176/177 на момент проверки выполнялись, логи недоступны (404). Исправление требует подтверждения E2E и реальных Netlify headers; 3.12 открыт.

- CI №183 (52627627170, fd4d566) SUCCESS: 169/169 unit, 43 E2E passed, 1 cloud skip; TTF/OTF WOFF2 round trips, общий offline E2E, Ajv CSP/offline и production build подтверждены. Этап 1 восстановления CI завершён на этой ревизии. 4a289b8 — отдельный Font Worker CSP E2E: заголовки, CDP блокировка eval документа, успешная конвертация, отсутствие внешних HTTP(S) запросов в наблюдаемом контексте. 9629e22 — отдельный fresh offline WOFF2 round trip, проверка CSP кешированного worker и сигнатур WOFF2/TTF. Новая цель 169 unit + 45 E2E + 1 skip; новые тесты ожидают CI. Реальная CSP Netlify, расширенные Ajv тесты и аудит DevLab открыты; 3.12 открыт.

- Расширенный аудит Ajv/Font Worker: ee91515/cf4f20c — лимит входного файла 64 MiB до arrayBuffer, усиление WOFF2 header (flavor, count, reserved, lengths); d41c5b5 — 5 негативных Ajv unit (размер, глубина, nonfinite, некорректные схемы, inherited properties, refs/dialect); 2d22d27/b861de43 — 4 font security unit и явные TS imports; 5a199da — восстановление Ajv после ReDoS проверяется повторной валидацией. Цель 178 unit + 45 E2E + 1 skip, новые изменения не подтверждены CI. Остаточные риски: лимит заголовка WOFF2 не гарантирует ограничение WASM heap, Ajv timeout не является лимитом памяти, фактическая блокировка fetch внутри Worker и реальные Netlify CSP не подтверждены; 3.12 открыт.

- 30.12.2026: CI №193 (52744532256, 32864a6) SUCCESS: 178/178 unit, 45 E2E passed, 1 skip; новые негативные Ajv/Font tests, восстановление после ReDoS, Font CSP и offline round trip подтверждены. В логах fonts matrix обнаружен PWA TypeError addEventListener при недоступном navigator.serviceWorker; 6199d30 проверяет наличие самого контейнера, а не только свойства navigator. Новый фикс ожидает CI. Далее фактическая блокировка fetch внутри Worker, реальные Netlify CSP и аудит DevLab; ограничения памяти остаются открыты. 3.12 открыт.

- 30.12.2026: CI №194/195 на момент проверки выполняются; последняя подтверждённая ревизия №193 (178 unit, 45 E2E, 1 skip). 6cf8578 — два негативных CSP E2E для schema-engine/font-engine: тестовый module Worker с CSP фактического production bundle, same-origin и cross-origin fetch, события securitypolicyviolation и отсутствие запросов. Probe не включён в production; проверяет применение политики браузером, не исполняет probe в оригинальном кодеке. Цель 178 unit + 47 E2E + 1 skip; ожидает CI. GitHub deployments API недоступен через текущий connector, URL branch deploy Netlify не подтверждён. Реальные Netlify headers, ресурсы и итоговый аудит открыты; 3.12 открыт.

- CI №194 (52745099051, 6199d30) SUCCESS: 178 unit, 45 E2E, 1 skip; PWA warning addEventListener сохранился. c6d3511 — дополнительная проверка результата register/getRegistration в restricted context, ожидает CI. №195–197 выполняются; CSP probes не подтверждены. 76e0a8b — тесты лимита 100000 JSON nodes и корректной ограниченной рекурсии; c0c68d9 — E2E циклического $ref и восстановления. Цель 180 unit + 48 E2E + 1 skip. Ресурсный аудит: Ajv ограничивает вход/глубину/узлы и время, Font ограничивает вход/объявленный SFNT размер и inactivity timeout 180s; строгий heap limit отсутствует, таймаут не предотвращает OOM, WASM header не гарантирует реальный объём выделения. Измерения heap и реальные Netlify headers не подтверждены; 3.12 открыт.

- Итоговый статический аудит DevLab, 30.12.2026: CI №201 (52745758048, f1dea4d) SUCCESS: 180 unit, 48 E2E, 1 cloud skip; №197–201 success. CSP probes обоих engine, cyclic ref/recovery и node budget прошли; PWA warning в проверенном логе №201 отсутствует. Проверены DevLab.vue, RegexTester, CronBuilder, OpenApiViewer, FakeDataGenerator, dev-tools, data-converter, json-diff и регрессионные тесты. Остаточный backlog (приоритеты предложены по результатам аудита):
  - P1: реальные Netlify CSP для документа и обоих worker, включая пересечение wildcard headers и offline cache; нужен URL deployment ветки. Preview probes не заменяют эту проверку.
  - P1: ограничить размер/глубину/узлы и выход для pretty/minify/yaml/json/base64/JWT/hash и JSON Diff; сейчас ряд операций выполняется синхронно на UI thread без общего лимита, diff может создавать неограниченный список DOM элементов. Добавить негативные тесты, проверить отзывчивость.
  - P1: измерить ресурсы Ajv/Font на контролируемых входах; строгий heap limit отсутствует, не заявлять гарантию защиты от OOM. Проверить зависимые пакеты по актуальному advisory audit.
  - P2: schemaInWorker не обрабатывает messageerror и не очищает worker/timer при синхронном postMessage throw; добавить единый cleanup и тест отмены при редактировании/уходе.
  - P2: расширить E2E для всех 20 операций, copy/download, invalid inputs, отмены и offline; существующий мобильный URL test не покрывает все layouts. Проверить клавиатуру, accessibility, Chromium/Firefox/WebKit и реальные мобильные устройства; визуальный аудит не выполнен.
  - P2: XML recursion до общего inspect, большие результаты CSV/YAML/OpenAPI/Fake Data; проверить лимиты до выделения/рендера и тесты производительности. CSV formula injection предупреждение существует, безопасный экспорт как опция требует решения.
  - P3: уточнить подсказку schema vs validate (Ajv Worker только validate), документировать format disabled, ограничения XML/CSV, JWT без проверки подписи, OpenAPI basic validation. Проверить согласованность legacy validateJson и Ajv UI, не заявлять полное соответствие Draft 2020-12 без conformance suite.
  - 3.12 остаётся открытым: статический аудит завершён, браузерная/визуальная проверка и измерения не завершены. main/DocLab не изменялись.

- P1.2/P1.3: 555933a — лимит 500000 символов для runDevTool, bounded JSON, выход 5000000 символов (проверяется после формирования, не heap limit); 54f8126 — bounded JSON Diff и отказ при >1000 различий; 142c919 — 3 unit-теста границ. Цель 183 unit + 48 E2E + 1 skip. CI новых изменений ожидается. Netlify URL не установлен; измерения ресурсов, advisory audit, YAML expanded output и остальные P1/P2/P3 открыты. 3.12 открыт.

- P1 resource/dependency audit: №202–206 на момент проверки выполняются, №201 остаётся подтверждённым (180 unit, 48 E2E, 1 skip). 3c04b00 — отдельный Dependency security audit, npm audit JSON artifact, high/critical threshold, без автоматического обновления пакетов. 80200cc/e0fb7c3 — baseline Ajv (50000 элементов, 10 итераций) и TTF→WOFF2→TTF в отдельных Node процессах, 256 MiB V8 old-space, 60s timeout, elapsed/heap/external/arrayBuffers/peak RSS. Это измерение Node, не браузерного Worker; V8 old-space не ограничивает WASM/RSS. Результаты CI и advisories ожидаются; реальные Netlify CSP, browser memory, P2/P3 открыты. 3.12 открыт.

- P1: Verify №202–209 SUCCESS, №209 (52747087579) 183 unit + 48 E2E + 1 skip; №210 выполняется. Node resource baseline №209: Ajv 150001 chars/10 iterations, 196 ms, heap 4820576→16890056 B, peak RSS 102396 KiB; font 759720→258776→759644 B, 2421 ms, heap 4820576→10299048 B, external 87384364 B, peak RSS 164844 KiB. Не browser heap. Dependency audit №4 (52747106540) FAIL: 8 packages (5 moderate, 3 high), GHSA-2g4f-4pwh-qvx6 Ajv, css-what/domutils/css-select/SVGO, minimatch/language-core/vue-tsc. 75e40ef — адресные версии из npm audit: Ajv 8.21.0, SVGO 4.1.0, vue-tsc 3.4.5 (major, требуется typecheck). Без audit fix --force. Повторный audit/build/E2E ожидается; отсутствие уязвимостей не подтверждено. Browser memory, Netlify, P2/P3 открыты; 3.12 открыт.

- P1: Verify №210 SUCCESS 183 unit/48 E2E/1 skip; №211–212 выполняются. Audit №6 FAIL 4 packages (2 moderate, 2 high), Ajv/minimatch/vue-tsc chain отсутствует в новом отчёте; остаётся SVGO/css-select/css-what/domutils. 2c6107e — SVGO 3.0.3 по рекомендации повторного npm audit, downgrade требует проверки SVG regression/build. 13ec280 — E2E реальных production worker, controlled Ajv/WOFF2, elapsed и performance.memory если доступно; не измеряет WASM/peak RSS, null допустим, результат ожидается. Цель 183 unit/50 E2E/1 skip. Netlify и P2/P3 открыты, 3.12 открыт.

- P1: Verify №213–215 FAIL at typecheck TS2307 svgo/browser after downgrade 3.0.3; №215 183 unit pass, Node baseline Ajv 307ms/104792 KiB peak RSS, font 3342ms/166908 KiB; browser E2E not reached. Audit №9 FAIL 4 packages (1 moderate, 3 high), same selector chain, recommends 3.3.5 but downgrade breaks browser export. f0a04ec — restore SVGO 4.1.0 and scoped npm overrides css-select >6.0.0 <8, css-what >8.0.0 <10, domutils >4.0.2 <6 based on reported affected ranges; experimental, registry availability/API compatibility/audit must be confirmed. No suppression of security gate. Browser memory tests pending; 3.12 open.

- P1: Dependency security audit №11 (52748334176) SUCCESS, npm audit found 0 vulnerabilities после восстановления SVGO 4.1.0 и scoped overrides f0a04ec. Динамика 8→4→4→0; security gate сохранён. Verify №216–217 на момент проверки выполняются; совместимость SVG, typecheck, production build и 50 E2E (включая browser resource probes) ещё не подтверждены. Реальные Netlify CSP и P2/P3 открыты; 3.12 открыт.

- P1 (30.12.2026): Verify №216 и №217 SUCCESS после SVGO 4.1.0 + overrides. №217 (52748334235): 183/183 unit, 50 E2E passed, 1 cloud skip, typecheck/build/Deno; Node Ajv 295 ms / 103496 KiB peak RSS, WOFF2 roundtrip 3377 ms / 165696 KiB. Старые browser probes: Ajv 38 ms, WOFF2 3581 ms, оба success, но before/after = null (Worker performance.memory недоступен), поэтому измерение памяти не подтверждено. Audit №12 (52748439542) SUCCESS, found 0 vulnerabilities; artifact 18240645182; №13 также success. fc544ed — браузерный probe использует фактический dist-e2e, настоящий postMessage, десять проверок Ajv (50000 элементов), TTF→WOFF2→TTF с проверкой сигнатур, Linux RSS всех Chromium renderer процессов через CDP и /proc с интервалом 50 ms. RSS не индивидуальный heap Worker и не строгий peak/limit; вне Linux метрика недоступна. Verify №219 (52748912238) ожидается.
- P1: YAML→JSON в DevLab: предварительный бюджет развёрнутого JSON (5 млн символов, 100000 посещений, глубина 100), обнаружение циклических alias; сохраняются обычные ссылки и maxAliasCount. Добавлены 3 unit-теста (цель 186 unit), CI ещё не подтверждён. Это не жёсткий лимит памяти/времени самого YAML parser; проверка отзывчивости и преобразований data-converter остаётся в backlog. Реальный URL Netlify и browser RSS результаты пока не подтверждены; P2/P3 остаются открытыми, 3.12 не закрывать.

- P1 browser resource measurement: Verify №219 (52748912238, fc544ed) SUCCESS: job log 183 unit, 50 E2E passed, 1 cloud skip; обе новые resource probes прошли. Chromium/Linux, renderer RSS aggregate, 50 ms sampling: Ajv 10×50000 items, 568 ms, before 161404 KiB, peak sample 175744 KiB, after 173396 KiB, 12 samples; WOFF2 roundtrip 759720→258776→759644 bytes, 3753 ms, before 161944 KiB, peak sample 246424 KiB, after 198500 KiB, 74 samples. Это измерение общего renderer RSS, не heap Worker, не гарантированный peak и не доказательство отсутствия утечек/OOM. Audit №14 (52749211079, dddfe32) SUCCESS, found 0 vulnerabilities, artifact 18240925071. Verify №220 (52749211046): npm test прошёл, итоговый log и браузерный регрессионный прогон ещё ожидаются. Реальный Netlify branch deploy URL не найден в README, metadata и commit statuses; нужен URL для проверки production CSP. Остались проверка отзывчивости тяжёлых UI операций, P2/P3; 3.12 открыт.

- Завершение текущего цикла стабилизации DevLab по согласованию с владельцем: Verify №221 (52749618198, d117761) SUCCESS, 186/186 unit, 50 E2E, 1 skip; Dependency audit №15 (52749618017) SUCCESS, 0 vulnerabilities. Блокирующих регрессий в этих прогонах нет. Переход к DocLab разрешён; 3.6 и 3.12 остаются открытыми до полной приёмки. Остаточный backlog: P1 — фактическая CSP Netlify (нужен URL, обязательная проверка перед релизом), отзывчивость тяжёлых операций и ресурсные риски; P2 — cleanup schema Worker, XML/CSV/OpenAPI/Fake Data budgets, расширенное E2E/offline/accessibility/cross-browser; P3 — подсказки, ограничения форматов и согласованность валидаторов. Некритичные улучшения перенесены на общую стабилизацию; безопасность и ресурсные риски не считаются устранёнными автоматически. Main не изменять.

- DocLab 4.1: статический аудит существующего PDF. pdf-lib 1.17.1 загружается динамически в other.worker.ts; merge и range копируют страницы, общий результат PDF; range применяется к каждому входу, end=0 означает конец. UI ограничивает файл 60 МиБ, пакет 150 МиБ; общий Worker поддерживает отмену и inactivity timeout 180 с. E2E filelab.spec.ts проверяет merge 2+2 страницы и извлечение одной страницы; подтверждено успешным Verify №221. Отдельного DocLab и PDF core пока нет. Пробелы: нет отдельного split, произвольного выбора страниц, page count/output budgets внутри Worker, явной политики для encrypted/malformed PDF, тестов порядка/содержимого страниц и ошибок. Копирование страниц не гарантирует сохранение всех document-level metadata, forms, outlines или signatures. 4.2: выделить PDF core, сохранить merge/range, добавить split с ZIP и тесты, проверить ограничения и сообщения. OCR/redaction/optimization требуют отдельных исследований; не обещать сохранение подписи или безопасную редакцию без проверки. 4.1 — статический аудит завершён, 4.2 открыт.

- DocLab 4.2: 6e27856 PDF core, 74d3297/19d59ce/687f217/35b75ed/131129e/39ca4fc интеграция Worker, options, presets и UI; ea8c286 unit (4), bf95ccf E2E (1). Merge/range сохранены, select принимает 3,1,5-7 в заданном порядке без повторов, split выдаёт ZIP отдельных PDF. Лимиты: 60 МиБ файл, 150 МиБ вход/выход, 2000 исходных страниц, 300 split, 10000 символов selection. Проверки после parse/save не являются heap limit; encrypted/malformed отклоняются, формы/подписи не гарантируются. Цель 190 unit + 51 E2E + 1 skip; 4.2 не закрывать до подтверждения CI. 4.3 далее: перестановка, поворот и удаление страниц, с тестами порядка и углов. Main не изменять.

- DocLab 4.2: Verify №229–232 FAIL, №232 (52751800627) unit без ошибок, typecheck TS1127 из-за экранированных кавычек Vue template. Audit №23–26 SUCCESS. 762c09e исправляет шаблон; 4.2 остаётся открыт до полного успешного CI.
- DocLab 4.3: d7542d2 PDF core rotation/delete, b883093/3f2e44b/b9ec375/75330cb options/defaults/presets/UI. Перестановка через упорядоченный select из 4.2; поворот выбранных или всех страниц на 90/180/270 относительно текущего угла; удаление выбранных с запретом пустого результата. 217942b два unit, 3e9f14c один E2E. Текстовый выбор, без визуальных миниатюр и drag-and-drop. Цель 192 unit, 52 E2E, 1 skip; 4.3 открыт до CI. Main не изменять.

- Verify №241 (52752437983) SUCCESS: 192 unit, 52 E2E, 1 cloud skip; audit №35 (52752437944) SUCCESS, 0 vulnerabilities. 4.2/4.3 закрыты в реализованном объёме (текстовый выбор страниц). Далее 4.4.

- DocLab 4.4: c82be10 core, 846186e/bf6c864/9cd57ac options, 545a254 UI, 8e24b95 unit (2), e82d23c E2E (1). Нумерация по позиции страницы в общем результате, стартовый номер, три позиции, цвет/размер; водяной знак по центру, угол, прозрачность, цвет/размер, выбор страниц или все. Helvetica: печатный ASCII, кириллица и пользовательские шрифты не реализованы; расположение в координатах CropBox, визуальная проверка повернутых страниц остаётся. Не является безопасной редакцией. Цель 194 unit, 53 E2E, 1 skip; 4.4 открыт до CI и проверки ограничений. Main не изменять.

- DocLab 4.4: Verify №250 (52757466357) SUCCESS, 194 unit, 53 E2E, 1 skip; audit №44 (52757466339) SUCCESS, 0 vulnerabilities. d572c1e — преобразование визуальных координат CropBox для 0/90/180/270 и компенсация угла надписи. Требуются тесты геометрии и CI нового коммита. Кириллица и 4.5 ещё не реализованы; 4.4 открыт. Main не изменять.

## Ограничения

OCR, безопасная редакция PDF, PlantUML и WebRTC между сетями требуют проверки технической осуществимости. Не обещать бесплатный TURN или гарантированную доставку без проверки. Не отмечать заглушки как выполненные задачи.

- DocLab 4.4, продолжение 30.12.2026 (ветка `feature/filelab-platform-v3`): 3c975ee/3bb48d2/0164c89/8014710/779088d — загрузка двух локальных подмножеств Roboto (Latin + Cyrillic) через Vite `?url`, раздельный путь чтения для Node и браузера; смешанный текст формируется последовательными фрагментами с сохранением ширины и угла. a626091/92232a3/906c127 — вынесено преобразование координат CropBox и тесты 0/90/180/270, добавлен тест водяного знака `Документ PDF 2026`; b890986 — браузерный E2E смешанного текста; f6beefe — PWA тест после отключения сети. Изменения закоммичены, но **не проверены успешным CI**: Verify и Dependency audit последних коммитов на момент проверки в очереди. В среде исполнения нет доступного npm/репозитория, Git clone блокируется DNS, локально npm test/typecheck/build/E2E не запускались. 4.4 **остаётся открытым**. После успешного Verify (unit + typecheck + build + E2E, включая PWA) и audit нужно проверить визуально 4 поворота и размещение на узких страницах, зафиксировать ограничения Unicode и только затем закрыть 4.4. 4.5 не начинать до этой проверки. К следующему шагу: дождаться результата CI и исправить возможные падения; затем 4.5 — импорт JPG/PNG/WebP в PDF и рендер PDF в PNG/JPEG с лимитами DPI/размера, локальным движком и офлайн/E2E тестами. `main` не изменялась.

- 4.5 (частично): 8bafc24–c2a61c7 — добавлены изображения → PDF (JPG/PNG/WebP), Worker, настройки и приём файлов. PDF → изображения и 4.6 остаются открытыми. По согласованию проверки отложены до реализации функциональности; 4.4 не считается проверенным.
