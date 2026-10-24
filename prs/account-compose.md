`docker compose up -d --build` на чистой машине падает:

```text
target keycloak-configure: failed to solve: image "docker.io/library/account-service:latest": already exists
```

## Почему

`build: .` стоит в общем якоре `x-app`, поэтому семь сервисов (`prepare-fixtures`, `keycloak-configure`, `migrate`, `seed`, `api`, `outbox-worker`, `ai-results-worker`) собирают один и тот же тег параллельно. Кто успел первым, тот записал тег; остальные падают.

## Исправление

`compose.yaml`, +7 −1:

- из якоря убран `build`, добавлен `pull_policy: never`: не искать образ `account-service` в Docker Hub;
- `prepare-fixtures` собирает образ сам (`build: .`, `pull_policy: build`), остальные берут готовый.

Порядок запуска не меняется: все сервисы и так ждут `prepare-fixtures` через `depends_on`.

## Как проверено

Копия проекта с другим именем образа, то есть образа заведомо нет: `docker compose -p racetest up --no-start` собирает образ один раз и создаёт все 12 контейнеров без ошибки. До исправления тот же запуск на этой машине падал с ошибкой выше.

`Deployment/up.sh` пока обходит ошибку отдельной сборкой `docker compose build api` перед `up`. После слияния этого PR обход можно убрать.
