# Работа с methodonous

## Перед изменениями

- Сверь поведение с `openspec/specs/<область>/spec.md` и существующими тестами. Для заметок используй [описание формата](content/README.md).
- Сохраняй статический экспорт Next.js. Для новых маршрутов проверь прямой переход и перезагрузку страницы.
- При разработке используй локальные пути для шрифтов, скриптов и данных карты. Проверяй сетевые запросы на сборке `npm run build:pages` по [инструкции](docs/deploy.md). Все запросы страницы должны идти на тот же адрес, с которого она открыта. Локально это `http://127.0.0.1:8080`, после публикации — `https://methodonous.anatoly.tatar`.
- Редактируй исходники. `predev` и `prebuild` запускают `scripts/prepare-public.ts`, а `prebuild` дополнительно проверяет словари. Файлы в `out/` и `out-without-he/` пересоздаются при сборке.

## Контент и языки

- В `content/notes/` имя Markdown-файла задаёт адрес темы. При переименовании проверь ссылки `[[id]]`, поля `parent` и связанные файлы. У раздела проверь отдельно статью и карту с суффиксом `/map`.
- Русский включён всегда. Список задаёт `languages.config.json`, для одной сборки его переопределяет `SITE_LANGUAGES`. При изменении интерфейса проверь словари в `messages/` и рядом с компонентами. Для иврита учитывай направление справа налево.
- При добавлении визуализации обнови `src/viz/ids.ts` и `src/viz/registry.ts`. Для новой сцены проверь `src/scenes/registry.ts` и `src/content/scenes.ts`.

## Проверки и публикация

- Используй Node.js 24 и `npm ci`. Для изменений кода запускай `npm run lint` (включает типы) и `npm test`. Для изменений контента, маршрутов и сборки проверь `npm run build:pages`.
- Для браузерных сценариев запускай `npm run test:e2e` с Chromium и Docker Compose. Playwright собирает тестовый контент с тремя языками и без иврита. Обе сборки используют корневой `Caddyfile` через `e2e/compose.yaml`.
- Запускай сборки последовательно. После e2e заново выполни `npm run build:pages` перед просмотром сайта для публикации.
- Для GitHub Pages проверь адреса с завершающим слэшем и переходы без языкового префикса по [инструкции](docs/deploy.md). `scripts/prepare-pages.ts` создаёт HTML-переходы для существующих русских страниц. Правила Caddy действуют только в Docker.
- Push запускает CI. Публикация требует ручного запуска Deploy production для проверенного коммита в `main`. Запускай публикацию только по явной просьбе пользователя.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
