# MAKSTER AI OFFICE 7.0 — Production foundation

7.0 расширяет существующий Office 6.2. Код MAKSTER Pro, Dream Planner, Module Studio и VYTA не импортируется и не изменяется. Отдельная Creative Studio остаётся производственным модулем; текущий Canvas-инструмент — минимальный локальный подготовительный инструмент Office.

## Единый процесс

Существующий каталог Drive → Canvas JPEG / существующий Photo Factory / готовое видео Drive → сохранённый материал → внутренняя очередь → Media Ready → QA → Owner Approval → Ready to Publish → Scheduled. Исполнитель реальной публикации отсутствует в HTTP API и выключен. PUBLISHING/PUBLISHED/FAILED/RETRY/PARTIALLY_PUBLISHED и независимые попытки сетей проверяются только подставным транспортом в тестах.

Основные записи содержат MAKSTER brand/scope, stable ID, исходные Drive photo/file IDs, неизменяемые снимки текста и порядка слайдов, source draft ID, cover asset ID, per-network status/attempts/externalId/url/lastError, расписание UTC + Europe/Prague и отдельное внутреннее согласование материала. Последнее не даёт разрешения публиковать из Office. Действующий ChatGPT + Metricool — единственный текущий публикатор; cron/worker публикаций Office не запускаются.

Материалы: PHOTO, CAROUSEL, REEL, STORY, VIDEO, TEXT. PHOTO/CAROUSEL используют существующий Photo Factory. Остальные получают ручные тексты; видеоформаты ссылаются только на MP4 из проверенного inventory Drive. TEXT-only разрешён Facebook; Instagram требует медиа. Метаданные MP4 не доказывают качество, длительность, формат или доступность для Meta; это проверяет Media QA.

Повтор одинакового контента/порядка/сетей не создаёт вторую очередь, даже с новым клиентским ключом. Каждый клиентский ключ фиксируется отдельно и отвергает изменённый payload. Опубликованная сеть никогда не исполняется повторно. После однозначного отказа допускается повтор только отказавшей сети; неопределённый timeout требует сверки внешнего состояния и не повторяется автоматически. CAS reservation сохраняется до запроса. Реальный внешний transport сейчас всегда запрещён.

## Photo / Carousel

Canvas без сторонних библиотек: crop anchor, brightness/contrast, текстовая обложка, wordmark MAKSTER ATELIER, JPEG в 1:1 (1080²), 4:5 (1080×1350), 9:16 (1080×1920), 16:9 (1920×1080). Это программная обработка, не AI-enhancement. Не выполняет super-resolution, перспективу, удаление предметов или изменение конструкции. Для CONCEPT сохраняется DESIGN_CONCEPT; реальные фотографии получают PROGRAMMATIC_EDIT, aiUsed=false.

Исходный файл остаётся в Drive. Для браузерной обработки используется CORS-доступный файл каталога. Если источник запрещает Canvas CORS, интерфейс предлагает выбрать скачанный оригинал на устройстве; sharing не меняется. Файл до 15 МБ / 40 Мп; JPEG результата до 750 КБ, размеры проверяются сервером. Временный QA-лимит — 12 сохранённых обработок. Перед сохранением владелец подтверждает соответствие выбранному источнику.

Производные JPEG хранятся приватно в изолированном checkpoint 7.0; /state отдаёт только метаданные, изображение доступно через отдельный защищённый media endpoint. В base64 не копируется вся библиотека: только явно сохранённые результаты. Это ограниченный QA-store. Массовое production-использование требует переноса производных в приватный Supabase Storage с owner authorization, квотами и миграцией ссылок; таблица/ключи сейчас не менялись.

Карусель сохраняет порядок исходных фото; обложка должна соответствовать первому фото и заменяет его в подготовленном представлении. Экспорт JPEG работает; публичная выдача Meta ещё не реализована. Черновики не отправляются автоматически.

## Motion / Video

Выбран минимальный стек на сейчас: Canvas для изображений. Следующий renderer — отдельный FFmpeg worker вне Vercel functions/Edge. Контракт Brief: brand, source IDs, 9:16/1080×1920/30fps, 20–40 секунд, CS script/subtitles, approved audio reference, wordmark/outro, permitted transformations, cost cap, idempotency key. Output: private asset ID/hash, ffprobe duration/dimensions/fps/audio/subtitle QA, source provenance, human approval и truthful blocked reason.

Существующий Creative Brief используется повторно. Сначала zoom/pan, transitions, text/SVG overlays; parallax требует проверки правдоподобности. Чешская естественная озвучка — отдельный явно разрешённый ресурс; eSpeak не используется как финальный голос. Remotion, Blender, генеративное видео и новые подписки сейчас не устанавливаются. Нет утверждения, что MP4 production уже работает в Office.

## Social adapters

Модульные контракты для 8 каналов. Instagram/Facebook — первый этап Meta; все текущие статусы NOT_CONNECTED, account type/token/permissions/auth verification неизвестны. Два login flows Instagram имеют разные permissions, их нельзя смешивать. MetaAdapter в 7.0 описывает выбранный Instagram Login вариант и Page API contract; реальные OAuth, app review, refresh/revoke и webhooks ещё не подключены. Никакая Meta App не создавалась.

Медиа не открываются публично ради подключения. Будущая доставка требует отдельного контролируемого URL с коротким сроком либо поддерживаемой платформой загрузки, без раскрытия исходного Drive. Перед реальным запуском проверять текущую версию API, formats/account eligibility, rate limits, permissions и внешние publishing slots, затем отдельно согласовать передачу полномочий от текущей автоматизации. Не запускать второй scheduler.

Источники: https://developers.facebook.com/documentation/instagram-platform/content-publishing и https://developers.facebook.com/documentation/pages-api/posts (проверены 18.12.2026).

## AI / расходы

12 исходных ролей сохранены с MOCK-статусом. 10 целевых операционных ролей отображаются как контракты NOT_CONNECTED, со связью на существующие роли. Ручной Canvas и реальная очередь обозначены отдельно от AI. Подставной результат не сохраняется в remote под видом LIVE.

Responses adapter 6.2 сохранён, paid execution=false, /ai/run отсутствует, ключ только server-side. Будущее включение требует отдельно подтверждённого лимита, актуального тарифа/модели, owner cost approval, freeze context/hash, token/usage accounting, reservation-before-request и запрета повторов при неопределённом исходе. Подписки ChatGPT/Claude не дают бесплатные внешние API.

Рекламные расходы и инфраструктурный billing без источника — NOT_AVAILABLE. Новые подписки не подключены; AI/реклама не вызывались. Коммерческий тариф Vercel требует отдельной проверки: Hobby не подходит для коммерческого production, действующий план connector не показывает. Не менять тариф автоматически.

## Mobile / безопасность

5 нижних пунктов: Главная, План, Студия, Публикации, Ещё. Существующие разделы доступны через Ещё и desktop sidebar. Тёмная тема, 48px controls, visible focus, 16–17px формы, безопасные границы модальных окон, safe-area padding. PWA manifest/icons и network-only service worker: приватные API/картинки/учётные данные не кэшируются для offline. Установка/клавиатура физического Android — Owner QA.

Responsive QA harness отображает тот же Office в same-origin iframe с точными CSS-ширинами, без отдельной демонстрационной реализации. Поэтому preview допускает только SAMEORIGIN framing; внешние origins запрещены CSP. Vercel Authentication защищает harness так же, как Office.

Перед production: owner RBAC, нормализованное хранилище/transactional queue, private object storage, проверенный billing/квоты, backup/restore, отдельный release pipeline root, реальный Android QA и owner approval. Сейчас это работающий ограниченный foundation preview, не автономный production-маркетолог.
