Весь продукт запускается одной командой `./Deployment/up.sh`. Скрипт поднимает сбор новостей, Account-Service, ML-сервис и фронтенд. Код других репозиториев он не меняет.

## Что в PR

- `up.sh`:
  1. клонирует недостающие репозитории рядом с собой, из веток `dev`, фронтенд — из `main`;
  2. поднимает News-Collector-Service;
  3. поднимает Account-Service и ждёт `/ready` до 15 минут: на первом запуске Keycloak импортирует 11 тыс. пользователей;
  4. поднимает ML и фронтенд.
- `compose.yaml` описывает только ML-сервис и фронтенд (nginx на :8080).
- `README.md`: запуск, вход демо-пользователей, схема, переменные, остановка.

## Почему так

**Почему не `include`.** У Account-Service и News-Collector-Service одинаковые имена сервисов: `postgres`, `rabbitmq`. Через `include` Compose их не объединит. Поэтому этот проект подключается к их сетям `account-service_default` и `news-collector-service_default` как внешним. К контейнерам он обращается по полным именам: `account-service-rabbitmq-1`, `account-service-api-1`, `news-collector-service-rabbitmq-1`.

**Почему образ Account-Service собирается отдельно.** В его compose несколько сервисов собирают один образ `account-service:latest`. Параллельная сборка падает с `image "account-service:latest": already exists`. Чтобы не трогать его compose, `up.sh` сначала выполняет `docker compose build api`, потом `up -d`. Исправление в самом Account-Service — отдельным PR.

**Откуда ML берёт данные.** ML читает те же CSV организаторов, что и Account-Service, из `Account-Service/fixtures/source/`; содержимое совпадает с файлами организаторов, кроме переводов строк. Названия компаний ML берёт из `fixtures/generated/companies_names.csv`. Поэтому ML не нужна своя копия данных.

**`.gitattributes`** нужен, чтобы `up.sh` хранился с переводами строк LF даже при checkout на Windows. Иначе bash на Linux падает на `\r`.

## Как проверить

```bash
mkdir oko && cd oko && git clone -b integration https://github.com/Alfa-future-hack-okoAI/Deployment.git
FRONTEND_BRANCH=integration ./Deployment/up.sh
```

`FRONTEND_BRANCH=integration` нужен до слияния PR во frontend.

Проверено:
- `docker compose config`;
- сборка обоих образов;
- запуск рядом с работающими Account-Service и News-Collector;
- сквозной сценарий через nginx: вход → компании → лента → сводка → чат → профиль.

Полный `up.sh` из пустой папки не прогонялся: на машине уже работали Account-Service и News-Collector, а повторный импорт Keycloak занимает 5 минут. Шаги скрипта по отдельности проверены.
