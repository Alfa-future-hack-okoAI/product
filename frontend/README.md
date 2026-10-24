# frontend

Веб-интерфейс «Альфа Око»: лента новостей с оценкой влияния на компанию, сводка «самое важное», чат с ИИ и личный кабинет.

React 19, TypeScript, Vite, Tailwind CSS 4, framer-motion, компоненты Альфа-Банка (`@alfalab/core-components-*`).

## Запуск

Весь продукт вместе с бэкендом — из репозитория [Deployment](https://github.com/Alfa-future-hack-okoAI/Deployment): `./Deployment/up.sh`, затем <http://localhost:8080>.

Только фронтенд, когда Account-Service и ML-сервис уже запущены:

```bash
npm ci
npm run dev          # http://localhost:5173
```

Без бэкенда, на заглушках, для вёрстки:

```bash
VITE_USE_MOCKS=1 npm run dev
```

Вход — телефон и пароль пользователя из `Account-Service/fixtures/generated/users_credentials.csv`. Регистрации нет: пользователи загружены из данных организаторов.

| Команда | Что делает |
|---|---|
| `npm run build` | проверка типов и сборка в `dist/` |
| `npm run lint` | ESLint |
| `npx prettier --check src` | стиль кода (`.prettierrc`) |

## Куда ходит фронтенд

Браузер обращается только к адресу, с которого открыт фронтенд. Запросы к API пересылает dev-сервер vite (`vite.config.ts`) или nginx в контейнере (`nginx.conf`), поэтому CORS не нужен.

| Путь | Сервис | Для чего |
|---|---|---|
| `/api/account-service/*` | Account-Service (`ACCOUNT_API_URL`, по умолчанию `http://localhost:18400`) | вход, профиль, компании, бизнес-профиль, заявка на подготовку карточек |
| `/api/news/*`, `/api/ai/*` | ML-сервис (`ML_API_URL`, по умолчанию `http://localhost:8090`) | лента, сводка, «отчёт за период», меню новости, оценка карточки, чат |

Компанию ML-сервис знает по `external_id` (U_*), а Account-Service — по UUID. В сессии хранятся оба (`src/services/session.ts`).

## Устройство

```text
src/
  services/   запросы к API: apiClient (токен, обновление по 401), authService,
              newsService, analyticsService, chatService, profileService, session
  pages/      страницы: вход, лента (/feed), сводка (/analytics), чат (/ai), личный кабинет (/profile)
  components/ карточки ленты и сводки, чат, профиль, модальные окна
  types/      типы ответов API
  lib/        форматирование дат, тексты ошибок
```

- **Сессия.** После входа токены, пользователь и его компании лежат в `localStorage`. Access token Account-Service живёт 5 минут. `apiClient` обновляет его по refresh token при первом ответе 401.
- **Выбор компании.** При входе и при смене компании уходит `POST /companies/{id}/ai-preparations`: ML заранее строит карточки под роль пользователя.
- **Роль.** Во все запросы к ML уходит должность пользователя в выбранной компании. От неё зависят пороги отбора и порядок блоков карточки. Ещё уходит `userId`: под ним ML хранит профиль показа — скрытые и отмеченные новости.
