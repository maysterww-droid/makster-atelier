# MAKSTER AI OFFICE 7.3.1 — Meta Connection & Automation

Дата: 19.12.2026, Europe/Prague. Модель/исполнитель: Codex.

## Основной результат

Продолжена версия 7.3 с базы `0ada61b85528aaa827634d1b18e5fc8974a2e305`, в существующей ветке `feature/makster-ai-office-7-0-foundation`. Рабочий commit реализации: `b31374a57620143c6b1ab916dcb9243df3bbf484`; последующий commit отчёта содержит финальные уточнения статуса Cron и времени Праги.

Защищённый preview:
https://makster-atelier-git-feature-makster-ai-office-7-ce2a84-makster.vercel.app/

**Реальный аккаунт Meta ещё не подключён.** Теперь серверный OAuth/callback, приватное хранилище, Graph read-transport и signed-media работают как реализованные компоненты; пустой App ID/Secret блокирует начало входа. Приложение Meta владельца не удалось проверить: публичный My Apps в доступной сессии показал Page Not Found и Login. Создание приложения, изменение его настроек и авторизация требуют действия/подтверждения владельца. Отсутствие приложения не предполагается.

Полная инструкция: [MAKSTER_META_ANDROID_CONNECT_7_3_1_RU.md](./MAKSTER_META_ANDROID_CONNECT_7_3_1_RU.md).

## Реализовано

### OAuth и авторизация

- Vercel gateway подключён к отдельной staging Edge Function `makster-office-qa731`; прежний Agent Bridge `makster-office-qa70` сохранён.
- `server/meta-session.mjs`: официальный вход запускается только POST с того же стабильного preview. В браузере сохраняется подписанная `Secure; HttpOnly; SameSite=Lax` cookie, срок 20 минут. В базу передаётся её SHA-256, не cookie и не bearer-токен.
- Callback `/api/v1/smm/meta/auth/callback` проверяет сессию; одноразовый OAuth state атомарно потребляется в БД, срок 10 минут. Повторный state запрещён. После успеха code удаляется из URL редиректом.
- Серверный транспорт реализует обмен code, продление исходного user token, debug_token, проверку app_id, срока token/data access, granted permissions, Page tasks, связанного Instagram и текущей publishing quota. Повторная авторизация запускает новый OAuth.
- Сохраняется только Page `1237118069479016` и Instagram username `maksteratelier`. Другие страницы не записываются в grant. Нужен Page task для создания контента. Advertising scopes не запрашиваются.
- Реально выданные scopes сохраняются для просмотра, а не подменяются списком ожидаемых. Публикационные права проверяются отдельно. Само наличие consent-ответа не доказывает готовности всех форматов.
- Отзыв удаляет локальный Office grant даже при сетевой ошибке Meta; подтверждение удалённого отзыва показывается отдельно. Не следует использовать App, общее с VYTA, Metricool или другими продуктами.
- Доступ к UI по-прежнему определяется существующей Vercel-командой; отдельная новая система персональных ролей не вводилась. Cookie связывает OAuth с инициировавшим защищённым браузером, а не заменяет Vercel-аутентификацию.

### Приватное хранение

Создана отдельная неэкспонируемая схема `makster_office_private`:
`oauth_states`, `meta_connection` (только ссылка на Vault и безопасные метаданные), `publish_leases`, `worker_runs`, `deletion_receipts`.

Новые таблицы не копируют медиатеку или контент; это недостающие данные авторизации, lease и dry-run. Секреты шифруются существующим Supabase Vault; основной content checkpoint не содержит токенов. RLS включён. PUBLIC/anon/authenticated не имеют доступа к схеме/таблицам и закрытому RPC. Единственный RPC `makster_office_meta_private` доступен service_role; SECURITY DEFINER имеет фиксированный search_path и только перечисленные операции, без произвольного SQL.

Ротация grant сохраняет новый Vault secret и удаляет старый только для Office. Существующий чужой secret `oe_internal_trigger` не изменялся. Rollback-тест доказал Vault roundtrip без сохранения тестового grant. На завершение реальных grants в таблице: **0**.

### Privacy и data deletion

Отдельная Edge Function `makster-office-meta-public` публикует только:
- `/privacy`;
- `/deletion-instructions`;
- `/data-deletion`;
- `/deauthorize`;
- `/deletion-status?code=<confirmation>`.

GET privacy/instructions проверены: HTTP 200. Эти публичные тексты не раскрывают медиа или базу. Deletion/deauthorization принимают только подписанный Meta signed_request с HMAC-SHA256, проверкой алгоритма, issued_at и соответствия текущему владельцу grant. Без App Secret запрос блокируется. Confirmation URL содержит случайный ID и показывает только состояние удаления. Авторизационный grant удаляется; оригиналы фотографий и история контента не удаляются как часть отключения.

### Выделенный worker

Реально установлен собственный SQL Cron `makster-office-731-dry-run`, окончательное расписание `*/10 * * * *`, active=true. Он не зависит от открытого браузера. Для проверки временно включался минутный интервал; после успешного автоматического запуска возвращён интервал 10 минут.

Проверен автоматический запуск Cron со статусом `succeeded` и записью в `worker_runs`, включая запуск 19.12.2026 15:17 UTC / 16:17 Прага. Во всех dry-run записях `externalCalls=0`, `publishingEnabled=false`. В UI проверены остановка и возобновление именно этого задания; финальное состояние — активно, каждые 10 минут. Существующий `oe-manual-bounded-runner`, active=true, каждые 10 секунд, не менялся.

Минимальный стек: Cron вызывает SQL без Edge HTTP и pg_net — это исключает передачу привилегированного ключа в HTTP queue и сокращает вызовы инфраструктуры. pg_net установлен, но для dry-run не нужен.

Worker читает только scoped checkpoint MAKSTER, проверяет наступившее UTC-время, формат/сеть, актуальную согласованную версию, отсутствие test/archive, отменённый/опубликованный канал и nextAttemptAt. Глобальный advisory lock защищает запуск; уникальный lease job+network и run_id защищают отдельный канал. Промежуточные upload/container ID и фаза могут сохраняться в `publish_leases.intermediate`; секреты туда запрещены. Просроченный незавершённый claim требует reconciliation, а не слепого повтора.

**Граница:** SQL worker сейчас только проверяет и журналирует; он не создаёт Meta container и не отправляет HTTP. Реальный dispatch, возобновление загрузки против Meta и окончательная атомарная перепроверка перед публичной отправкой остаются выключенным следующим этапом после авторизации и отдельного разрешения. Полноценная LIVE-автоматизация не заявляется. В рабочей очереди Meta пока 0 jobs: владелец ещё не утвердил комплекты; утверждение не подделывалось для теста.

### Медиа

`ProductionStorage.sign()` использует штатный Supabase Storage API с TTL 60–600 секунд. Подписывается один существующий scoped path; bucket/Drive не публикуются. Рабочий `/connection/delivery` требует текущую Owner Approved версию и блокирует test/archive/старую версию.

Настоящая проверка на preview: создана ссылка на **сохранённый изолированный QA-файл**, срок 60 секунд, файл прочитан сервером и его SHA-256 совпал с записью. В ответ браузеру возвращён только PASS/размер/тип/TTL, не подписанный URL. Вызовов Meta — 0. Рабочие материалы без согласования не подписывались. Это проверка транспорта Storage, не доказательство, что Meta уже скачала файл.

Ограничения сохранены: текущий frontend/import — файл 2 MB, пакет 2,6 MB, bucket — файл 3 000 000 bytes. Существующие четыре MP4 укладываются. Крупные новые видео требуют resumable/chunked upload и отдельной проверки квот; ограничение не обходилось открытием Google Drive. URL на 10 минут в будущем должен выпускаться непосредственно перед загрузкой; если обработка Meta затянется, нужна адресная повторная выдача с сохранением container ID.

## Реальные аккаунты и форматы

Read-only Metricool подтвердил Brand 8158823, Europe/Prague, Facebook ID 1237118069479016 и Instagram maksteratelier. На 21.12.2026–01.01.2027 список scheduled posts в текущем ответе пуст. Опубликованная история в Office остаётся прежним снимком, не новой LIVE-синхронизацией. Опубликованные материалы заново через Graph не читались: авторизации Office нет.

| Проверка через Meta | Фактический результат |
|---|---|
| Instagram account_type | NOT VERIFIED — нет авторизации |
| Связанная Page | NOT VERIFIED через Meta; ID подтверждён только настройкой Metricool |
| Реально выданные scopes Office | Нет подтверждённых; grant отсутствует |
| Token/data access expiry | NOT AVAILABLE |
| Publishing quota | NOT AVAILABLE |
| App Review/Business Verification | Не проверены в приложении владельца |

| Формат | Потенциальная поддержка / состояние Office |
|---|---|
| Instagram JPEG | Адаптер подготовлен; реальный доступ не проверен |
| Instagram карусель | Подготовлен консервативный маршрут 2–10 JPEG; LIVE OFF |
| Facebook фото / multi-photo | Подготовлены отдельные Page-маршруты; LIVE OFF |
| Instagram Reel | Подготовлен container/status/publish; LIVE OFF |
| Facebook Reel | Подготовлен start/upload/status/finish; настоящий upload ещё не испытан |
| Instagram Stories | Нужен Business для выбранного Facebook Login; тип аккаунта не подтверждён |
| Facebook фото-Stories | BLOCKED до актуальной первичной проверки endpoint |
| Facebook видео-Stories | Не реализовано; не подменяется Reel |

Рекламные разрешения автоматически не запрашиваются. Если конфигурация Meta требует дополнительные business/ads scopes, фиксируется отдельный блокер; согласие на базовый OAuth их не разрешает.

## Переход с Metricool

Чтение расписания не меняет ни одной публикации. Пустой ответ сегодня не гарантирует, что автоматизации завтра не заполнят слоты. До переключения остаётся один действующий publisher: прежний ChatGPT + Metricool. Office publishing OFF.

После реальной авторизации: сверить актуальные внешние ID/UUID, published URLs, канал/формат/дату; выбрать точный cutover-диапазон; получить решение владельца; только затем передать полномочия для выбранных каналов и диапазона. Не отключать весь Metricool и не запускать Office параллельно на тех же слотах. Внутренний semantic key сам по себе не предотвращает публикацию другой внешней системой — нужна сверка и явная передача authority.

## Расходы

Новые подписки/покупки/платные AI/реклама/генерация: 0. Дополнительные ресурсы, тарифы, расширения и платные проекты не создавались. Используются существующие Vault/Cron/Storage в Makster-Staging.

Наблюдаемый размер БД — около 167,5 MB, bucket ранее — 16,66 MB. Это объём всего существующего проекта/QA bucket, не доказательство свободного или бесплатного тарифа. Учитывать рост Cron run history, private worker_runs, egress signed media и текущие квоты. SQL dry-run раз в 10 минут — около 4320 запусков за 30 дней; каждый ограничен 50 jobs, без сети. Счёт инфраструктуры и тариф организации недоступны: не объявляем их нулевыми. Публичные лимиты Supabase Free не равны подтверждённому плану этого аккаунта.

## Проверки и сохранность

141 автоматический тест PASS, сборка PASS, diff-check PASS. Новые тесты покрывают cookie/state, callback redirect, фильтрацию аккаунтов, запрет рекламных запросов, vault scope, подпись медиа после согласования, TTL, HMAC deletion, отсутствие публичного доступа, истечение, отсутствие глобального Buffer в Deno и исключение секретов из ошибок.

SQL-тесты с ROLLBACK: одноразовый state, конкурирующий lease (один захват), stage ID, Vault roundtrip. RLS и отсутствие anon/authenticated EXECUTE проверены отдельно. Живой anonymous `/connection/status` отвечает 401. Во время QA исправлены отсутствие default DRY_RUN в таблице runs и явный импорт Buffer для Edge; повторные проверки успешны.

Живой браузер: версия 7.3.1, отсутствующий App Secret корректно блокирует начало OAuth, signed-media QA PASS, pause/resume собственного Cron, ручной server-side dry-run. Полный OAuth с Meta, удалённый отзыв, фактические scopes и настоящий Meta download остаются **непроверенными внешними этапами**, потому что реального приложения/авторизации нет.

116 фотографий, 7 черновиков, 10 рабочих комплектов и 34 файла сохранены, новая генерация/импорт не выполнялись. Agent Bridge и его права сохранены. Production, VYTA, MAKSTER Pro, Dream Planner, Meta-настройки и SMM-автоматизации не менялись. Публикаций из Office — 0.

## Действие владельца

Предоставить публичные название/App ID выделенного существующего приложения MAKSTER либо подтвердить создание нового. Секреты — только через защищённый серверный интерфейс по отдельной инструкции, не через чат. После этого выполнить OAuth на Android и проверить реальные права без отправки контента.

Разрешение на одну тестовую публикацию будет запрошено отдельно после успешной авторизации, с указанием конкретного материала, версии и канала. До этого публикации, реклама и платные AI API OFF.

STOP FOR OWNER QA.

## Официальные источники

- https://developers.facebook.com/documentation/facebook-login/guides/advanced/manual-flow
- https://developers.facebook.com/docs/reference/login/signed-request/
- https://www.postman.com/meta/instagram/documentation/6yqw8pt/instagram-api
- https://www.postman.com/meta/facebook/documentation/r56bjfd/facebook-api
- https://supabase.com/docs/guides/database/vault
- https://supabase.com/docs/guides/functions/schedule-functions
- https://supabase.com/docs/guides/database/extensions/pg_net
- https://supabase.com/docs/guides/cron
- https://supabase.com/pricing

Актуальный мастер создания приложения не удалось проверить в аккаунте владельца; инструкция не объявляет непроверенные названия экранов гарантированными.
