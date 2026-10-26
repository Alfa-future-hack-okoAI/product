# Альфа Око — рабочая сборка

Запуск всего продукта «Альфа Око» одной командой: сбор новостей, пользователи и компании, ML-разбор новостей и фронтенд.

Этот репозиторий — сборка до слияния pull request'ов в репозитории команды. Ветка `main` — минимальная интеграция, ветка `polish` — она же с доработками (frontend `polish`, ML `main` — доработки ML слиты и работают на сервере):

| Папка | Откуда | Что изменено |
|---|---|---|
| корень (`up.sh`, `compose.yaml`) | [Deployment](https://github.com/Alfa-future-hack-okoAI/Deployment), ветка `integration` | всё новое: в Deployment был только README |
| `frontend/` | [frontend](https://github.com/Alfa-future-hack-okoAI/frontend), ветка `integration` (история коммитов сохранена) | заглушки заменены запросами к Account-Service и ML-сервису, чат, вход |

News-Collector-Service и Account-Service используются без изменений, ML-сервис — из своей ветки `dev` (там и маршрут для кнопки «отчёт за период»). Все три `up.sh` клонирует рядом с этой папкой, из веток `dev`. После слияния PR этот репозиторий не нужен — то же делает Deployment.

## Запуск

Нужны Docker с Compose v2, git и bash (на Windows — Git Bash).

```bash
mkdir oko && cd oko
git clone https://github.com/Alfa-future-hack-okoAI/product.git
./product/up.sh
```

`up.sh` клонирует недостающие репозитории рядом с `product/`, поднимает их по порядку и ждёт готовности. Первый запуск — 10–15 минут: сборка образов и импорт 11 тыс. пользователей в Keycloak. Повторный — около минуты, данные сохраняются.

| Что | Адрес |
|---|---|
| Приложение | <http://localhost:8080> |
| ML-сервис, Swagger | <http://localhost:8090/docs> |
| Account-Service, Swagger | <http://localhost:18400/api/account-service/docs> |
| News-Collector-Service, Swagger | <http://localhost:28000/docs> |

Ключ к моделям — `LLM_API_KEY` в `ml/.env` (образец — `ml/.env.example`). Без ключа ML работает в режиме replay: готовые карточки и ответы из снимка `ml/snapshot/`, новые карточки собираются правилами, без модели.

## Вход

Регистрации нет: пользователи загружены из данных организаторов. Телефон и пароль любого пользователя — в `Account-Service/fixtures/generated/users_credentials.csv`. Файл создаётся при первом запуске, у каждого стенда свои пароли, в git он не попадает.

Пользователи, для чьих компаний в снимке уже есть карточки:

| Пользователь | Роль | Компании |
|---|---|---|
| `F_15022` | руководитель казначейства | транспорт и логистика |
| `F_25423` | генеральный директор | обрабатывающее производство |
| `F_82640` | финансовый директор | энергетика |
| `F_46878` | собственник бизнеса | 4 компании, недвижимость и др. — видно переключение компаний |
| `F_34348` | главный бухгалтер | 3 компании, финансы и др. |

Найти телефон: `GET /api/account-service/auth/users?search=F_15022`.

## Как устроено

```text
браузер ──► web (nginx, :8080)
              ├─ /api/account-service/* ──► Account-Service ── Keycloak, PostgreSQL, MinIO
              └─ /api/news/*, /api/ai/*  ──► ML-сервис
News-Collector ──RabbitMQ news.collected──► ML: разбор новости, шаблоны, связь с компаниями
Account ──RabbitMQ company.ai-preparation.requested──► ML: карточки под компанию и роль ──► completed
```

- `compose.yaml` здесь — только ML-сервис и фронтенд. У News-Collector-Service и Account-Service свои compose-проекты с одинаковыми именами сервисов (`postgres`, `rabbitmq`), поэтому их не объединить через `include`. Этот проект подключается к их сетям (`account-service_default`, `news-collector-service_default`) и обращается к контейнерам по полным именам: `account-service-rabbitmq-1`, `account-service-api-1`.
- ML читает те же CSV организаторов, что и Account-Service: из `Account-Service/fixtures/source/`. Названия компаний берутся из `Account-Service/fixtures/generated/companies_names.csv`.
- Компанию фронтенд передаёт в ML её `external_id` (`U_*`), роль — должностью пользователя в этой компании.

## Настройки

Переменные окружения `up.sh` и `compose.yaml`:

| Переменная | По умолчанию | Что задаёт |
|---|---|---|
| `WEB_PORT`, `ML_PORT` | 8080, 8090 | порты на компьютере |
| `ML_DIR`, `FRONTEND_DIR`, `ACCOUNT_DIR` | `../ml`, `../frontend`, `../Account-Service` | где лежат репозитории |
| `NEWS_BRANCH`, `ACCOUNT_BRANCH`, `ML_BRANCH`, `FRONTEND_BRANCH` | `dev`, `dev`, `dev`, `main` | какие ветки клонировать |
| `ACCOUNT_RABBITMQ_PASSWORD`, `NEWS_RABBITMQ_PASSWORD` | как в `.env.example` сервисов | пароли брокеров, если в `.env` сервисов они другие |
| `RABBITMQ_ENABLED`, `ACCOUNT_RABBITMQ_ENABLED` | 1 | 0 — ML без очередей |

## Остановить

```bash
docker compose -f product/compose.yaml down
docker compose -f Account-Service/compose.yaml down
docker compose -f News-Collector-Service/compose.yaml down
```

С ключом `-v` удаляются и данные: базы, загруженные документы, состояние ML.
