# Выкат на VPS

На сервере собирается образ: Node строит статические файлы, Caddy раздаёт их и сам получает сертификат. Node на сервере ставить не нужно, всё происходит внутри Docker.

## Что нужно

- VPS с Linux, доступ по SSH. Для сборки хватает 2 ГБ памяти; если меньше, добавьте swap.
- Docker Engine с плагином Compose (`docker compose version`).
- `git`.
- Открытые порты 80/tcp, 443/tcp и 443/udp. Порт 80 нужен и для получения сертификата.
- Домен или поддомен.

## DNS

Запись `A` (и `AAAA`, если у сервера есть IPv6) поддомена на адрес сервера. Проверка: `dig +short new.example.com`. Caddy получит сертификат только после того, как запись заработает.

Основной домен пока не переключайте: старые статьи и разделы `/about`, `/cv`, `/contacts` сюда не перенесены.

## Первый выкат

```bash
git clone <адрес репозитория> methodonous && cd methodonous
echo 'SITE_ADDRESS=new.example.com' > .env
scripts/deploy.sh
```

Проверка:

```bash
curl -I http://new.example.com/      # 308 на https
curl -I https://new.example.com/ru   # 200
docker compose logs site             # сообщения о сертификате
```

## Обновление

```bash
git pull
scripts/deploy.sh
```

Сначала собирается новая версия. Если сборка падает (например, в заметке нет `title`), работающий сайт не меняется, а в выводе названы файл и причина.

## Откат

```bash
scripts/rollback.sh
```

Запускает версию, которая работала до текущей, без пересборки. Выкаченные версии записаны в `.deploy/history`, образы называются `methodonous:<версия>`.

Старые образы занимают место; перед удалением оставьте хотя бы два последних: `docker images methodonous`, затем `docker rmi methodonous:<версия>`.

## Настройки

В файле `.env` рядом с `compose.yaml`:

| Переменная | Значение |
| --- | --- |
| `SITE_ADDRESS` | домен сайта; без неё Caddy отвечает по HTTP на порту 80 |
| `HTTP_PORT`, `HTTPS_PORT` | порты сервера, по умолчанию 80 и 443 |

Набор языков задаётся в `languages.config.json`.

## Проверить на своей машине

```bash
HTTP_PORT=8080 HTTPS_PORT=8443 docker compose up --build
```

Сайт откроется на http://localhost:8080.
