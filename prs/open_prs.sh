#!/usr/bin/env bash
# Открыть PR в репозиториях команды, когда у PolinaSh-main появятся права на запись
# (сейчас push: false, а форки приватных репозиториев в организации запрещены).
# Ветки уже готовы в локальных клонах ../frontend, ../Deployment, ../Account-Service.
# PR не сливаются и не одобряются — только открываются.
set -euo pipefail
cd "$(dirname "$0")"   # клоны репозиториев команды — в ../../ относительно этой папки, рядом с product
ORG=Alfa-future-hack-okoAI

pr() { # repo head base title body-file
	git -C "../../$1" push -u origin "$2"
	gh pr create -R "$ORG/$1" --head "$2" --base "$3" --title "$4" --body-file "$5"
}

pr frontend integration main \
	"Подключение к Account-Service и ML-сервису: вход, лента, сводка, чат, личный кабинет" \
	frontend-integration.md
# доработки — поверх интеграции: в PR видны только их коммиты;
# после слияния integration: gh pr edit <номер> -R $ORG/frontend --base main
# (GitHub переключает base сам, только если ветку integration удалить при слиянии)
pr frontend polish integration \
	"Доработки: lint без ошибок, меню новости, источники в карточке, бизнес-профиль" \
	frontend-polish.md
pr Deployment integration main \
	"Запуск всего продукта одной командой: up.sh и compose для ML и фронтенда" \
	deployment-integration.md
pr Account-Service fix/compose-single-build dev \
	"fix(compose): образ account-service собирается один раз — up --build на чистой машине падал" \
	account-compose.md
