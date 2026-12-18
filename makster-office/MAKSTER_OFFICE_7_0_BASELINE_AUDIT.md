# MAKSTER AI OFFICE 7.0 — BASELINE AUDIT

Проверено 18.12.2026. Найдена актуальная маркетинговая версия 6.2: `feature/makster-office-6-2-workflow`, commit `4444cb826c878a8d323285077995774ae455af8a`. Список веток и последние Vercel deployments проверены заново; более нового Office не обнаружено. Независимые продуктовые ветки не объединяются с Office.

## Контрольное состояние

Production main: `5c5ad170d962e6a67dd1c52ae7c895df1582eb02`. 6.2 deployment: `dpl_9TCCMEq9rpozh3rvqkm1viT9mkib`, READY. Supabase Makster-Staging `gkqntgfrbngspvrsqvmx`, организация `3ac6478a-a986-451f-9425-ba383aaa4ceb`.

Существующий checkpoint 6.2: `60100000-0000-4000-a000-000000000001`, ревизия 12, последнее изменение 21.11.2026. Сохранены 116 фото, 5 draft sets (4 фото и видеозадание), MOCK-циклы и история. Календарь/метрики — снимок, не LIVE.

Новая ветка `feature/makster-ai-office-7-0-foundation` основана на 6.2. Изолированная QA-копия данных 7.0: `70000000-0000-4000-a000-000000000001`, та же существующая таблица и организация. Оригинальный checkpoint 6.2 не изменяется. Схемы и RLS не изменяются.

## Архитектура и безопасность

Frontend: существующие vanilla JS router, SMM views, CSS и build.mjs. Vercel root override `makster-office/owner-qa`; мебельное приложение не включается в bundle.

Backend: Vercel gateway → отдельная Supabase Edge Function → приватный JSONB checkpoint. Серверный bridge-токен ограничен preview-веткой. Service-role ключ остаётся внутри Supabase. Проверено: RLS включён, anon не имеет SELECT/UPDATE, одна существующая policy.

Сохранение реально работает: optimistic concurrency по ревизии и атомарная запись с audit. Ограничения перед production: монолитный документ увеличивает размер чтений и область конфликтов; Vercel team authentication + общий owner bridge не заменяют персональные роли внутри приложения. В production нужны отдельные сущности/приватное object storage и owner RBAC. Vercel Authentication обязательна для static/API/media.

## Статусы 6.2

| Модуль | Статус | Ограничение |
|---|---|---|
| Backend, persistence, audit | REAL | Приватный CAS checkpoint |
| Marketing Dashboard | REAL / PARTIAL | Реальное сохранённое состояние |
| Media Library | REAL | 116 оригинальных Drive ID; часть размеров/форматов не проверена |
| Photo Factory | REAL | RU/CS IG/FB, 1–5 фото, история и idempotency |
| Campaigns, Research notes, Idea Lab | REAL / PARTIAL | Ручные записи и решения; автоматический research отсутствует |
| 12 AI-ролей | MOCK | Реальных AI-результатов нет |
| Responses adapter | PARTIAL / NOT CONNECTED | Серверная реализация, fake tests; paid execution OFF, /ai/run отсутствует |
| Calendar / Analytics | REAL SNAPSHOT / PARTIAL | Снимок 21.11.2026, не текущий Metricool |
| Creative Brief / Video Factory | REAL / BLOCKED | Brief сохраняется; вертикальный renderer с CS-голосом не подключён |
| Direct social publishing | NOT CONNECTED | Нет Meta App, разрешений или токенов Office |
| Inbox & Leads | NOT CONNECTED | Нет источника сообщений |
| PWA, photo enhancement | NOT CONNECTED | В 6.2 отсутствуют |

## Источники и тесты

Указанная папка Drive `12S68Kxmxn2HejKSrVkzRfVWF_uEoFd9t` проверена постраничным connector-read: 38 непосредственных файлов, продолжения нет. Найдены декабрьские JPEG/MP4. Это дополнительный источник, не замена исходным 116 фото. Сохраняются только ID, названия, форматы, размеры и ссылки в приватном inventory 7.0. Sharing не меняется. Флаг shared не подтверждает публичность или классификацию реального объекта. Новые файлы не объявляются проверенными реальными проектами автоматически.

Материалы сайта используются через существующий каталог и исходники; production-файлы не изменяются. Использование изображения как реального проекта требует соответствующей каталоговой классификации.

После восстановления первое выполнение тестов обнаружило отсутствующий локальный TypeScript dependency. После `npm ci --ignore-scripts` из существующего lockfile: 64/64 профильных теста PASS. Сборка owner-qa проходит. Полная инженерная сборка MAKSTER Pro не является областью задачи.

## Решение для 7.0

Сохранить router/SMM/backend и расширить тёмной mobile-first оболочкой, нижними пятью пунктами, Canvas JPEG workflow, приватными производными изображениями, внутренней per-network очередью, контрактами Meta и ролей, честными dashboard/затратами. Реальная публикация и paid AI запрещены сервером. MP4 production и автономная агентная работа — отдельные этапы.

## Коммерческие условия и бюджет

Официальные источники проверены 18.12.2026:

- https://vercel.com/legal/terms — Hobby ограничен personal/non-commercial. Тариф команды доступный connector не возвращает. Коммерческую production-готовность нельзя подтвердить без проверки плана владельцем. Новый платный план не подключается; preview использует существующий проект.
- https://supabase.com/pricing — Free имеет квоты и приостановку неактивных проектов. Не обещать неограниченную бесплатную инфраструктуру. Текущий billing через доступные tools не подтверждён.
- Canvas использует существующий браузер без подписок и AI-кредитов. FFmpeg доступен локально, но не устанавливается и не подключается как renderer. Лицензию конкретной сборки/кодеков проверять перед распространением renderer. Remotion/Blender не устанавливаются.
- https://developers.facebook.com/documentation/instagram-platform/content-publishing — публикация требует правильного login flow, разрешений и доступных Meta медиа. Приватные QA-URL Meta недоступны; выдача медиа проектируется отдельно.
- https://developers.facebook.com/documentation/pages-api/posts — Page tokens, permissions и задачи пользователя проверять при подключении.

Дополнительных подписок и платных AI/рекламных операций нет. Суммарный счёт существующих Vercel/Supabase и внешняя реклама — NOT AVAILABLE, не выдуманный ноль.

Дополнение по изображениям сайта: в репозитории найдены 111 image-файлов вне Office, в том числе `public/media/kitchen-white-oak-hero.webp`, реальные детали кухонь, brand-logo и явно stylized-изображения команды. Это не 111 автоматически подтверждённых реальных объектов; импорт всей папки не выполнялся. Чтение публичного сайта через web-инструмент вернуло техническую ошибку доступа; доступность сайта для посетителей по этому результату не определяется. Исходники и production-ресурсы сайта сохранены.
