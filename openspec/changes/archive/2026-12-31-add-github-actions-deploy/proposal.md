# Proposal

## Why

Автор настроил methodonous.anatoly.tatar на GitHub Pages. Нужна ручная публикация проверенной статики без аренды сервера и платных функций GitHub.

## What Changes

- Проверять lint с типами, unit и сборку Pages на каждый push. E2E оставить ручными.
- Публиковать проверенный SHA main через GitHub Actions по кнопке.
- Генерировать страницы для прямых ссылок и переходов на русскую версию.

## Capabilities

### Modified Capabilities

- `site-delivery` — заменить требование своего сервера на Pages с HTTPS, определить проверки и публикацию.

## Impact

Next.js, workflow, тесты и инструкция. Docker и Caddy остаются для локальных проверок. Публичный репозиторий нужен для GitHub Free.
