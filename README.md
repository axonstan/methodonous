# methodonous

В [methodonous](https://methodonous.anatoly.tatar/) можно исследовать связи между темами в 3D-мире и на карте знаний, читать статьи и работать с интерактивными визуализациями.

## Локальная разработка

Нужен Node.js 24 (версия записана в `.node-version`; с `fnm` достаточно `fnm use`).

```bash
npm ci # зависимости
```

```bash
npm run dev # разработка: http://localhost:3000/ru
```

## Проверки

```bash
npm run lint # eslint и проверка типов
```

```bash
npm test # unit-тесты
```

## Сборка

Выберите вариант сборки. Оба записывают результат в `out/`.

### Обычная сборка

```bash
npm run build # страницы без завершающего слэша
```

### Сборка для GitHub Pages

```bash
npm run build:pages # сборка для GitHub Pages в out/
```

Сборка использует адреса с завершающим слэшем и создаёт HTML-переходы с адресов без языкового префикса.

Для локального просмотра запустите сервер с Python 3 и откройте http://127.0.0.1:8080/.

```bash
python3 -m http.server 8080 --bind 127.0.0.1 --directory out
```

## Сборка и запуск в Docker

Запустите Docker, затем соберите образ и запустите контейнер.

```bash
docker compose up --build # сборка образа и запуск Caddy
```

Caddy обслуживает сайт по адресу http://localhost/ и перенаправляет на `/ru`.

## Прогон E2E

1. Установите Chromium для Playwright один раз.

   ```bash
   npx playwright install chromium # браузер для e2e
   ```

2. Запустите Docker и выполните тесты.

   ```bash
   npm run test:e2e # браузерные тесты за Caddy
   ```

Playwright использует общий `Caddyfile` для двух сборок с тестовыми заметками. Тесты перезаписывают `out/`. Для просмотра версии Pages после прогона повторите `npm run build:pages`.

## Где что лежит

| Что | Где |
| --- | --- |
| Заметки и картинки | `content/notes/`, формат в [content/README.md](content/README.md) |
| Надписи интерфейса | `messages/` и `src/*/<имя>/messages/` |
| Включённые языки (сейчас только русский) | `languages.config.json` |
| Визуализации | `src/viz/<id>/`, список в `src/viz/ids.ts` и `src/viz/registry.ts` |
| Сцены | `src/scenes/<id>/`, список в `src/scenes/registry.ts` и `src/content/scenes.ts` |
| 3D-мир и карта | `src/world/` |
| GitHub Pages, проверки и откат | [docs/deploy.md](docs/deploy.md) |

`prototypes/` это черновики для проверки идей: в сборку, lint и тесты они не входят.
