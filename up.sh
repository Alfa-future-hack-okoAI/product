#!/usr/bin/env bash
# Поднимает весь продукт «Альфа Око» одной командой:
#   News-Collector-Service → Account-Service → ML-сервис и фронтенд.
# Репозитории ожидаются рядом с этим (../ml, ../frontend, …); каких нет — клонируются.
# Повторный запуск безопасен: уже поднятое не пересоздаётся, данные сохраняются.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
ROOT="$(dirname "$HERE")"
ORG="${ORG:-https://github.com/Alfa-future-hack-okoAI}"

# ветки, из которых собирается продукт (frontend — до слияния PR с интеграцией;
# функция вместо ассоциативного массива: в macOS bash 3.2)
branch() {
	case "$1" in
		News-Collector-Service) echo "${NEWS_BRANCH:-dev}" ;;
		Account-Service) echo "${ACCOUNT_BRANCH:-dev}" ;;
		ml) echo "${ML_BRANCH:-main}" ;;   # ML в бою: доработки слиты (ml#1, #3–#5)
		frontend) echo "${FRONTEND_BRANCH:-main}" ;;
	esac
}

log() { printf '\n== %s\n' "$*"; }

# фронтенд лежит в этом же репозитории (так в репозитории product) — берём его
[ -d "$HERE/frontend" ] && export FRONTEND_DIR="${FRONTEND_DIR:-./frontend}"

for repo in News-Collector-Service Account-Service ml frontend; do
	# FRONTEND_DIR задан — фронтенд берётся оттуда (например, из репозитория product)
	[ "$repo" = frontend ] && [ -n "${FRONTEND_DIR:-}" ] && continue
	if [ ! -d "$ROOT/$repo" ]; then
		log "клонирую $repo ($(branch "$repo"))"
		git clone -b "$(branch "$repo")" "$ORG/$repo.git" "$ROOT/$repo"
	fi
done

env_from_example() { [ -f "$1/.env" ] || cp "$1/.env.example" "$1/.env"; }

log "News-Collector-Service: сбор новостей ЦБ и Интерфакса"
env_from_example "$ROOT/News-Collector-Service"
(cd "$ROOT/News-Collector-Service" && docker compose up -d --build)

log "Account-Service: пользователи, компании, вход через Keycloak"
env_from_example "$ROOT/Account-Service"
# Несколько сервисов его compose собирают один образ account-service:latest;
# параллельная сборка падает с «image already exists» — собираем один раз заранее.
(cd "$ROOT/Account-Service" && docker compose build api && docker compose up -d)

log "жду готовности Account-Service (первый запуск — импорт 11 тыс. пользователей в Keycloak, ~5 минут)"
port="$(grep -E '^API_PORT=' "$ROOT/Account-Service/.env" | cut -d= -f2)"
for i in $(seq 1 90); do   # до 15 минут
	if curl -fsS "http://localhost:${port:-18400}/api/account-service/ready" >/dev/null 2>&1; then
		echo "готов"
		break
	fi
	[ "$i" = 90 ] && { echo "Account-Service не поднялся: docker compose -f $ROOT/Account-Service/compose.yaml logs"; exit 1; }
	sleep 10
done

log "ML-сервис и фронтенд"
(cd "$HERE" && docker compose up -d --build)

cat <<EOF

Готово.
  Приложение:        http://localhost:${WEB_PORT:-8080}
  ML Swagger:        http://localhost:${ML_PORT:-8090}/docs
  Account Swagger:   http://localhost:${port:-18400}/api/account-service/docs
Телефоны и пароли демо-пользователей: $ROOT/Account-Service/fixtures/generated/users_credentials.csv
EOF
