# Noonshift developer tasks. Run from the repository root.
# PYTHON can be overridden:  make api PYTHON=path/to/python
# No make (Windows)? Every target has a Node equivalent: node scripts/noonshift.mjs <setup|seed|dev>
PYTHON ?= python
API_DIR := services/api/backend

.PHONY: setup seed api web dev test typecheck lint build

setup:           ## install Python and Node dependencies
	$(PYTHON) -m pip install -r services/api/requirements-dev.txt
	cd apps/web && npm ci

seed:            ## create the database and load the 120 synthetic factories
	cd $(API_DIR) && PYTHONPATH=. $(PYTHON) -m alembic upgrade head
	cd $(API_DIR) && PYTHONPATH=. $(PYTHON) -m app.db.seed_loader

dev:             ## run the API (8811) and the Noonshift app (3100) together
	node scripts/noonshift.mjs dev

api:             ## FastAPI on http://127.0.0.1:8811
	cd $(API_DIR) && PYTHONPATH=. $(PYTHON) -m uvicorn app.main:app --port 8811 --reload

web:             ## Noonshift on http://localhost:3100 (proxies /core/* to the API)
	cd apps/web && npm run dev

test:            ## API tests (needs `make seed` first), then the plant engine and route tests
	cd services/api && PYTHONPATH=backend $(PYTHON) -m pytest tests -q
	cd apps/web && npm run test:engine && npm run eval && npm run test:api

typecheck:
	cd apps/web && npm run typecheck

lint:
	cd apps/web && npm run lint

build:
	cd apps/web && npm run build
