# methodonous

Сайт со знаниями в виде связанного 3D-мира.

## Запуск

Нужен Node.js 24 (версия записана в `.node-version`; с `fnm` достаточно `fnm use`).

```bash
npm ci                                 # зависимости
npx playwright install chromium        # браузер для e2e, один раз
npm run dev                            # разработка: http://localhost:3000/ru
npm run build                          # готовый сайт в out/
npm run lint                           # eslint и проверка типов
npm test                               # unit-тесты
npm run test:e2e                       # e2e по готовой сборке за Caddy, нужен запущенный Docker
```

## Где что лежит

| Что | Где |
| --- | --- |
| Заметки и картинки | `content/notes/`, формат в [content/README.md](content/README.md) |
| Надписи интерфейса | `messages/` и `src/*/<имя>/messages/` |
| Включённые языки | `languages.config.json` |
| Визуализации | `src/viz/<id>/`, список в `src/viz/ids.ts` и `registry.ts` |
| Сцены | `src/scenes/<id>/`, список в `src/scenes/registry.ts` и `src/content/scenes.ts` |
| 3D-мир и карта | `src/world/` |
| GitHub Pages, проверки и откат | [docs/deploy.md](docs/deploy.md) |

`prototypes/` это черновики для проверки идей: в сборку, lint и тесты они не входят.
