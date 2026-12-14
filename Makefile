.PHONY: help setup ingest run test lint eval clean docker-up docker-down

help:
	@echo "Hybrid Agentic RAG - Available Targets:"
	@echo "  make setup       Install backend & frontend dependencies"
	@echo "  make docker-up   Start Postgres (pgvector) and Neo4j via docker-compose"
	@echo "  make docker-down Stop container services"
	@echo "  make ingest      Ingest the 21 big tech documents into pgvector and Neo4j"
	@echo "  make run         Start FastAPI backend server on :8000"
	@echo "  make test        Execute backend and frontend test suites"
	@echo "  make lint        Run ruff and mypy quality checks"
	@echo "  make eval        Run RAGAS evaluation benchmark over 40 test questions"

setup:
	python -m pip install -r backend/requirements.txt
	cd frontend && npm install

docker-up:
	docker compose up -d postgres neo4j

docker-down:
	docker compose down

ingest:
	python backend/cli.py ingest --dir backend/big_tech_docs

run:
	uvicorn backend.agent.api:app --host 0.0.0.0 --port 8000 --reload

test:
	pytest backend/tests -v
	cd frontend && npm test

lint:
	ruff check backend/
	mypy --config-file backend/mypy.ini backend/

eval:
	python evaluation/run_ragas.py --mode hybrid --alpha 0.6
